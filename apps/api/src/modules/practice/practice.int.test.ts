import type { LessonPlayDto, PracticeAnswerResultDto, PracticePlayDto, PracticeSummaryDto } from '@frc/shared';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createTestContext, registerUser } from '../../test/testApp.ts';

const ctx = createTestContext();

beforeEach(() => ctx.reset());
afterAll(() => ctx.close());

async function onboardedUser(username?: string): Promise<string> {
  const cookie = await registerUser(ctx.app, username ? { email: `${username}@example.test`, username } : {});
  await ctx.app.inject({
    method: 'PUT',
    url: '/api/me/onboarding',
    headers: { cookie },
    payload: { trackSlugs: ['software'], activeTrackSlug: 'software', teamNumber: null, dailyGoalXp: 20 },
  });
  return cookie;
}

async function lessonAnswer(cookie: string, attemptId: string, exerciseKey: string, answer: Record<string, unknown>) {
  return ctx.app.inject({
    method: 'POST',
    url: `/api/attempts/${attemptId}/answers`,
    headers: { cookie },
    payload: { exerciseKey, answer },
  });
}

/** Completes lesson b-1; `missPick` answers the multiple-choice exercise wrongly first. */
async function completeLesson(cookie: string, missPick: boolean): Promise<void> {
  const lesson: LessonPlayDto = (
    await ctx.app.inject({ method: 'POST', url: '/api/lessons/b-1/attempts', headers: { cookie } })
  ).json();
  if (missPick) await lessonAnswer(cookie, lesson.attemptId, 'pick', { selected: ['b'] });
  await lessonAnswer(cookie, lesson.attemptId, 'pick', { selected: ['a'] });
  await lessonAnswer(cookie, lesson.attemptId, 'judge', { value: true });
  const block = lesson.blocks.find((entry) => entry.kind === 'exercise' && entry.exercise.key === 'order');
  if (block?.kind !== 'exercise' || block.exercise.type !== 'code-ordering')
    throw new Error('missing ordering exercise');
  const lines = block.exercise.lines;
  const order = ['int a = 1;', 'int b = a;', 'int c = b;'].map((code) => lines.find((line) => line.code === code)?.id);
  const done = await lessonAnswer(cookie, lesson.attemptId, 'order', { order });
  expect(done.json().result).not.toBeNull();
}

async function summary(cookie: string, query = ''): Promise<PracticeSummaryDto> {
  return (await ctx.app.inject({ method: 'GET', url: `/api/me/practice${query}`, headers: { cookie } })).json();
}

async function startPractice(cookie: string, scope: Record<string, unknown> = { scope: 'all' }) {
  return ctx.app.inject({ method: 'POST', url: '/api/practice/sessions', headers: { cookie }, payload: scope });
}

async function practiceAnswer(cookie: string, sessionId: string, exerciseId: string, answer: Record<string, unknown>) {
  return ctx.app.inject({
    method: 'POST',
    url: `/api/practice/sessions/${sessionId}/answers`,
    headers: { cookie },
    payload: { exerciseId, answer },
  });
}

async function makeEverythingDue(): Promise<void> {
  await ctx.prisma.exerciseReview.updateMany({ data: { dueAt: new Date(Date.now() - 1000) } });
}

/** Solves every block of a practice session (all from lesson b-1). */
async function solveSession(cookie: string, session: PracticePlayDto): Promise<PracticeAnswerResultDto> {
  let last: PracticeAnswerResultDto | null = null;
  for (const block of session.blocks) {
    const view = block.exercise;
    const answer =
      view.type === 'multiple-choice'
        ? { selected: ['a'] }
        : view.type === 'true-false'
          ? { value: true }
          : view.type === 'code-ordering'
            ? {
                order: ['int a = 1;', 'int b = a;', 'int c = b;'].map(
                  (code) => view.lines.find((line) => line.code === code)?.id,
                ),
              }
            : {};
    last = (await practiceAnswer(cookie, session.sessionId, view.key, answer)).json();
  }
  if (!last) throw new Error('empty session');
  return last;
}

describe('practice schedule from lessons', () => {
  it('schedules first-try mistakes now and correct answers for later', async () => {
    const cookie = await onboardedUser();
    expect(await summary(cookie)).toEqual({ due: 0, mistakes: 0, nextDueAt: null });
    expect((await startPractice(cookie)).json().error.code).toBe('NOTHING_TO_PRACTICE');

    await completeLesson(cookie, true);
    const reviews = await ctx.prisma.exerciseReview.findMany({ include: { exercise: { select: { key: true } } } });
    expect(Object.fromEntries(reviews.map((review) => [review.exercise.key, review.box]))).toEqual({
      pick: 0,
      judge: 2,
      order: 2,
    });
    expect(await summary(cookie)).toMatchObject({ due: 1, mistakes: 1, nextDueAt: null });
    expect((await summary(cookie, '?track=software')).due).toBe(1);
  });

  it('replaying a lesson keeps practice progress but brings new mistakes back', async () => {
    const cookie = await onboardedUser();
    await completeLesson(cookie, false);
    await ctx.prisma.exerciseReview.updateMany({ data: { box: 4 } });
    await completeLesson(cookie, true);
    const boxes = await ctx.prisma.exerciseReview.findMany({ include: { exercise: { select: { key: true } } } });
    expect(Object.fromEntries(boxes.map((review) => [review.exercise.key, review.box]))).toEqual({
      pick: 0,
      judge: 4,
      order: 4,
    });
  });
});

describe('practice sessions', () => {
  it('plays due exercises, moves them up a box and awards practice XP', async () => {
    const cookie = await onboardedUser();
    await completeLesson(cookie, true);
    const start = await startPractice(cookie);
    expect(start.statusCode).toBe(201);
    const session: PracticePlayDto = start.json();
    expect(session.blocks).toHaveLength(1);
    expect(session.blocks[0]?.lesson).toMatchObject({ slug: 'b-1', trackSlug: 'software' });
    expect(JSON.stringify(session.blocks)).not.toContain('"correct"');

    const pickId = session.blocks[0]?.exercise.key ?? '';
    const wrong: PracticeAnswerResultDto = (
      await practiceAnswer(cookie, session.sessionId, pickId, { selected: ['b'] })
    ).json();
    expect(wrong).toMatchObject({ correct: false, result: null });
    expect((await ctx.prisma.exerciseReview.findFirstOrThrow({ where: { exerciseId: pickId } })).lapses).toBe(2);

    const right: PracticeAnswerResultDto = (
      await practiceAnswer(cookie, session.sessionId, pickId, { selected: ['a'] })
    ).json();
    expect(right.correct).toBe(true);
    expect(right.result).toMatchObject({
      exercises: 1,
      firstTryCorrect: 0,
      xpAwarded: [{ reason: 'PRACTICE_SESSION', amount: 5 }],
      remaining: 0,
    });
    expect(right.result?.streak.current).toBe(1);
    // The first answer was wrong, so the exercise stays a mistake (box 0) and comes back tomorrow.
    expect((await ctx.prisma.exerciseReview.findFirstOrThrow({ where: { exerciseId: pickId } })).box).toBe(0);

    const closed = await practiceAnswer(cookie, session.sessionId, pickId, { selected: ['a'] });
    expect(closed.json().error.code).toBe('ATTEMPT_CLOSED');
  });

  it('pays XP for at most three sessions a day', async () => {
    const cookie = await onboardedUser();
    await completeLesson(cookie, false);
    const gained: number[] = [];
    for (let run = 0; run < 4; run += 1) {
      await makeEverythingDue();
      const session: PracticePlayDto = (await startPractice(cookie)).json();
      expect(session.blocks).toHaveLength(3);
      const result = (await solveSession(cookie, session)).result;
      gained.push(result?.xpAwarded.reduce((sum, award) => sum + award.amount, 0) ?? -1);
    }
    expect(gained).toEqual([5, 5, 5, 0]);
    // Right answers walk each exercise up from box 2.
    const boxes = await ctx.prisma.exerciseReview.findMany({ select: { box: true } });
    expect(boxes.map((review) => review.box)).toEqual([5, 5, 5]);
    const day = await ctx.prisma.userDailyActivity.findFirstOrThrow();
    expect(day).toMatchObject({ practiceSessions: 4, lessonsCompleted: 1, xp: 10 + 5 + 15 });
  });

  it('limits a lesson-scoped session to its mistakes', async () => {
    const cookie = await onboardedUser();
    await completeLesson(cookie, true);
    await makeEverythingDue();
    const session: PracticePlayDto = (await startPractice(cookie, { scope: 'lesson', lessonSlug: 'b-1' })).json();
    expect(session.blocks.map((block) => block.exercise.type)).toEqual(['multiple-choice']);
    expect((await startPractice(cookie, { scope: 'track', trackSlug: 'software' })).json().blocks).toHaveLength(3);
  });

  it('validates input and keeps sessions private', async () => {
    const cookie = await onboardedUser('owner');
    await completeLesson(cookie, true);
    const session: PracticePlayDto = (await startPractice(cookie)).json();
    const other = await onboardedUser('other');
    const pickId = session.blocks[0]?.exercise.key ?? '';
    expect((await practiceAnswer(other, session.sessionId, pickId, { selected: ['a'] })).statusCode).toBe(404);
    expect((await startPractice(cookie, { scope: 'track', trackSlug: 'pr' })).statusCode).toBe(403);
    expect((await startPractice(cookie, { scope: 'everything' })).statusCode).toBe(400);
    const lessonExercise = await ctx.prisma.exercise.findFirstOrThrow({ where: { key: 'judge' } });
    expect((await practiceAnswer(cookie, session.sessionId, lessonExercise.id, { value: true })).statusCode).toBe(404);
    expect((await practiceAnswer(cookie, session.sessionId, pickId, { value: true })).json().error.code).toBe(
      'INVALID_ANSWER',
    );
    expect((await ctx.app.inject({ method: 'GET', url: '/api/me/practice' })).statusCode).toBe(401);
  });
});
