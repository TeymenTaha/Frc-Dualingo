import {
  ACHIEVEMENTS,
  leaderboardWeek,
  localDayKey,
  type NotificationDto,
  type NotificationListDto,
  type NotificationType,
  type WeeklyRankDto,
} from '@frc/shared';
import { z } from 'zod';
import type { NotificationType as DbNotificationType, Prisma } from '../../generated/prisma/client.ts';
import type { Db } from '../../lib/db.ts';
import { getStreak } from '../gamification/gamificationService.ts';
import { toUserSummary } from '../social/friendService.ts';
import { getLeaderboard } from '../social/leaderboardService.ts';
import { weeklyXpByUser } from '../social/weeklyXp.ts';

/** Shown in the list; older notifications stay stored but are not returned. */
export const NOTIFICATION_LIST_SIZE = 50;

const TO_DB: Record<NotificationType, DbNotificationType> = {
  friend_request: 'FRIEND_REQUEST',
  friend_accepted: 'FRIEND_ACCEPTED',
  achievement: 'ACHIEVEMENT',
  streak_at_risk: 'STREAK_AT_RISK',
  weekly_result: 'WEEKLY_RESULT',
};
const FROM_DB = Object.fromEntries(Object.entries(TO_DB).map(([api, db]) => [db, api])) as Record<
  DbNotificationType,
  NotificationType
>;

export const toDbNotificationTypes = (types: readonly NotificationType[]) => types.map((type) => TO_DB[type]);
export const fromDbNotificationTypes = (types: readonly DbNotificationType[]) => types.map((type) => FROM_DB[type]);

const rankSchema = z.object({ rank: z.number().int(), total: z.number().int() }).nullable();
const dataSchemas = {
  achievement: z.object({ key: z.string() }),
  streak_at_risk: z.object({ streak: z.number().int() }),
  weekly_result: z.object({ weekStart: z.string(), xp: z.number().int(), friends: rankSchema, team: rankSchema }),
};

interface NotifyInput {
  userId: string;
  type: NotificationType;
  /** One row per key: a repeated event refreshes it (unread again, new time) instead of adding one. */
  dedupeKey: string;
  actorId?: string;
  data?: Prisma.InputJsonValue;
  now?: Date;
}

/** Creates or refreshes a notification unless the user muted its type. */
export async function notify(db: Db, input: NotifyInput): Promise<void> {
  const user = await db.user.findUnique({ where: { id: input.userId }, select: { mutedNotifications: true } });
  if (!user || user.mutedNotifications.includes(TO_DB[input.type])) return;
  const now = input.now ?? new Date();
  const fields = { actorId: input.actorId ?? null, data: input.data ?? {}, createdAt: now, readAt: null };
  await db.notification.upsert({
    where: { userId_dedupeKey: { userId: input.userId, dedupeKey: input.dedupeKey } },
    create: { userId: input.userId, type: TO_DB[input.type], dedupeKey: input.dedupeKey, ...fields },
    update: fields,
  });
}

/** Removes friend-request notifications between two users (request cancelled, declined or ended). */
export async function clearFriendRequestNotifications(db: Db, a: string, b: string): Promise<void> {
  await db.notification.deleteMany({
    where: {
      type: 'FRIEND_REQUEST',
      OR: [
        { userId: a, actorId: b },
        { userId: b, actorId: a },
      ],
    },
  });
}

/** The user's rank on the previous week's board, or null when they were not on it. */
async function previousWeekRank(
  db: Db,
  userId: string,
  scope: 'friends' | 'team',
  now: Date,
): Promise<WeeklyRankDto | null> {
  const board = await getLeaderboard(db, userId, scope, 'previous', now);
  const mine = board.me ?? board.entries.find((entry) => entry.isMe);
  // A board of one is not a result worth announcing.
  if (board.unavailable || !mine || board.total < 2) return null;
  return { rank: mine.rank, total: board.total };
}

/**
 * Notifications derived from state rather than events, created when the user opens the app:
 * the streak reminder (today's streak is not yet extended) and last week's leaderboard result.
 */
export async function refreshComputedNotifications(db: Db, userId: string, now = new Date()): Promise<void> {
  const user = await db.user.findUniqueOrThrow({ where: { id: userId }, select: { timezone: true } });
  const today = localDayKey(now, user.timezone);

  const streakKey = `streak:${today}`;
  const streak = await getStreak(db, userId, today);
  if (streak.current > 0 && !streak.activeToday) {
    const existing = await db.notification.findUnique({
      where: { userId_dedupeKey: { userId, dedupeKey: streakKey } },
    });
    if (!existing)
      await notify(db, { userId, type: 'streak_at_risk', dedupeKey: streakKey, data: { streak: streak.current }, now });
  } else if (streak.activeToday) {
    // The reminder is obsolete once today's lesson is done.
    await db.notification.deleteMany({ where: { userId, dedupeKey: streakKey } });
  }

  const previous = leaderboardWeek(now, -1);
  const weeklyKey = `weekly:${previous.start.toISOString().slice(0, 10)}`;
  const announced = await db.notification.findUnique({ where: { userId_dedupeKey: { userId, dedupeKey: weeklyKey } } });
  if (announced) return;
  const xp = (await weeklyXpByUser(db, [userId], previous.start)).get(userId) ?? 0;
  if (xp === 0) return;
  const [friends, team] = await Promise.all([
    previousWeekRank(db, userId, 'friends', now),
    previousWeekRank(db, userId, 'team', now),
  ]);
  await notify(db, {
    userId,
    type: 'weekly_result',
    dedupeKey: weeklyKey,
    // Plain objects: Prisma's JSON input type does not accept interface types.
    data: {
      weekStart: previous.start.toISOString(),
      xp,
      friends: friends && { rank: friends.rank, total: friends.total },
      team: team && { rank: team.rank, total: team.total },
    },
    now,
  });
}

type NotificationRow = Prisma.NotificationGetPayload<{
  include: { actor: { select: { id: true; username: true; avatarUrl: true; team: { select: { frcNumber: true } } } } };
}>;

const achievementsByKey = new Map(ACHIEVEMENTS.map((achievement) => [achievement.key, achievement]));

/** Builds the DTO; rows whose data no longer makes sense (removed achievement, bad JSON) are skipped. */
function toNotificationDto(row: NotificationRow): NotificationDto | null {
  const base = { id: row.id, createdAt: row.createdAt.toISOString(), read: row.readAt !== null };
  const type = FROM_DB[row.type];
  switch (type) {
    case 'friend_request':
    case 'friend_accepted':
      return row.actor ? { ...base, type, actor: toUserSummary(row.actor) } : null;
    case 'achievement': {
      const parsed = dataSchemas.achievement.safeParse(row.data);
      const definition = parsed.success ? achievementsByKey.get(parsed.data.key) : undefined;
      if (!definition) return null;
      const { key, category, title, description } = definition;
      return { ...base, type, achievement: { key, category, title, description } };
    }
    case 'streak_at_risk': {
      const parsed = dataSchemas.streak_at_risk.safeParse(row.data);
      return parsed.success ? { ...base, type, ...parsed.data } : null;
    }
    case 'weekly_result': {
      const parsed = dataSchemas.weekly_result.safeParse(row.data);
      return parsed.success ? { ...base, type, ...parsed.data } : null;
    }
  }
}

export async function unreadNotificationCount(db: Db, userId: string): Promise<number> {
  await refreshComputedNotifications(db, userId);
  return db.notification.count({ where: { userId, readAt: null } });
}

export async function listNotifications(db: Db, userId: string): Promise<NotificationListDto> {
  await refreshComputedNotifications(db, userId);
  const [rows, unread] = await Promise.all([
    db.notification.findMany({
      where: { userId },
      include: {
        actor: { select: { id: true, username: true, avatarUrl: true, team: { select: { frcNumber: true } } } },
      },
      orderBy: { createdAt: 'desc' },
      take: NOTIFICATION_LIST_SIZE,
    }),
    db.notification.count({ where: { userId, readAt: null } }),
  ]);
  return { notifications: rows.flatMap((row) => toNotificationDto(row) ?? []), unread };
}

export async function markAllNotificationsRead(db: Db, userId: string): Promise<void> {
  await db.notification.updateMany({ where: { userId, readAt: null }, data: { readAt: new Date() } });
}
