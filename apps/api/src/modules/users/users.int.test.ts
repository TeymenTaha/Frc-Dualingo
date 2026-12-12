import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createTestContext, registerUser } from '../../test/testApp.ts';

const ctx = createTestContext();

beforeEach(() => ctx.reset());
afterAll(() => ctx.close());

const ONBOARDING = {
  trackSlugs: ['software', 'electronics'],
  activeTrackSlug: 'electronics',
  teamNumber: 6232,
  dailyGoalXp: 30,
};

describe('GET /api/tracks', () => {
  it('lists the four tracks in order with localized names', async () => {
    const response = await ctx.app.inject({ method: 'GET', url: '/api/tracks' });
    expect(response.statusCode).toBe(200);
    const tracks = response.json();
    expect(tracks.map((track: { slug: string }) => track.slug)).toEqual(['software', 'mechanical', 'electronics', 'pr']);
    expect(tracks[0].name).toEqual({ en: 'Software', tr: 'Yazılım' });
  });
});

describe('PUT /api/me/onboarding', () => {
  it('saves tracks, active track, team and daily goal', async () => {
    const cookie = await registerUser(ctx.app);
    const response = await ctx.app.inject({ method: 'PUT', url: '/api/me/onboarding', headers: { cookie }, payload: ONBOARDING });
    expect(response.statusCode).toBe(200);
    const me = response.json();
    expect(me).toMatchObject({
      onboardingCompleted: true,
      activeTrackSlug: 'electronics',
      dailyGoalXp: 30,
      team: { frcNumber: 6232, name: null },
    });
    expect(me.tracks.map((track: { slug: string }) => track.slug)).toEqual(['software', 'electronics']);
  });

  it('puts users with the same team number on the same team', async () => {
    const first = await registerUser(ctx.app);
    const second = await registerUser(ctx.app, { email: 'grace@example.com', username: 'grace' });
    for (const cookie of [first, second]) {
      await ctx.app.inject({ method: 'PUT', url: '/api/me/onboarding', headers: { cookie }, payload: ONBOARDING });
    }
    expect(await ctx.prisma.team.count()).toBe(1);
    const team = await ctx.prisma.team.findUniqueOrThrow({ where: { frcNumber: 6232 }, include: { members: true } });
    expect(team.members).toHaveLength(2);
  });

  it('rejects unknown tracks and an active track that is not selected', async () => {
    const cookie = await registerUser(ctx.app);
    const unknown = await ctx.app.inject({
      method: 'PUT',
      url: '/api/me/onboarding',
      headers: { cookie },
      payload: { ...ONBOARDING, trackSlugs: ['software', 'cooking'], activeTrackSlug: 'software' },
    });
    expect(unknown.statusCode).toBe(400);
    expect(unknown.json().error.fields).toEqual({ trackSlugs: 'TRACK_INVALID' });

    const inactive = await ctx.app.inject({
      method: 'PUT',
      url: '/api/me/onboarding',
      headers: { cookie },
      payload: { ...ONBOARDING, activeTrackSlug: 'pr' },
    });
    expect(inactive.statusCode).toBe(400);
    expect(inactive.json().error.fields).toEqual({ activeTrackSlug: 'ACTIVE_TRACK_NOT_SELECTED' });
  });

  it('requires authentication', async () => {
    const response = await ctx.app.inject({ method: 'PUT', url: '/api/me/onboarding', payload: ONBOARDING });
    expect(response.statusCode).toBe(401);
  });
});

describe('profile updates', () => {
  it('updates tracks, team and settings independently', async () => {
    const cookie = await registerUser(ctx.app);
    await ctx.app.inject({ method: 'PUT', url: '/api/me/onboarding', headers: { cookie }, payload: ONBOARDING });

    const tracks = await ctx.app.inject({
      method: 'PUT',
      url: '/api/me/tracks',
      headers: { cookie },
      payload: { trackSlugs: ['pr'], activeTrackSlug: 'pr' },
    });
    expect(tracks.json()).toMatchObject({ activeTrackSlug: 'pr', tracks: [{ slug: 'pr' }] });

    const team = await ctx.app.inject({ method: 'PUT', url: '/api/me/team', headers: { cookie }, payload: { teamNumber: null } });
    expect(team.json().team).toBeNull();

    const settings = await ctx.app.inject({
      method: 'PATCH',
      url: '/api/me/settings',
      headers: { cookie },
      payload: { locale: 'en', displayName: '  Ada Lovelace ', dailyGoalXp: 50 },
    });
    expect(settings.json()).toMatchObject({ locale: 'en', displayName: 'Ada Lovelace', dailyGoalXp: 50 });
  });

  it('rejects an empty settings update', async () => {
    const cookie = await registerUser(ctx.app);
    const response = await ctx.app.inject({ method: 'PATCH', url: '/api/me/settings', headers: { cookie }, payload: {} });
    expect(response.statusCode).toBe(400);
  });
});

describe('GET /api/users/:username', () => {
  it('returns only public fields', async () => {
    const viewer = await registerUser(ctx.app);
    const owner = await registerUser(ctx.app, { email: 'grace@example.com', username: 'grace' });
    await ctx.app.inject({ method: 'PATCH', url: '/api/me/settings', headers: { cookie: owner }, payload: { displayName: 'Grace Hopper' } });

    const response = await ctx.app.inject({ method: 'GET', url: '/api/users/Grace', headers: { cookie: viewer } });
    expect(response.statusCode).toBe(200);
    const profile = response.json();
    expect(Object.keys(profile).sort()).toEqual([
      'achievements',
      'avatarUrl',
      'createdAt',
      'relation',
      'streak',
      'team',
      'totalXp',
      'tracks',
      'username',
      'weeklyXp',
    ]);
    expect(response.body).not.toContain('Grace Hopper');
    expect(response.body).not.toContain('grace@example.com');
  });

  it('returns 404 for an unknown user and 401 without a session', async () => {
    const cookie = await registerUser(ctx.app);
    expect((await ctx.app.inject({ method: 'GET', url: '/api/users/nobody', headers: { cookie } })).statusCode).toBe(404);
    expect((await ctx.app.inject({ method: 'GET', url: '/api/users/ada' })).statusCode).toBe(401);
  });
});
