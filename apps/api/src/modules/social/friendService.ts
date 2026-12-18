import {
  currentStreak,
  localDayKey,
  type FriendRelation,
  type FriendRequestDto,
  type FriendsDto,
  type UserSearchDto,
  type UserSummaryDto,
} from '@frc/shared';
import { isUniqueViolation, type Db } from '../../lib/db.ts';
import { AppError } from '../../lib/errors.ts';
import { ACTIVE_DAY_WHERE } from '../gamification/gamificationService.ts';
import { clearFriendRequestNotifications, notify } from '../notifications/notificationService.ts';
import { weeklyXpByUser } from './weeklyXp.ts';

/** Pending requests one user may have open at a time; keeps request spam bounded. */
export const MAX_PENDING_REQUESTS = 50;
const SEARCH_LIMIT = 10;

const summarySelect = { id: true, username: true, avatarUrl: true, team: { select: { frcNumber: true } } } as const;

interface SummaryRow {
  id: string;
  username: string;
  avatarUrl: string | null;
  team: { frcNumber: number } | null;
}

export function toUserSummary(user: SummaryRow): UserSummaryDto {
  return { username: user.username, avatarUrl: user.avatarUrl, teamNumber: user.team?.frcNumber ?? null };
}

/** The friendship row key for a pair of users, independent of who asked. */
export function pairKey(a: string, b: string): string {
  return a < b ? `${a}:${b}` : `${b}:${a}`;
}

/** Ids of the user's accepted friends. */
export async function friendIds(db: Db, userId: string): Promise<string[]> {
  const rows = await db.friendship.findMany({
    where: { status: 'ACCEPTED', OR: [{ requesterId: userId }, { addresseeId: userId }] },
    select: { requesterId: true, addresseeId: true },
  });
  return rows.map((row) => (row.requesterId === userId ? row.addresseeId : row.requesterId));
}

/** How each of `otherIds` relates to `userId`. */
export async function relationsTo(
  db: Db,
  userId: string,
  otherIds: readonly string[],
): Promise<Map<string, FriendRelation>> {
  const rows = await db.friendship.findMany({
    where: { pairKey: { in: otherIds.map((id) => pairKey(userId, id)) } },
    select: { requesterId: true, addresseeId: true, status: true },
  });
  const relations = new Map<string, FriendRelation>(otherIds.map((id) => [id, id === userId ? 'self' : 'none']));
  for (const row of rows) {
    const other = row.requesterId === userId ? row.addresseeId : row.requesterId;
    relations.set(other, row.status === 'ACCEPTED' ? 'friends' : row.requesterId === userId ? 'outgoing' : 'incoming');
  }
  return relations;
}

async function findUserId(db: Db, username: string): Promise<string> {
  const user = await db.user.findUnique({ where: { username }, select: { id: true } });
  if (!user) throw new AppError('NOT_FOUND', 'User not found');
  return user.id;
}

/**
 * Sends a friend request. If the other user already asked, this accepts their request instead,
 * so two crossing requests end as one friendship.
 */
export async function sendFriendRequest(
  db: Db,
  userId: string,
  username: string,
): Promise<{ relation: FriendRelation }> {
  const targetId = await findUserId(db, username);
  if (targetId === userId) throw new AppError('CANNOT_FRIEND_SELF', 'Cannot add yourself as a friend');

  const existing = await db.friendship.findUnique({ where: { pairKey: pairKey(userId, targetId) } });
  if (existing?.status === 'ACCEPTED') throw new AppError('ALREADY_FRIENDS', 'Already friends');
  if (existing && existing.requesterId === userId) throw new AppError('FRIEND_REQUEST_EXISTS', 'Request already sent');
  if (existing) {
    await db.friendship.update({ where: { id: existing.id }, data: { status: 'ACCEPTED', acceptedAt: new Date() } });
    await announceAcceptance(db, userId, targetId);
    return { relation: 'friends' };
  }

  const pending = await db.friendship.count({ where: { requesterId: userId, status: 'PENDING' } });
  if (pending >= MAX_PENDING_REQUESTS) throw new AppError('TOO_MANY_REQUESTS', 'Too many pending friend requests');
  try {
    await db.friendship.create({
      data: { pairKey: pairKey(userId, targetId), requesterId: userId, addresseeId: targetId },
    });
  } catch (error) {
    // The other user sent a request at the same moment.
    if (isUniqueViolation(error)) throw new AppError('FRIEND_REQUEST_EXISTS', 'Request already exists');
    throw error;
  }
  await notify(db, {
    userId: targetId,
    type: 'friend_request',
    dedupeKey: `friend-request:${userId}`,
    actorId: userId,
  });
  return { relation: 'outgoing' };
}

/** Accepts a pending request the other user sent to the signed-in user. */
export async function acceptFriendRequest(
  db: Db,
  userId: string,
  username: string,
): Promise<{ relation: FriendRelation }> {
  const requesterId = await findUserId(db, username);
  const { count } = await db.friendship.updateMany({
    where: { requesterId, addresseeId: userId, status: 'PENDING' },
    data: { status: 'ACCEPTED', acceptedAt: new Date() },
  });
  if (count === 0) throw new AppError('NOT_FOUND', 'Friend request not found');
  await announceAcceptance(db, userId, requesterId);
  return { relation: 'friends' };
}

/** Removes a friend, declines an incoming request or cancels an outgoing one. Idempotent. */
export async function removeFriendship(db: Db, userId: string, username: string): Promise<void> {
  const otherId = await findUserId(db, username);
  await db.friendship.deleteMany({ where: { pairKey: pairKey(userId, otherId) } });
  await clearFriendRequestNotifications(db, userId, otherId);
}

/** Tells the original requester that `accepterId` accepted; the handled request notification goes away. */
async function announceAcceptance(db: Db, accepterId: string, requesterId: string): Promise<void> {
  await clearFriendRequestNotifications(db, accepterId, requesterId);
  await notify(db, {
    userId: requesterId,
    type: 'friend_accepted',
    dedupeKey: `friend-accepted:${accepterId}`,
    actorId: accepterId,
  });
}

export async function listFriends(db: Db, userId: string, now = new Date()): Promise<FriendsDto> {
  const rows = await db.friendship.findMany({
    where: { OR: [{ requesterId: userId }, { addresseeId: userId }] },
    include: {
      requester: { select: { ...summarySelect, timezone: true } },
      addressee: { select: { ...summarySelect, timezone: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
  const accepted = rows.filter((row) => row.status === 'ACCEPTED');
  const friends = accepted.map((row) => ({ row, user: row.requesterId === userId ? row.addressee : row.requester }));
  const ids = friends.map(({ user }) => user.id);

  const [weekly, activity] = await Promise.all([
    weeklyXpByUser(db, ids, now),
    db.userDailyActivity.findMany({
      where: { userId: { in: ids }, ...ACTIVE_DAY_WHERE },
      select: { userId: true, dayKey: true },
    }),
  ]);
  const daysByUser = new Map<string, Set<string>>();
  for (const day of activity) {
    const days = daysByUser.get(day.userId) ?? new Set<string>();
    days.add(day.dayKey);
    daysByUser.set(day.userId, days);
  }

  const request = (user: SummaryRow, createdAt: Date): FriendRequestDto => ({
    ...toUserSummary(user),
    createdAt: createdAt.toISOString(),
  });
  return {
    friends: friends
      .map(({ row, user }) => ({
        ...toUserSummary(user),
        weeklyXp: weekly.get(user.id) ?? 0,
        // Each friend's streak is judged by their own local day.
        streak: currentStreak(daysByUser.get(user.id) ?? new Set(), localDayKey(now, user.timezone)).current,
        since: (row.acceptedAt ?? row.createdAt).toISOString(),
      }))
      .sort((a, b) => b.weeklyXp - a.weeklyXp || a.username.localeCompare(b.username)),
    incoming: rows
      .filter((row) => row.status === 'PENDING' && row.addresseeId === userId)
      .map((row) => request(row.requester, row.createdAt)),
    outgoing: rows
      .filter((row) => row.status === 'PENDING' && row.requesterId === userId)
      .map((row) => request(row.addressee, row.createdAt)),
  };
}

/** Username prefix search for adding friends; excludes the signed-in user. */
export async function searchUsers(db: Db, userId: string, query: string): Promise<UserSearchDto> {
  const users = await db.user.findMany({
    // Prisma passes the value into LIKE unescaped; "_" (allowed in usernames) must match literally.
    where: { username: { startsWith: query.replace(/[\\%_]/g, '\\$&') }, id: { not: userId }, suspendedAt: null },
    select: summarySelect,
    orderBy: { username: 'asc' },
    take: SEARCH_LIMIT,
  });
  const relations = await relationsTo(
    db,
    userId,
    users.map((user) => user.id),
  );
  return { users: users.map((user) => ({ ...toUserSummary(user), relation: relations.get(user.id) ?? 'none' })) };
}
