import type { FriendsDto, LeaderboardDto, PublicProfileDto, UserSearchDto } from '@frc/shared';
import { leaderboardWeek, localDayKey } from '@frc/shared';
import { randomUUID } from 'node:crypto';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createTestContext, registerUser } from '../../test/testApp.ts';
import { LEADERBOARD_SIZE } from './leaderboardService.ts';

const ctx = createTestContext();

beforeEach(() => ctx.reset());
afterAll(() => ctx.close());

/** Registers and onboards a user; returns its session cookie. */
async function user(username: string, teamNumber: number | null = null): Promise<string> {
  const cookie = await registerUser(ctx.app, { username, email: `${username}@example.com` });
  await ctx.app.inject({
    method: 'PUT',
    url: '/api/me/onboarding',
    headers: { cookie },
    payload: { trackSlugs: ['software'], activeTrackSlug: 'software', teamNumber, dailyGoalXp: 20 },
  });
  return cookie;
}

async function idOf(username: string): Promise<string> {
  return (await ctx.prisma.user.findUniqueOrThrow({ where: { username }, select: { id: true } })).id;
}

/** Adds XP straight to the ledger at `at` (default: now). */
async function giveXp(username: string, amount: number, at = new Date()): Promise<void> {
  await ctx.prisma.xpTransaction.create({
    data: {
      userId: await idOf(username),
      amount,
      reason: 'LESSON_COMPLETED',
      sourceId: randomUUID(),
      dayKey: localDayKey(at, 'UTC'),
      createdAt: at,
    },
  });
}

const request = (cookie: string, method: 'GET' | 'POST' | 'DELETE', url: string, payload?: object) =>
  ctx.app.inject({ method, url, headers: { cookie }, ...(payload && { payload }) });
const addFriend = (cookie: string, username: string) =>
  request(cookie, 'POST', '/api/me/friends/requests', { username });
const friends = async (cookie: string) => (await request(cookie, 'GET', '/api/me/friends')).json<FriendsDto>();
const board = async (cookie: string, query: string) =>
  (await request(cookie, 'GET', `/api/leaderboards?${query}`)).json<LeaderboardDto>();

describe('friends', () => {
  it('sends, accepts and removes a friend request', async () => {
    const ada = await user('ada');
    const grace = await user('grace');

    expect((await addFriend(ada, 'Grace')).json()).toEqual({ relation: 'outgoing' });
    expect((await friends(ada)).outgoing.map((r) => r.username)).toEqual(['grace']);
    expect((await friends(grace)).incoming.map((r) => r.username)).toEqual(['ada']);
    expect((await addFriend(ada, 'grace')).json().error.code).toBe('FRIEND_REQUEST_EXISTS');

    // Only the addressee can accept.
    expect((await request(ada, 'POST', '/api/me/friends/requests/grace/accept')).statusCode).toBe(404);
    expect((await request(grace, 'POST', '/api/me/friends/requests/ada/accept')).json()).toEqual({
      relation: 'friends',
    });
    expect((await friends(ada)).friends).toEqual([
      { username: 'grace', avatarUrl: null, teamNumber: null, weeklyXp: 0, streak: 0, since: expect.any(String) },
    ]);
    expect((await addFriend(grace, 'ada')).json().error.code).toBe('ALREADY_FRIENDS');

    expect((await request(grace, 'DELETE', '/api/me/friends/ada')).statusCode).toBe(204);
    expect(await friends(ada)).toEqual({ friends: [], incoming: [], outgoing: [] });
    // Removing again is harmless.
    expect((await request(grace, 'DELETE', '/api/me/friends/ada')).statusCode).toBe(204);
  });

  it('turns crossing requests into one friendship and lets requests be declined', async () => {
    const ada = await user('ada');
    const grace = await user('grace');
    const linus = await user('linus');
    await addFriend(ada, 'grace');
    expect((await addFriend(grace, 'ada')).json()).toEqual({ relation: 'friends' });
    expect(await ctx.prisma.friendship.count()).toBe(1);

    await addFriend(linus, 'ada');
    await request(ada, 'DELETE', '/api/me/friends/linus');
    expect((await friends(linus)).outgoing).toEqual([]);
  });

  it('rejects invalid targets', async () => {
    const ada = await user('ada');
    expect((await addFriend(ada, 'ada')).json().error.code).toBe('CANNOT_FRIEND_SELF');
    expect((await addFriend(ada, 'nobody')).statusCode).toBe(404);
    expect((await addFriend(ada, 'x')).statusCode).toBe(400);
    expect((await ctx.app.inject({ method: 'GET', url: '/api/me/friends' })).statusCode).toBe(401);
  });

  it("shows friends' weekly XP and streak", async () => {
    const ada = await user('ada');
    const grace = await user('grace');
    await addFriend(ada, 'grace');
    await request(grace, 'POST', '/api/me/friends/requests/ada/accept');
    await giveXp('grace', 25);
    await giveXp('grace', 40, leaderboardWeek(new Date(), -1).start);
    await ctx.prisma.userDailyActivity.create({
      data: {
        userId: await idOf('grace'),
        dayKey: localDayKey(new Date(), 'Europe/Istanbul'),
        xp: 25,
        lessonsCompleted: 1,
      },
    });
    expect((await friends(ada)).friends[0]).toMatchObject({ username: 'grace', weeklyXp: 25, streak: 1 });
  });
});

describe('GET /api/users (search)', () => {
  it('finds users by username prefix with their relation, excluding the searcher', async () => {
    const ada = await user('ada');
    await user('adam');
    await user('ad_min');
    await user('grace');
    await addFriend(ada, 'adam');
    const result = (await request(ada, 'GET', '/api/users?q=AD')).json<UserSearchDto>();
    expect(result.users.map((u) => [u.username, u.relation]).sort()).toEqual([
      ['ad_min', 'none'],
      ['adam', 'outgoing'],
    ]);
    // "_" is a literal character, not a LIKE wildcard.
    expect((await request(ada, 'GET', '/api/users?q=ad_')).json<UserSearchDto>().users.map((u) => u.username)).toEqual([
      'ad_min',
    ]);
    expect((await request(ada, 'GET', '/api/users?q=a')).statusCode).toBe(400);
    expect((await request(ada, 'GET', '/api/users?q=a%25')).statusCode).toBe(400);
  });
});

describe('GET /api/leaderboards', () => {
  it('ranks the global board by weekly XP, breaking ties by who reached the XP first', async () => {
    const ada = await user('ada');
    await user('grace');
    await user('linus');
    await user('idle');
    const hidden = await user('hidden');
    await request(hidden, 'GET', '/api/me');
    await ctx.app.inject({
      method: 'PATCH',
      url: '/api/me/settings',
      headers: { cookie: hidden },
      payload: { showOnLeaderboards: false },
    });
    await giveXp('grace', 30);
    // Same XP as grace, but reached earlier this week, so linus ranks above her.
    await giveXp('linus', 30, new Date(leaderboardWeek(new Date()).start.getTime() + 60_000));
    await giveXp('ada', 10);
    await giveXp('hidden', 99);
    await giveXp('ada', 500, leaderboardWeek(new Date(), -1).start);

    const current = await board(ada, 'scope=global');
    expect(current.entries.map((e) => [e.rank, e.username, e.xp, e.isMe])).toEqual([
      [1, 'linus', 30, false],
      [2, 'grace', 30, false],
      [3, 'ada', 10, true],
    ]);
    expect(current).toMatchObject({ total: 3, me: null, unavailable: null, region: null, week: 'current' });
    expect(current.startsAt).toBe(leaderboardWeek(new Date()).start.toISOString());

    const previous = await board(ada, 'scope=global&week=previous');
    expect(previous.entries.map((e) => [e.username, e.xp])).toEqual([['ada', 500]]);

    // An opted-out user still sees their own row.
    const own = await board(hidden, 'scope=global');
    expect(own.entries.find((e) => e.isMe)).toMatchObject({ username: 'hidden', rank: 1, xp: 99 });
  });

  it('limits the team board to team members and reports a missing team', async () => {
    const ada = await user('ada', 254);
    await user('grace', 254);
    await user('linus', 1678);
    const solo = await user('solo');
    await giveXp('grace', 20);
    await giveXp('linus', 50);
    expect((await board(ada, 'scope=team')).entries.map((e) => e.username)).toEqual(['grace', 'ada']);
    expect(await board(solo, 'scope=team')).toMatchObject({ unavailable: 'no-team', entries: [] });
  });

  it("ranks the region and the country of the user's team, sub-regions included", async () => {
    const tr = await ctx.prisma.region.create({ data: { code: 'TR', name: 'Türkiye' } });
    const istanbul = await ctx.prisma.region.create({ data: { code: 'TR-34', name: 'İstanbul', parentId: tr.id } });
    const ankara = await ctx.prisma.region.create({ data: { code: 'TR-06', name: 'Ankara', parentId: tr.id } });
    const de = await ctx.prisma.region.create({ data: { code: 'DE', name: 'Deutschland' } });
    const ada = await user('ada', 6228);
    await user('grace', 6229);
    await user('linus', 6230);
    const hans = await user('hans', 7000);
    const solo = await user('solo');
    const noRegion = await user('nora', 8000);
    await ctx.prisma.team.update({ where: { frcNumber: 6228 }, data: { regionId: istanbul.id } });
    await ctx.prisma.team.update({ where: { frcNumber: 6229 }, data: { regionId: istanbul.id } });
    await ctx.prisma.team.update({ where: { frcNumber: 6230 }, data: { regionId: ankara.id } });
    await ctx.prisma.team.update({ where: { frcNumber: 7000 }, data: { regionId: de.id } });
    for (const name of ['ada', 'grace', 'linus', 'hans']) await giveXp(name, 10);

    const region = await board(ada, 'scope=region');
    expect(region.entries.map((e) => e.username).sort()).toEqual(['ada', 'grace']);
    expect(region.region).toEqual({ code: 'TR-34', name: 'İstanbul' });
    const country = await board(ada, 'scope=country');
    expect(country.entries.map((e) => e.username).sort()).toEqual(['ada', 'grace', 'linus']);
    expect(country.region).toEqual({ code: 'TR', name: 'Türkiye' });
    // A team placed directly in a country: its region and country boards are the same.
    for (const scope of ['region', 'country']) {
      const own = await board(hans, `scope=${scope}`);
      expect(own.entries.map((e) => e.username)).toEqual(['hans']);
      expect(own.region).toEqual({ code: 'DE', name: 'Deutschland' });
    }
    expect(await board(solo, 'scope=region')).toMatchObject({ unavailable: 'no-team', entries: [] });
    expect(await board(noRegion, 'scope=country')).toMatchObject({ unavailable: 'no-region', entries: [] });
  });

  it('lists every friend, even without XP, on the friends board', async () => {
    const ada = await user('ada');
    const grace = await user('grace');
    await user('linus');
    await giveXp('linus', 80);
    await addFriend(ada, 'grace');
    await request(grace, 'POST', '/api/me/friends/requests/ada/accept');
    const result = await board(ada, 'scope=friends');
    expect(result.entries.map((e) => [e.rank, e.username, e.teamNumber])).toEqual([
      [1, 'ada', null],
      [2, 'grace', null],
    ]);
  });

  it("adds the user's own row below the top of a long board", async () => {
    const ada = await user('ada');
    await giveXp('ada', 1);
    const others = Array.from({ length: LEADERBOARD_SIZE + 2 }, (_, index) => `player_${index}`);
    await ctx.prisma.user.createMany({
      data: others.map((username) => ({ username, email: `${username}@example.com`, passwordHash: 'x' })),
    });
    const ids = await ctx.prisma.user.findMany({ where: { username: { in: others } }, select: { id: true } });
    await ctx.prisma.xpTransaction.createMany({
      data: ids.map(({ id }) => ({
        userId: id,
        amount: 5,
        reason: 'LESSON_COMPLETED',
        sourceId: randomUUID(),
        dayKey: localDayKey(new Date(), 'UTC'),
      })),
    });
    const result = await board(ada, 'scope=global');
    expect(result.entries).toHaveLength(LEADERBOARD_SIZE);
    expect(result.total).toBe(LEADERBOARD_SIZE + 3);
    expect(result.me).toMatchObject({ username: 'ada', rank: LEADERBOARD_SIZE + 3, isMe: true });
  });

  it('validates the query', async () => {
    const ada = await user('ada');
    expect((await request(ada, 'GET', '/api/leaderboards?scope=planet')).json().error.fields).toEqual({
      scope: 'SCOPE_INVALID',
    });
  });
});

describe('GET /api/users/:username (public profile)', () => {
  it('shows progress and the relation to the viewer', async () => {
    const ada = await user('ada');
    const grace = await user('grace');
    await giveXp('grace', 15);
    await addFriend(grace, 'ada');
    const profile = (await request(ada, 'GET', '/api/users/grace')).json<PublicProfileDto>();
    expect(profile).toMatchObject({ username: 'grace', weeklyXp: 15, relation: 'incoming', achievements: [] });
    expect((await request(ada, 'GET', '/api/users/ada')).json<PublicProfileDto>().relation).toBe('self');
  });
});
