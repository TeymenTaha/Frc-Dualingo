import type { MeDto, NotificationDto, NotificationListDto } from '@frc/shared';
import { addDays, leaderboardWeek, localDayKey } from '@frc/shared';
import { randomUUID } from 'node:crypto';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createTestContext, registerUser } from '../../test/testApp.ts';

const ctx = createTestContext();

beforeEach(() => ctx.reset());
afterAll(() => ctx.close());

const TIME_ZONE = 'Europe/Istanbul';

async function user(username: string, teamNumber: number | null = null): Promise<string> {
  const cookie = await registerUser(ctx.app, { username, email: `${username}@example.com`, timezone: TIME_ZONE });
  await ctx.app.inject({
    method: 'PUT',
    url: '/api/me/onboarding',
    headers: { cookie },
    payload: { trackSlugs: ['software'], activeTrackSlug: 'software', teamNumber, dailyGoalXp: 20 },
  });
  return cookie;
}

const idOf = async (username: string) =>
  (await ctx.prisma.user.findUniqueOrThrow({ where: { username }, select: { id: true } })).id;

const call = (cookie: string, method: 'GET' | 'POST' | 'PATCH' | 'DELETE', url: string, payload?: object) =>
  ctx.app.inject({ method, url, headers: { cookie }, ...(payload && { payload }) });
const list = async (cookie: string) => (await call(cookie, 'GET', '/api/me/notifications')).json<NotificationListDto>();
const types = (notifications: NotificationDto[]) => notifications.map((n) => n.type);

describe('friend notifications', () => {
  it('notifies the addressee of a request and the requester of the acceptance', async () => {
    const ada = await user('ada', 254);
    const grace = await user('grace');
    await call(ada, 'POST', '/api/me/friends/requests', { username: 'grace' });

    const inbox = await list(grace);
    expect(inbox.unread).toBe(1);
    expect(inbox.notifications[0]).toMatchObject({
      type: 'friend_request',
      read: false,
      actor: { username: 'ada', avatarUrl: null, teamNumber: 254 },
    });
    expect((await call(grace, 'GET', '/api/me/notifications/unread-count')).json()).toEqual({ unread: 1 });

    await call(grace, 'POST', '/api/me/friends/requests/ada/accept');
    // The handled request disappears; the requester hears about the acceptance.
    expect((await list(grace)).notifications).toEqual([]);
    expect((await list(ada)).notifications).toEqual([
      expect.objectContaining({ type: 'friend_accepted', actor: expect.objectContaining({ username: 'grace' }) }),
    ]);

    expect((await call(ada, 'POST', '/api/me/notifications/read')).statusCode).toBe(204);
    const read = await list(ada);
    expect(read.unread).toBe(0);
    expect(read.notifications[0]?.read).toBe(true);
  });

  it('removes a cancelled request and keeps one row when it is sent again', async () => {
    const ada = await user('ada');
    const grace = await user('grace');
    await call(ada, 'POST', '/api/me/friends/requests', { username: 'grace' });
    await call(ada, 'DELETE', '/api/me/friends/grace');
    expect((await list(grace)).notifications).toEqual([]);
    await call(ada, 'POST', '/api/me/friends/requests', { username: 'grace' });
    await call(grace, 'POST', '/api/me/notifications/read');
    await call(ada, 'DELETE', '/api/me/friends/grace');
    await call(ada, 'POST', '/api/me/friends/requests', { username: 'grace' });
    const inbox = await list(grace);
    expect(inbox.notifications).toHaveLength(1);
    expect(inbox.unread).toBe(1);
  });

  it('creates nothing for a muted type', async () => {
    const ada = await user('ada');
    const grace = await user('grace');
    const me = (
      await call(grace, 'PATCH', '/api/me/settings', { mutedNotifications: ['friend_request', 'friend_request'] })
    ).json<MeDto>();
    expect(me.mutedNotifications).toEqual(['friend_request']);
    await call(ada, 'POST', '/api/me/friends/requests', { username: 'grace' });
    expect((await list(grace)).notifications).toEqual([]);

    const invalid = await call(grace, 'PATCH', '/api/me/settings', { mutedNotifications: ['email'] });
    expect(invalid.statusCode).toBe(400);
  });
});

describe('achievement notifications', () => {
  it('announces each newly unlocked achievement once', async () => {
    const ada = await user('ada');
    await ctx.prisma.userDailyActivity.create({
      data: { userId: await idOf('ada'), dayKey: '2026-01-01', xp: 30, lessonsCompleted: 1, goalReached: true },
    });
    await call(ada, 'GET', '/api/me/achievements');
    await call(ada, 'GET', '/api/me/achievements');
    const achievements = (await list(ada)).notifications.filter((n) => n.type === 'achievement');
    expect(achievements).toEqual([
      expect.objectContaining({ achievement: expect.objectContaining({ key: 'first-goal', category: 'streak' }) }),
    ]);
  });
});

describe('streak reminder', () => {
  it('reminds once while the streak is at risk and drops the reminder once today is done', async () => {
    const ada = await user('ada');
    const id = await idOf('ada');
    const today = localDayKey(new Date(), TIME_ZONE);
    await ctx.prisma.userDailyActivity.create({
      data: { userId: id, dayKey: addDays(today, -1), xp: 10, lessonsCompleted: 1 },
    });

    await list(ada);
    const reminders = (await list(ada)).notifications.filter((n) => n.type === 'streak_at_risk');
    expect(reminders).toEqual([expect.objectContaining({ streak: 1 })]);

    await ctx.prisma.userDailyActivity.create({ data: { userId: id, dayKey: today, xp: 10, lessonsCompleted: 1 } });
    expect(types((await list(ada)).notifications)).not.toContain('streak_at_risk');
  });

  it('does not remind without a streak', async () => {
    const ada = await user('ada');
    expect((await list(ada)).notifications).toEqual([]);
  });
});

describe('weekly result', () => {
  async function giveLastWeekXp(username: string, amount: number) {
    const at = new Date(leaderboardWeek(new Date(), -1).start.getTime() + 60 * 60 * 1000);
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

  it("reports last week's friends and team ranks once", async () => {
    const ada = await user('ada', 254);
    const grace = await user('grace', 254);
    await user('linus', 254);
    await call(ada, 'POST', '/api/me/friends/requests', { username: 'grace' });
    await call(grace, 'POST', '/api/me/friends/requests/ada/accept');
    await giveLastWeekXp('ada', 20);
    await giveLastWeekXp('grace', 50);
    await giveLastWeekXp('linus', 10);

    await list(ada);
    const results = (await list(ada)).notifications.filter((n) => n.type === 'weekly_result');
    expect(results).toEqual([
      expect.objectContaining({
        xp: 20,
        weekStart: leaderboardWeek(new Date(), -1).start.toISOString(),
        friends: { rank: 2, total: 2 },
        team: { rank: 2, total: 3 },
      }),
    ]);
  });

  it('stays silent without XP last week', async () => {
    const ada = await user('ada', 254);
    await user('grace', 254);
    await giveLastWeekXp('grace', 50);
    expect(types((await list(ada)).notifications)).not.toContain('weekly_result');
  });
});

it('requires a session', async () => {
  expect((await ctx.app.inject({ method: 'GET', url: '/api/me/notifications' })).statusCode).toBe(401);
});
