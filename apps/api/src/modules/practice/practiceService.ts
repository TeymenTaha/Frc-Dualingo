import {
  evaluateExercise,
  localDayKey,
  localizedTextSchema,
  PRACTICE_SESSION_SIZE,
  PRACTICE_XP,
  PRACTICE_XP_SESSIONS_PER_DAY,
  toExerciseView,
  type PracticeAnswerResultDto,
  type PracticeBlockDto,
  type PracticePlayDto,
  type PracticeResultDto,
  type PracticeSummaryDto,
  type StartPracticeInput,
  type SubmitPracticeAnswerInput,
  type XpAward,
} from '@frc/shared';
import type { Prisma } from '../../generated/prisma/client.ts';
import type { Db } from '../../lib/db.ts';
import { AppError } from '../../lib/errors.ts';
import { parseExercise } from '../content/storedLesson.ts';
import { getStreak, recordActivity, unlockAchievements } from '../gamification/gamificationService.ts';
import { assertTrackSelected } from '../learning/learnService.ts';
import { grantXp } from '../xp/xpService.ts';
import { recordPracticeReview } from './reviewService.ts';

/**
 * The ledger's unique key (user, reason, source, day) caps practice XP: each of the day's
 * rewarded sessions claims one of these fixed source ids, so a fourth session (or two sessions
 * finishing at the same moment) cannot be paid twice.
 */
const PRACTICE_XP_SLOTS = Array.from(
  { length: PRACTICE_XP_SESSIONS_PER_DAY },
  (_, index) => `00000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
);

type Scope = StartPracticeInput;

/** Reviews of active exercises in the user's selected tracks, narrowed to the scope; due by `dueBy` unless null. */
function reviewWhere(userId: string, scope: Scope, dueBy: Date | null): Prisma.ExerciseReviewWhereInput {
  const lesson: Prisma.LessonWhereInput = {
    archivedAt: null,
    stage: { path: { track: { users: { some: { userId } } } } },
    ...(scope.scope === 'lesson' ? { slug: scope.lessonSlug } : {}),
  };
  if (scope.scope === 'track')
    lesson.stage = { path: { track: { slug: scope.trackSlug, users: { some: { userId } } } } };
  return {
    userId,
    ...(dueBy ? { dueAt: { lte: dueBy } } : {}),
    // A lesson's own practice is about its mistakes; otherwise everything that is due.
    ...(scope.scope === 'lesson' ? { box: 0 } : {}),
    exercise: { archivedAt: null, lesson },
  };
}

export async function getPracticeSummary(
  db: Db,
  userId: string,
  trackSlug: string | undefined,
  now = new Date(),
): Promise<PracticeSummaryDto> {
  const scope: Scope = trackSlug ? { scope: 'track', trackSlug } : { scope: 'all' };
  const where = reviewWhere(userId, scope, now);
  const anyTime = reviewWhere(userId, scope, null);
  const [due, mistakes, next] = await Promise.all([
    db.exerciseReview.count({ where }),
    db.exerciseReview.count({ where: { ...where, box: 0 } }),
    db.exerciseReview.findFirst({ where: anyTime, orderBy: { dueAt: 'asc' }, select: { dueAt: true } }),
  ]);
  return { due, mistakes, nextDueAt: due === 0 && next ? next.dueAt.toISOString() : null };
}

/** Starts a session: mistakes first, then the longest-waiting exercises. */
export async function startPractice(db: Db, userId: string, scope: Scope, now = new Date()): Promise<PracticePlayDto> {
  if (scope.scope === 'track') await assertTrackSelected(db, userId, scope.trackSlug);
  const reviews = await db.exerciseReview.findMany({
    where: reviewWhere(userId, scope, now),
    orderBy: [{ box: 'asc' }, { dueAt: 'asc' }],
    take: PRACTICE_SESSION_SIZE,
    select: {
      exercise: {
        select: {
          id: true,
          data: true,
          lesson: {
            select: {
              slug: true,
              title: true,
              stage: { select: { path: { select: { track: { select: { slug: true } } } } } },
            },
          },
        },
      },
    },
  });
  if (reviews.length === 0) throw new AppError('NOTHING_TO_PRACTICE', 'No exercises are due');

  const session = await db.practiceSession.create({
    data: { userId, exerciseIds: reviews.map((review) => review.exercise.id) },
    select: { id: true },
  });
  const blocks = reviews.map(({ exercise }): PracticeBlockDto => {
    const view = toExerciseView(parseExercise(exercise.data), { seed: session.id });
    return {
      kind: 'exercise',
      exercise: { ...view, key: exercise.id },
      lesson: {
        slug: exercise.lesson.slug,
        title: localizedTextSchema.parse(exercise.lesson.title),
        trackSlug: exercise.lesson.stage.path.track.slug,
      },
    };
  });
  return { sessionId: session.id, blocks };
}

/** Grades one answer; the first answer to each exercise updates its schedule. */
export async function submitPracticeAnswer(
  db: Db,
  userId: string,
  sessionId: string,
  input: SubmitPracticeAnswerInput,
): Promise<PracticeAnswerResultDto> {
  const session = await db.practiceSession.findFirst({ where: { id: sessionId, userId } });
  if (!session) throw new AppError('NOT_FOUND', 'Practice session not found');
  if (session.completedAt) throw new AppError('ATTEMPT_CLOSED', 'Practice session already completed');
  if (!session.exerciseIds.includes(input.exerciseId)) throw new AppError('NOT_FOUND', 'Exercise not found');

  const exercise = await db.exercise.findUnique({ where: { id: input.exerciseId } });
  if (!exercise) throw new AppError('NOT_FOUND', 'Exercise not found');
  const previous = await db.practiceAnswer.findMany({
    where: { sessionId, exerciseId: exercise.id },
    select: { correct: true },
  });
  if (previous.some((answer) => answer.correct))
    throw new AppError('ALREADY_ANSWERED', 'Exercise already answered correctly');

  const authored = parseExercise(exercise.data);
  const evaluation = evaluateExercise(authored, input.answer, { seed: session.id });
  if (!evaluation) throw new AppError('INVALID_ANSWER', 'Answer does not match the exercise type');

  const now = new Date();
  await db.$transaction(async (tx) => {
    await tx.practiceAnswer.create({
      data: {
        sessionId,
        exerciseId: exercise.id,
        answer: input.answer as Prisma.InputJsonObject,
        correct: evaluation.correct,
      },
    });
    if (previous.length === 0) await recordPracticeReview(tx, userId, exercise.id, evaluation.correct, now);
  });

  const result = evaluation.correct ? await completeIfFinished(db, userId, session.id, session.exerciseIds, now) : null;
  return {
    correct: evaluation.correct,
    mistakes: evaluation.mistakes,
    feedback: evaluation.feedback,
    explanation: authored.explanation,
    result,
  };
}

async function completeIfFinished(
  db: Db,
  userId: string,
  sessionId: string,
  exerciseIds: readonly string[],
  now: Date,
): Promise<PracticeResultDto | null> {
  return db.$transaction(async (tx) => {
    const answers = await tx.practiceAnswer.findMany({ where: { sessionId }, orderBy: { createdAt: 'asc' } });
    const solved = new Set(answers.filter((answer) => answer.correct).map((answer) => answer.exerciseId));
    if (!exerciseIds.every((id) => solved.has(id))) return null;

    // Claim the completion; a concurrent request that loses the race gets no result.
    const claimed = await tx.practiceSession.updateMany({
      where: { id: sessionId, completedAt: null },
      data: { completedAt: now },
    });
    if (claimed.count === 0) return null;

    const firstAnswers = new Map<string, boolean>();
    for (const answer of answers)
      if (!firstAnswers.has(answer.exerciseId)) firstAnswers.set(answer.exerciseId, answer.correct);

    const user = await tx.user.findUniqueOrThrow({
      where: { id: userId },
      select: { timezone: true, dailyGoalXp: true },
    });
    const award: XpAward = { reason: 'PRACTICE_SESSION', amount: PRACTICE_XP, scope: 'daily' };
    let xp = await grantXp(tx, {
      userId,
      sourceId: PRACTICE_XP_SLOTS[0] ?? '',
      awards: [award],
      timeZone: user.timezone,
      now,
    });
    for (const slot of PRACTICE_XP_SLOTS.slice(1)) {
      if (xp.granted.length > 0) break;
      xp = await grantXp(tx, { userId, sourceId: slot, awards: [award], timeZone: user.timezone, now });
    }
    const dailyGoal = await recordActivity(tx, {
      userId,
      kind: 'practice',
      xpGained: xp.granted.reduce((sum, granted) => sum + granted.amount, 0),
      now,
      timeZone: user.timezone,
      dailyGoalXp: user.dailyGoalXp,
    });
    const streak = await getStreak(tx, userId, localDayKey(now, user.timezone));
    const newAchievements = await unlockAchievements(tx, userId, now);
    const remaining = await tx.exerciseReview.count({ where: reviewWhere(userId, { scope: 'all' }, now) });
    return {
      exercises: exerciseIds.length,
      firstTryCorrect: [...firstAnswers.values()].filter(Boolean).length,
      xpAwarded: xp.granted,
      totalXp: xp.totalXp,
      streak,
      dailyGoal,
      newAchievements,
      remaining,
    };
  });
}
