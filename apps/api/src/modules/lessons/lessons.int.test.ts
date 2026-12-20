import type { AnswerResultDto, CodeOrderingView, LessonPlayDto } from '@frc/shared';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createTestContext, registerUser } from '../../test/testApp.ts';

const ctx = createTestContext();

beforeEach(() => ctx.reset());
afterAll(() => ctx.close());

async function onboardedUser(email?: string): Promise<string> {
  const cookie = await registerUser(ctx.app, email ? { email, username: email.split('@')[0] ?? 'user' } : {});
  await ctx.app.inject({
    method: 'PUT',
    url: '/api/me/onboarding',
    headers: { cookie },
    payload: { trackSlugs: ['software'], activeTrackSlug: 'software', teamNumber: null, dailyGoalXp: 20 },
  });
  return cookie;
}

async function start(cookie: string, slug = 'b-1') {
  return ctx.app.inject({ method: 'POST', url: `/api/lessons/${slug}/attempts`, headers: { cookie } });
}

async function play(cookie: string): Promise<LessonPlayDto> {
  const response = await start(cookie);
  expect(response.statusCode).toBe(201);
  return response.json();
}

async function answer(cookie: string, attemptId: string, exerciseKey: string, value: Record<string, unknown>) {
  return ctx.app.inject({
    method: 'POST',
    url: `/api/attempts/${attemptId}/answers`,
    headers: { cookie },
    payload: { exerciseKey, answer: value },
  });
}

function orderAnswer(lesson: LessonPlayDto) {
  const block = lesson.blocks.find((entry) => entry.kind === 'exercise' && entry.exercise.key === 'order');
  if (block?.kind !== 'exercise') throw new Error('missing ordering exercise');
  const view = block.exercise as CodeOrderingView;
  return { order: ['int a = 1;', 'int b = a;', 'int c = b;'].map((code) => view.lines.find((line) => line.code === code)?.id) };
}

/** Answers every exercise correctly; returns the last result. */
async function solveAll(cookie: string, lesson: LessonPlayDto): Promise<AnswerResultDto> {
  await answer(cookie, lesson.attemptId, 'pick', { selected: ['a'] });
  await answer(cookie, lesson.attemptId, 'judge', { value: true });
  return (await answer(cookie, lesson.attemptId, 'order', orderAnswer(lesson))).json();
}

describe('POST /api/lessons/:lessonSlug/attempts', () => {
  it('returns teaching blocks and exercise views without solutions', async () => {
    const cookie = await onboardedUser();
    const lesson = await play(cookie);
    expect(lesson.lesson).toMatchObject({ slug: 'b-1', trackSlug: 'software', pathSlug: 'basics', completed: false });
    expect(lesson.blocks.map((block) => (block.kind === 'text' ? 'text' : block.exercise.type))).toEqual([
      'text',
      'multiple-choice',
      'true-false',
      'code-ordering',
    ]);
    expect(lesson.blocks[0]).toEqual({ kind: 'text', body: { en: 'Intro to [[concept:variable|variables]]', tr: 'Intro to [[concept:variable|variables]] (tr)' }, code: 'int x = 1;', image: null });
    const payload = JSON.stringify(lesson.blocks);
    expect(payload).not.toContain('"correct"');
    expect(payload).not.toContain('"explanation"');
    expect(payload).not.toContain('Not B');
  });

  it('refuses locked, unprepared, unknown and unselected lessons', async () => {
    const cookie = await onboardedUser();
    expect((await start(cookie, 'b-2')).json().error.code).toBe('LESSON_LOCKED');
    await solveAll(cookie, await play(cookie));
    const notReady = await start(cookie, 'b-2');
    expect(notReady.statusCode).toBe(409);
    expect(notReady.json().error.code).toBe('LESSON_NOT_READY');
    expect((await start(cookie, 'nope')).statusCode).toBe(404);
    expect((await start(cookie, 'w-1')).statusCode).toBe(403);
    expect((await ctx.app.inject({ method: 'POST', url: '/api/lessons/b-1/attempts' })).statusCode).toBe(401);
  });

  it('lets an admin start a lesson that is locked for learners', async () => {
    const cookie = await onboardedUser();
    expect((await start(cookie, 'b-2')).json().error.code).toBe('LESSON_LOCKED');
    await ctx.prisma.user.updateMany({ data: { role: 'ADMIN' } });
    // b-2 opens, so the next check is about its (empty) content rather than its lock.
    expect((await start(cookie, 'b-2')).json().error.code).toBe('LESSON_NOT_READY');
  });
});

describe('POST /api/attempts/:attemptId/answers', () => {
  it('grades answers, completes the lesson and awards XP once', async () => {
    const cookie = await onboardedUser();
    const lesson = await play(cookie);

    const wrong: AnswerResultDto = (await answer(cookie, lesson.attemptId, 'pick', { selected: ['b'] })).json();
    expect(wrong).toEqual({
      correct: false,
      mistakes: ['b'],
      feedback: [{ en: 'Not B', tr: 'Not B (tr)' }],
      explanation: { en: 'A is right', tr: 'A is right (tr)' },
      result: null,
    });

    const result = await solveAll(cookie, lesson);
    expect(result.correct).toBe(true);
    expect(result.result).toEqual({
      score: 67,
      perfect: false,
      firstCompletion: true,
      xpAwarded: [{ reason: 'LESSON_COMPLETED', amount: 10 }],
      totalXp: 10,
      streak: { current: 1, longest: 1, activeToday: true },
      dailyGoal: { xp: 10, goal: 20, reached: false, reachedNow: false },
      newAchievements: [
        expect.objectContaining({ key: 'first-lesson', progress: 1, unlockedAt: expect.any(String) }),
        expect.objectContaining({ key: 'track-software' }),
      ],
    });

    const path = (await ctx.app.inject({ method: 'GET', url: '/api/learn/paths/basics', headers: { cookie } })).json();
    expect(path.stages[0].lessons[0]).toMatchObject({ slug: 'b-1', status: 'completed', ready: true });
    expect(path.stages[0].lessons[1]).toMatchObject({ slug: 'b-2', status: 'available', ready: false });

    const closed = await answer(cookie, lesson.attemptId, 'pick', { selected: ['a'] });
    expect(closed.json().error.code).toBe('ATTEMPT_CLOSED');
  });

  it('gives practice XP once per day and the perfect bonus once', async () => {
    const cookie = await onboardedUser();
    const first = await play(cookie);
    await answer(cookie, first.attemptId, 'pick', { selected: ['b'] });
    expect((await solveAll(cookie, first)).result).toMatchObject({ perfect: false, totalXp: 10 });

    const review = await play(cookie);
    expect(review.lesson.completed).toBe(true);
    expect((await solveAll(cookie, review)).result).toMatchObject({
      score: 100,
      perfect: true,
      firstCompletion: false,
      xpAwarded: [
        { reason: 'LESSON_PRACTICE', amount: 3 },
        { reason: 'LESSON_PERFECT', amount: 5 },
      ],
      totalXp: 18,
    });

    expect((await solveAll(cookie, await play(cookie))).result).toMatchObject({ xpAwarded: [], totalXp: 18 });
    const completion = await ctx.prisma.lessonCompletion.findFirstOrThrow();
    expect(completion).toMatchObject({ bestScore: 100, completionCount: 3 });
    expect(await ctx.prisma.xpTransaction.count()).toBe(3);
    expect((await ctx.prisma.userStats.findFirstOrThrow()).totalXp).toBe(18);
  });

  it('rejects repeated, malformed and foreign answers', async () => {
    const cookie = await onboardedUser();
    const lesson = await play(cookie);
    await answer(cookie, lesson.attemptId, 'judge', { value: true });
    expect((await answer(cookie, lesson.attemptId, 'judge', { value: true })).json().error.code).toBe('ALREADY_ANSWERED');

    const malformed = await answer(cookie, lesson.attemptId, 'pick', { value: true });
    expect(malformed.statusCode).toBe(400);
    expect(malformed.json().error.code).toBe('INVALID_ANSWER');
    expect((await answer(cookie, lesson.attemptId, 'nope', { value: true })).statusCode).toBe(404);

    const other = await onboardedUser('other@example.test');
    expect((await answer(other, lesson.attemptId, 'pick', { selected: ['a'] })).statusCode).toBe(404);
  });
});
