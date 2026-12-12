import {
  evaluateExercise,
  localDayKey,
  exerciseSchema,
  lessonCompletionAwards,
  lessonScore,
  localizedTextSchema,
  toExerciseView,
  type AnswerResultDto,
  type Exercise,
  type LessonBlockDto,
  type LessonPlayDto,
  type LessonResultDto,
  type SubmitAnswerInput,
} from '@frc/shared';
import type { Prisma } from '../../generated/prisma/client.ts';
import type { Db } from '../../lib/db.ts';
import { AppError } from '../../lib/errors.ts';
import { storedLessonBodySchema } from '../content/storedLesson.ts';
import { assertTrackSelected, getLessonStatus } from '../learning/learnService.ts';
import { getStreak, recordLessonActivity, unlockAchievements } from '../gamification/gamificationService.ts';
import { grantXp } from '../xp/xpService.ts';

/** Exercises are validated on import; a failure here means the stored data is corrupt. */
function parseExercise(data: unknown): Exercise {
  return exerciseSchema.parse(data);
}

async function activeExercises(db: Db | Prisma.TransactionClient, lessonId: string) {
  return db.exercise.findMany({ where: { lessonId, archivedAt: null }, orderBy: { sortOrder: 'asc' } });
}

/** Starts a run of an unlocked (or completed, for review) lesson. */
export async function startAttempt(db: Db, userId: string, lessonSlug: string): Promise<LessonPlayDto> {
  const lesson = await db.lesson.findUnique({
    where: { slug: lessonSlug },
    include: { stage: { include: { path: { include: { track: { select: { slug: true } } } } } } },
  });
  if (!lesson || lesson.archivedAt) throw new AppError('NOT_FOUND', 'Lesson not found');
  await assertTrackSelected(db, userId, lesson.stage.path.track.slug);

  const status = await getLessonStatus(db, userId, lesson.id);
  if (status === null) throw new AppError('NOT_FOUND', 'Lesson not found');
  if (status === 'locked') throw new AppError('LESSON_LOCKED', 'Lesson is locked');

  const exercises = await activeExercises(db, lesson.id);
  if (lesson.body === null || exercises.length === 0) throw new AppError('LESSON_NOT_READY', 'Lesson has no content yet');

  const attempt = await db.lessonAttempt.create({ data: { userId, lessonId: lesson.id }, select: { id: true } });
  const ctx = { seed: attempt.id };
  const byKey = new Map(exercises.map((exercise) => [exercise.key, exercise]));
  const blocks = storedLessonBodySchema.parse(lesson.body).flatMap((block): LessonBlockDto[] => {
    if (block.kind === 'text') return [{ kind: 'text', body: block.body, code: block.code ?? null }];
    const exercise = byKey.get(block.key);
    return exercise ? [{ kind: 'exercise', exercise: toExerciseView(parseExercise(exercise.data), ctx) }] : [];
  });

  return {
    attemptId: attempt.id,
    lesson: {
      slug: lesson.slug,
      title: localizedTextSchema.parse(lesson.title),
      trackSlug: lesson.stage.path.track.slug,
      pathSlug: lesson.stage.path.slug,
      completed: status === 'completed',
    },
    blocks,
  };
}

/** Grades one answer; the answer that makes every exercise correct completes the lesson. */
export async function submitAnswer(
  db: Db,
  userId: string,
  attemptId: string,
  input: SubmitAnswerInput,
): Promise<AnswerResultDto> {
  const attempt = await db.lessonAttempt.findFirst({ where: { id: attemptId, userId } });
  if (!attempt) throw new AppError('NOT_FOUND', 'Attempt not found');
  if (attempt.completedAt) throw new AppError('ATTEMPT_CLOSED', 'Attempt already completed');

  const exercise = await db.exercise.findFirst({
    where: { lessonId: attempt.lessonId, key: input.exerciseKey, archivedAt: null },
  });
  if (!exercise) throw new AppError('NOT_FOUND', 'Exercise not found');
  const solved = await db.exerciseAnswer.count({ where: { attemptId, exerciseId: exercise.id, correct: true } });
  if (solved > 0) throw new AppError('ALREADY_ANSWERED', 'Exercise already answered correctly');

  const authored = parseExercise(exercise.data);
  const evaluation = evaluateExercise(authored, input.answer, { seed: attempt.id });
  if (!evaluation) throw new AppError('INVALID_ANSWER', 'Answer does not match the exercise type');

  await db.exerciseAnswer.create({
    data: { attemptId, exerciseId: exercise.id, answer: input.answer as Prisma.InputJsonObject, correct: evaluation.correct },
  });

  const result = evaluation.correct ? await completeIfFinished(db, userId, attempt.id, attempt.lessonId) : null;
  return {
    correct: evaluation.correct,
    mistakes: evaluation.mistakes,
    feedback: evaluation.feedback,
    explanation: authored.explanation,
    result,
  };
}

async function completeIfFinished(db: Db, userId: string, attemptId: string, lessonId: string): Promise<LessonResultDto | null> {
  return db.$transaction(async (tx) => {
    const exercises = await activeExercises(tx, lessonId);
    const answers = await tx.exerciseAnswer.findMany({ where: { attemptId }, orderBy: { createdAt: 'asc' } });
    const solved = new Set(answers.filter((answer) => answer.correct).map((answer) => answer.exerciseId));
    if (!exercises.every((exercise) => solved.has(exercise.id))) return null;

    const firstAnswers = new Map<string, boolean>();
    for (const answer of answers) if (!firstAnswers.has(answer.exerciseId)) firstAnswers.set(answer.exerciseId, answer.correct);
    const firstTryCorrect = exercises.filter((exercise) => firstAnswers.get(exercise.id) === true).length;
    const score = lessonScore(firstTryCorrect, exercises.length);
    const now = new Date();

    // Claim the completion; a concurrent request that loses the race gets no result.
    const claimed = await tx.lessonAttempt.updateMany({
      where: { id: attemptId, completedAt: null },
      data: { completedAt: now, score },
    });
    if (claimed.count === 0) return null;

    const previous = await tx.lessonCompletion.findUnique({ where: { userId_lessonId: { userId, lessonId } } });
    await tx.lessonCompletion.upsert({
      where: { userId_lessonId: { userId, lessonId } },
      create: { userId, lessonId, bestScore: score, firstCompletedAt: now, lastCompletedAt: now },
      update: {
        bestScore: Math.max(score, previous?.bestScore ?? 0),
        lastCompletedAt: now,
        completionCount: { increment: 1 },
      },
    });

    const perfect = score === 100;
    const user = await tx.user.findUniqueOrThrow({ where: { id: userId }, select: { timezone: true, dailyGoalXp: true } });
    const { granted, totalXp } = await grantXp(tx, {
      userId,
      sourceId: lessonId,
      awards: lessonCompletionAwards({ firstCompletion: previous === null, perfect }),
      timeZone: user.timezone,
      now,
    });
    const dailyGoal = await recordLessonActivity(tx, {
      userId,
      xpGained: granted.reduce((sum, award) => sum + award.amount, 0),
      now,
      timeZone: user.timezone,
      dailyGoalXp: user.dailyGoalXp,
    });
    const streak = await getStreak(tx, userId, localDayKey(now, user.timezone));
    const newAchievements = await unlockAchievements(tx, userId, now);
    return {
      score,
      perfect,
      firstCompletion: previous === null,
      xpAwarded: granted,
      totalXp,
      streak,
      dailyGoal,
      newAchievements,
    };
  });
}
