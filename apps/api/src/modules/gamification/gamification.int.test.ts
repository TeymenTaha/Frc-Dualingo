import type { AchievementListDto, CodeOrderingView, DashboardDto, LessonPlayDto, LessonResultDto } from '@frc/shared';
import { addDays, localDayKey } from '@frc/shared';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createTestContext, registerUser } from '../../test/testApp.ts';

const ctx = createTestContext();

beforeEach(() => ctx.reset());
afterAll(() => ctx.close());

const TIME_ZONE = 'Europe/Istanbul';

async function user(dailyGoalXp = 20): Promise<string> {
  const cookie = await registerUser(ctx.app, { timezone: TIME_ZONE });
  await ctx.app.inject({
    method: 'PUT',
    url: '/api/me/onboarding',
    headers: { cookie },
    payload: { trackSlugs: ['software'], activeTrackSlug: 'software', teamNumber: null, dailyGoalXp },
  });
  return cookie;
}

const get = <T>(cookie: string, url: string) => ctx.app.inject({ method: 'GET', url, headers: { cookie } }).then((r) => r.json<T>());

/** Plays lesson b-1; answers every exercise right on the first try unless `mistake` is set. */
async function completeB1(cookie: string, mistake = false): Promise<LessonResultDto> {
  const lesson: LessonPlayDto = (await ctx.app.inject({ method: 'POST', url: '/api/lessons/b-1/attempts', headers: { cookie } })).json();
  const send = (exerciseKey: string, answer: Record<string, unknown>) =>
    ctx.app.inject({ method: 'POST', url: `/api/attempts/${lesson.attemptId}/answers`, headers: { cookie }, payload: { exerciseKey, answer } });
  if (mistake) await send('pick', { selected: ['b'] });
  await send('pick', { selected: ['a'] });
  await send('judge', { value: true });
  const block = lesson.blocks.find((entry) => entry.kind === 'exercise' && entry.exercise.key === 'order');
  if (block?.kind !== 'exercise') throw new Error('missing ordering exercise');
  const view = block.exercise as CodeOrderingView;
  const order = ['int a = 1;', 'int b = a;', 'int c = b;'].map((code) => view.lines.find((line) => line.code === code)?.id);
  const result = (await send('order', { order })).json().result as LessonResultDto | null;
  if (!result) throw new Error('lesson not completed');
  return result;
}

async function userId(): Promise<string> {
  return (await ctx.prisma.user.findFirstOrThrow({ select: { id: true } })).id;
}

describe('daily goal and streak', () => {
  it('reports reaching the goal exactly once per day', async () => {
    const cookie = await user(10);
    const first = await completeB1(cookie);
    expect(first.dailyGoal).toEqual({ xp: 15, goal: 10, reached: true, reachedNow: true });
    expect(first.newAchievements.map((a) => a.key)).toContain('first-goal');
    const again = await completeB1(cookie);
    expect(again.dailyGoal).toMatchObject({ xp: 18, reached: true, reachedNow: false });
  });

  it('continues a streak from yesterday and resets after a gap', async () => {
    const cookie = await user();
    const id = await userId();
    const today = localDayKey(new Date(), TIME_ZONE);
    await ctx.prisma.userDailyActivity.createMany({
      data: [
        { userId: id, dayKey: addDays(today, -1), xp: 10, lessonsCompleted: 1 },
        { userId: id, dayKey: addDays(today, -2), xp: 10, lessonsCompleted: 1 },
        { userId: id, dayKey: addDays(today, -5), xp: 10, lessonsCompleted: 1 },
      ],
    });
    expect((await get<DashboardDto>(cookie, '/api/me/dashboard')).streak).toEqual({ current: 2, longest: 2, activeToday: false });
    const result = await completeB1(cookie);
    expect(result.streak).toEqual({ current: 3, longest: 3, activeToday: true });
    expect(result.newAchievements.map((a) => a.key)).toContain('streak-3');
  });
});

describe('GET /api/me/dashboard', () => {
  it('summarizes today, the week, the next lesson and achievements', async () => {
    const cookie = await user();
    const empty = await get<DashboardDto>(cookie, '/api/me/dashboard');
    expect(empty).toMatchObject({
      today: { xp: 0, goal: 20, reached: false },
      streak: { current: 0, longest: 0, activeToday: false },
      totalXp: 0,
      next: { slug: 'b-1', trackSlug: 'software', pathSlug: 'basics' },
      achievements: { recent: [], unlocked: 0 },
    });
    expect(empty.week).toHaveLength(7);
    expect(empty.week.at(-1)?.dayKey).toBe(localDayKey(new Date(), TIME_ZONE));

    await completeB1(cookie);
    const after = await get<DashboardDto>(cookie, '/api/me/dashboard');
    expect(after.today.xp).toBe(15);
    expect(after.week.at(-1)).toMatchObject({ xp: 15, goalReached: false });
    expect(after.totalXp).toBe(15);
    // b-2 has no content yet, so no playable lesson is next.
    expect(after.next).toBeNull();
    expect(after.achievements.recent.map((a) => a.key)).toEqual(expect.arrayContaining(['first-lesson', 'first-perfect']));
    expect(after.achievements.next).not.toBeNull();
  });

  it('requires a session', async () => {
    expect((await ctx.app.inject({ method: 'GET', url: '/api/me/dashboard' })).statusCode).toBe(401);
  });
});

describe('achievements', () => {
  it('grants achievements the user already qualifies for when they are read', async () => {
    const cookie = await user();
    const id = await userId();
    await ctx.prisma.userDailyActivity.create({ data: { userId: id, dayKey: '2026-01-01', xp: 30, lessonsCompleted: 1, goalReached: true } });
    const list = (await get<AchievementListDto>(cookie, '/api/me/achievements')).achievements;
    expect(list.find((a) => a.key === 'first-goal')?.unlockedAt).toEqual(expect.any(String));
  });

  it('lists every achievement with progress and unlocks concept achievements', async () => {
    const cookie = await user();
    await completeB1(cookie, true);
    await ctx.app.inject({ method: 'PUT', url: '/api/me/concepts/variable', headers: { cookie } });
    const list = (await get<AchievementListDto>(cookie, '/api/me/achievements')).achievements;
    const byKey = new Map(list.map((achievement) => [achievement.key, achievement]));
    expect(byKey.get('first-lesson')).toMatchObject({ progress: 1, unlockedAt: expect.any(String) });
    expect(byKey.get('first-perfect')).toMatchObject({ progress: 0, unlockedAt: null });
    expect(byKey.get('lessons-10')).toMatchObject({ progress: 1, target: 10, unlockedAt: null });
    expect(byKey.get('first-concept')?.unlockedAt).not.toBeNull();

    // Unlocks are permanent.
    await ctx.app.inject({ method: 'DELETE', url: '/api/me/concepts/variable', headers: { cookie } });
    const again = (await get<AchievementListDto>(cookie, '/api/me/achievements')).achievements;
    expect(again.find((a) => a.key === 'first-concept')?.unlockedAt).not.toBeNull();
  });
});
