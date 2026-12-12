import type { ConceptDto, ConceptListDto, CodeOrderingView, LessonPlayDto } from '@frc/shared';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createTestContext, registerUser } from '../../test/testApp.ts';

const ctx = createTestContext();

beforeEach(() => ctx.reset());
afterAll(() => ctx.close());

let userCount = 0;
async function user(trackSlugs: string[] = ['software']): Promise<string> {
  userCount++;
  const cookie = await registerUser(ctx.app, { email: `learner${userCount}@example.test`, username: `learner_${userCount}` });
  await ctx.app.inject({
    method: 'PUT',
    url: '/api/me/onboarding',
    headers: { cookie },
    payload: { trackSlugs, activeTrackSlug: trackSlugs[0], teamNumber: null, dailyGoalXp: 20 },
  });
  return cookie;
}

const get = (cookie: string, url: string) => ctx.app.inject({ method: 'GET', url, headers: { cookie } });
const mark = (cookie: string, slug: string, learned: boolean) =>
  ctx.app.inject({ method: learned ? 'PUT' : 'DELETE', url: `/api/me/concepts/${slug}`, headers: { cookie } });

async function completeLessonB1(cookie: string) {
  const lesson: LessonPlayDto = (await ctx.app.inject({ method: 'POST', url: '/api/lessons/b-1/attempts', headers: { cookie } })).json();
  const send = (exerciseKey: string, answer: Record<string, unknown>) =>
    ctx.app.inject({ method: 'POST', url: `/api/attempts/${lesson.attemptId}/answers`, headers: { cookie }, payload: { exerciseKey, answer } });
  await send('pick', { selected: ['a'] });
  await send('judge', { value: true });
  const block = lesson.blocks.find((entry) => entry.kind === 'exercise' && entry.exercise.key === 'order');
  if (block?.kind !== 'exercise') throw new Error('missing ordering exercise');
  const view = block.exercise as CodeOrderingView;
  const order = ['int a = 1;', 'int b = a;', 'int c = b;'].map((code) => view.lines.find((line) => line.code === code)?.id);
  expect((await send('order', { order })).json()).toMatchObject({ correct: true });
}

describe('GET /api/concepts/:conceptSlug', () => {
  it('returns the knowledge card with related concepts and the introducing lesson', async () => {
    const cookie = await user();
    const response = await get(cookie, '/api/concepts/variable');
    expect(response.statusCode).toBe(200);
    const concept: ConceptDto = response.json();
    expect(concept).toMatchObject({
      slug: 'variable',
      trackSlug: 'software',
      status: 'new',
      learnedAt: null,
      examples: [{ code: 'int x = 1;' }],
      diagram: null,
      related: [{ slug: 'integer' }],
      introducedIn: { slug: 'b-1', trackSlug: 'software', pathSlug: 'basics', status: 'available' },
    });
    expect((await get(cookie, '/api/concepts/integer')).json()).toMatchObject({ introducedIn: null });
  });

  it('reports the lesson as unavailable when its track is not selected', async () => {
    const cookie = await user(['electronics']);
    expect((await get(cookie, '/api/concepts/variable')).json()).toMatchObject({ introducedIn: { status: 'unavailable' } });
  });

  it('requires a session and a known slug', async () => {
    expect((await ctx.app.inject({ method: 'GET', url: '/api/concepts/variable' })).statusCode).toBe(401);
    const cookie = await user();
    expect((await get(cookie, '/api/concepts/unknown')).statusCode).toBe(404);
    expect((await get(cookie, '/api/concepts/Bad_Slug')).statusCode).toBe(400);
  });
});

describe('learned concepts', () => {
  it('lists concepts met in completed lessons as seen and marked ones as learned', async () => {
    const cookie = await user();
    expect((await get(cookie, '/api/me/concepts')).json<ConceptListDto>().concepts).toEqual([]);

    await completeLessonB1(cookie);
    expect((await get(cookie, '/api/me/concepts')).json<ConceptListDto>().concepts).toEqual([
      expect.objectContaining({ slug: 'variable', status: 'seen', learnedAt: null, introducedIn: expect.objectContaining({ slug: 'b-1' }) }),
    ]);

    const marked = await mark(cookie, 'integer', true);
    expect(marked.statusCode).toBe(200);
    expect(marked.json()).toMatchObject({ status: 'learned', learnedAt: expect.any(String) });
    // Idempotent.
    expect((await mark(cookie, 'integer', true)).statusCode).toBe(200);
    const list = (await get(cookie, '/api/me/concepts')).json<ConceptListDto>().concepts;
    expect(list.map((concept) => [concept.slug, concept.status])).toEqual([
      ['integer', 'learned'],
      ['variable', 'seen'],
    ]);

    expect((await mark(cookie, 'integer', false)).json()).toEqual({ status: 'new', learnedAt: null });
    expect((await mark(cookie, 'variable', false)).json()).toEqual({ status: 'seen', learnedAt: null });
    expect((await get(cookie, '/api/me/concepts')).json<ConceptListDto>().concepts.map((concept) => concept.slug)).toEqual(['variable']);
  });

  it('keeps each user’s learned concepts separate', async () => {
    const first = await user();
    const second = await user();
    await mark(first, 'variable', true);
    expect((await get(second, '/api/concepts/variable')).json()).toMatchObject({ status: 'new' });
    expect((await get(second, '/api/me/concepts')).json<ConceptListDto>().concepts).toEqual([]);
  });

  it('rejects unknown concepts', async () => {
    const cookie = await user();
    expect((await mark(cookie, 'unknown', true)).statusCode).toBe(404);
  });
});
