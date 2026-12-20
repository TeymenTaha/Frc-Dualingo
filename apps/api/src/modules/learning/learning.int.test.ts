import type { LearnTrackDto, PathDetailDto } from '@frc/shared';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createTestContext, registerUser } from '../../test/testApp.ts';

const ctx = createTestContext();

beforeEach(() => ctx.reset());
afterAll(() => ctx.close());

async function onboardedUser(trackSlugs: string[] = ['software']): Promise<string> {
  const cookie = await registerUser(ctx.app);
  await ctx.app.inject({
    method: 'PUT',
    url: '/api/me/onboarding',
    headers: { cookie },
    payload: { trackSlugs, activeTrackSlug: trackSlugs[0], teamNumber: null, dailyGoalXp: 20 },
  });
  return cookie;
}

async function complete(...lessonSlugs: string[]): Promise<void> {
  const user = await ctx.prisma.user.findFirstOrThrow();
  const lessons = await ctx.prisma.lesson.findMany({ where: { slug: { in: lessonSlugs } } });
  await ctx.prisma.lessonCompletion.createMany({
    data: lessons.map((lesson) => ({ userId: user.id, lessonId: lesson.id, bestScore: 100 })),
  });
}

async function getTrack(cookie: string, slug: string) {
  return ctx.app.inject({ method: 'GET', url: `/api/learn/tracks/${slug}`, headers: { cookie } });
}

async function getPath(cookie: string, slug: string): Promise<PathDetailDto> {
  const response = await ctx.app.inject({ method: 'GET', url: `/api/learn/paths/${slug}`, headers: { cookie } });
  expect(response.statusCode).toBe(200);
  return response.json();
}

const lessonStatuses = (path: PathDetailDto) =>
  Object.fromEntries(path.stages.flatMap((stage) => stage.lessons.map((lesson) => [lesson.slug, lesson.status])));

describe('GET /api/learn/tracks/:trackSlug', () => {
  it('lists paths with progress, prerequisites and the current path', async () => {
    const cookie = await onboardedUser();
    const response = await getTrack(cookie, 'software');
    expect(response.statusCode).toBe(200);
    const learn: LearnTrackDto = response.json();
    expect(learn.currentPathSlug).toBe('basics');
    expect(learn.paths.map((path) => [path.slug, path.status, path.completedLessons, path.totalLessons])).toEqual([
      ['basics', 'available', 0, 3],
      ['advanced', 'locked', 0, 2],
    ]);
    expect(learn.paths[1]?.prerequisites).toEqual([
      { slug: 'basics', trackSlug: 'software', title: { en: 'Basics', tr: 'Basics (tr)' }, completed: false },
      { slug: 'wiring', trackSlug: 'electronics', title: { en: 'Wiring', tr: 'Wiring (tr)' }, completed: false },
    ]);
  });

  it('only serves tracks the user selected', async () => {
    const cookie = await onboardedUser();
    expect((await getTrack(cookie, 'electronics')).statusCode).toBe(403);
    expect((await getTrack(cookie, 'cooking')).statusCode).toBe(404);
    expect((await ctx.app.inject({ method: 'GET', url: '/api/learn/tracks/software' })).statusCode).toBe(401);
  });
});

describe('GET /api/learn/paths/:pathSlug', () => {
  it('opens lessons one by one across stages', async () => {
    const cookie = await onboardedUser();
    expect(lessonStatuses(await getPath(cookie, 'basics'))).toEqual({ 'b-1': 'available', 'b-2': 'locked', 'b-3': 'locked' });

    await complete('b-1', 'b-2');
    const path = await getPath(cookie, 'basics');
    expect(lessonStatuses(path)).toEqual({ 'b-1': 'completed', 'b-2': 'completed', 'b-3': 'available' });
    expect(path.stages.map((stage) => stage.status)).toEqual(['completed', 'available']);
    expect(path.stages[1]?.description).toEqual({ en: 'Second stage', tr: 'Second stage (tr)' });
  });

  it('keeps a path locked until prerequisites in every track are complete', async () => {
    const cookie = await onboardedUser();
    await complete('b-1', 'b-2', 'b-3');
    const afterBasics = await getPath(cookie, 'advanced');
    expect(afterBasics.status).toBe('locked');
    expect(lessonStatuses(afterBasics)).toEqual({ 'a-1': 'locked', 'a-2': 'locked' });

    await complete('w-1');
    const afterWiring = await getPath(cookie, 'advanced');
    expect(afterWiring.status).toBe('available');
    expect(lessonStatuses(afterWiring)).toEqual({ 'a-1': 'available', 'a-2': 'locked' });

    const learn: LearnTrackDto = (await getTrack(cookie, 'software')).json();
    expect(learn.paths[0]?.status).toBe('completed');
    expect(learn.currentPathSlug).toBe('advanced');
  });

  it('unlocks every path and lesson for admins only', async () => {
    const cookie = await onboardedUser();
    await ctx.prisma.user.updateMany({ data: { role: 'ADMIN' } });
    const advanced = await getPath(cookie, 'advanced');
    expect(advanced.status).toBe('available');
    expect(lessonStatuses(advanced)).toEqual({ 'a-1': 'available', 'a-2': 'available' });
    expect(lessonStatuses(await getPath(cookie, 'basics'))).toEqual({ 'b-1': 'available', 'b-2': 'available', 'b-3': 'available' });

    await ctx.prisma.user.updateMany({ data: { role: 'USER' } });
    expect(lessonStatuses(await getPath(cookie, 'advanced'))).toEqual({ 'a-1': 'locked', 'a-2': 'locked' });
  });

  it('ignores archived lessons', async () => {
    const cookie = await onboardedUser();
    await ctx.prisma.lesson.update({ where: { slug: 'b-3' }, data: { archivedAt: new Date() } });
    try {
      const path = await getPath(cookie, 'basics');
      expect(path.totalLessons).toBe(2);
      expect(path.stages.find((stage) => stage.slug === 'basics-2')?.lessons).toEqual([]);
    } finally {
      await ctx.prisma.lesson.update({ where: { slug: 'b-3' }, data: { archivedAt: null } });
    }
  });

  it('rejects paths of unselected tracks and unknown paths', async () => {
    const cookie = await onboardedUser();
    expect((await ctx.app.inject({ method: 'GET', url: '/api/learn/paths/wiring', headers: { cookie } })).statusCode).toBe(403);
    expect((await ctx.app.inject({ method: 'GET', url: '/api/learn/paths/nope', headers: { cookie } })).statusCode).toBe(404);
  });
});

describe('PUT /api/me/active-track', () => {
  it('switches between selected tracks only', async () => {
    const cookie = await onboardedUser(['software', 'electronics']);
    const ok = await ctx.app.inject({
      method: 'PUT',
      url: '/api/me/active-track',
      headers: { cookie },
      payload: { trackSlug: 'electronics' },
    });
    expect(ok.json().activeTrackSlug).toBe('electronics');

    const rejected = await ctx.app.inject({
      method: 'PUT',
      url: '/api/me/active-track',
      headers: { cookie },
      payload: { trackSlug: 'pr' },
    });
    expect(rejected.statusCode).toBe(400);
    expect(rejected.json().error.fields).toEqual({ trackSlug: 'TRACK_INVALID' });
  });
});
