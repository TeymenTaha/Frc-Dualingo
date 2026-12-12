import {
  ADMIN_PAGE_SIZE,
  type AdminUserDetailDto,
  type AdminUserListDto,
  type AdminUserSummaryDto,
  type UserRole,
} from '@frc/shared';
import type { Prisma } from '../../generated/prisma/client.ts';
import type { Db, PrismaClient } from '../../lib/db.ts';
import { AppError } from '../../lib/errors.ts';
import { toTrackDto } from '../tracks/trackService.ts';
import { listAuditEntries, recordAdminAction } from './auditLog.ts';

const AUDIT_ON_DETAIL = 20;

const summarySelect = {
  id: true,
  username: true,
  email: true,
  displayName: true,
  role: true,
  suspendedAt: true,
  createdAt: true,
  team: { select: { frcNumber: true, name: true } },
  stats: { select: { totalXp: true } },
} satisfies Prisma.UserSelect;

type SummaryRow = Prisma.UserGetPayload<{ select: typeof summarySelect }>;

const toRole = (role: SummaryRow['role']): UserRole => (role === 'ADMIN' ? 'admin' : 'user');

/** Latest day with XP per user (day keys are `YYYY-MM-DD`, so the string maximum is the latest). */
async function lastActiveDays(db: Db, userIds: string[]): Promise<Map<string, string>> {
  if (userIds.length === 0) return new Map();
  const rows = await db.userDailyActivity.groupBy({
    by: ['userId'],
    where: { userId: { in: userIds }, xp: { gt: 0 } },
    _max: { dayKey: true },
  });
  return new Map(rows.flatMap((row) => (row._max.dayKey ? [[row.userId, row._max.dayKey] as const] : [])));
}

function toSummary(row: SummaryRow, lastActive: Map<string, string>): AdminUserSummaryDto {
  return {
    id: row.id,
    username: row.username,
    email: row.email,
    displayName: row.displayName,
    role: toRole(row.role),
    suspendedAt: row.suspendedAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
    team: row.team,
    totalXp: row.stats?.totalXp ?? 0,
    lastActiveDay: lastActive.get(row.id) ?? null,
  };
}

const escapeLike = (value: string) => value.replace(/[\\%_]/g, '\\$&');

export async function listUsers(db: Db, query: { q: string; page: number }): Promise<AdminUserListDto> {
  const prefix = escapeLike(query.q);
  const where: Prisma.UserWhereInput = query.q
    ? { OR: [{ username: { startsWith: prefix } }, { email: { startsWith: prefix } }] }
    : {};
  const [total, rows] = await Promise.all([
    db.user.count({ where }),
    db.user.findMany({
      where,
      select: summarySelect,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      skip: (query.page - 1) * ADMIN_PAGE_SIZE,
      take: ADMIN_PAGE_SIZE,
    }),
  ]);
  const lastActive = await lastActiveDays(
    db,
    rows.map((row) => row.id),
  );
  return { users: rows.map((row) => toSummary(row, lastActive)), total, page: query.page, pageSize: ADMIN_PAGE_SIZE };
}

async function findTarget(db: Db, userId: string): Promise<SummaryRow> {
  const row = await db.user.findUnique({ where: { id: userId }, select: summarySelect });
  if (!row) throw new AppError('NOT_FOUND', 'User not found');
  return row;
}

export async function getUserDetail(db: Db, userId: string): Promise<AdminUserDetailDto> {
  const row = await findTarget(db, userId);
  const [lastActive, tracks, completedLessons, learnedConcepts, activeSessions, audit] = await Promise.all([
    lastActiveDays(db, [userId]),
    db.userTrack.findMany({ where: { userId }, include: { track: true }, orderBy: { track: { sortOrder: 'asc' } } }),
    db.lessonCompletion.count({ where: { userId } }),
    db.userConcept.count({ where: { userId } }),
    db.session.count({ where: { userId, expiresAt: { gt: new Date() } } }),
    listAuditEntries(db, { targetId: userId, limit: AUDIT_ON_DETAIL }),
  ]);
  return {
    ...toSummary(row, lastActive),
    tracks: tracks.map((userTrack) => toTrackDto(userTrack.track)),
    completedLessons,
    learnedConcepts,
    activeSessions,
    audit,
  };
}

/** Admins cannot change their own role or suspend themselves, so an admin never locks themself out. */
function assertNotSelf(actorId: string, targetId: string): void {
  if (actorId === targetId) throw new AppError('CANNOT_MODIFY_SELF', 'Admins cannot change their own account here');
}

export async function setUserRole(
  prisma: PrismaClient,
  actorId: string | null,
  targetId: string,
  role: UserRole,
): Promise<AdminUserDetailDto> {
  if (actorId) assertNotSelf(actorId, targetId);
  await prisma.$transaction(async (tx) => {
    const target = await findTarget(tx, targetId);
    if (toRole(target.role) === role) return;
    await tx.user.update({ where: { id: targetId }, data: { role: role === 'admin' ? 'ADMIN' : 'USER' } });
    await recordAdminAction(tx, {
      actorId,
      action: 'role_changed',
      targetId,
      targetLabel: target.username,
      data: { from: toRole(target.role), to: role },
    });
  });
  return getUserDetail(prisma, targetId);
}

/** Blocks sign-in, ends every session and hides the user from search and leaderboards. */
export async function suspendUser(
  prisma: PrismaClient,
  actorId: string,
  targetId: string,
): Promise<AdminUserDetailDto> {
  assertNotSelf(actorId, targetId);
  await prisma.$transaction(async (tx) => {
    const target = await findTarget(tx, targetId);
    if (target.role === 'ADMIN') throw new AppError('CANNOT_SUSPEND_ADMIN', 'Remove the admin role first');
    if (target.suspendedAt) return;
    await tx.user.update({ where: { id: targetId }, data: { suspendedAt: new Date() } });
    await tx.session.deleteMany({ where: { userId: targetId } });
    await recordAdminAction(tx, { actorId, action: 'user_suspended', targetId, targetLabel: target.username });
  });
  return getUserDetail(prisma, targetId);
}

export async function unsuspendUser(
  prisma: PrismaClient,
  actorId: string,
  targetId: string,
): Promise<AdminUserDetailDto> {
  await prisma.$transaction(async (tx) => {
    const target = await findTarget(tx, targetId);
    if (!target.suspendedAt) return;
    await tx.user.update({ where: { id: targetId }, data: { suspendedAt: null } });
    await recordAdminAction(tx, { actorId, action: 'user_unsuspended', targetId, targetLabel: target.username });
  });
  return getUserDetail(prisma, targetId);
}

/** Signs the user out on every device; the account itself is unchanged. */
export async function revokeUserSessions(
  prisma: PrismaClient,
  actorId: string,
  targetId: string,
): Promise<AdminUserDetailDto> {
  assertNotSelf(actorId, targetId);
  await prisma.$transaction(async (tx) => {
    const target = await findTarget(tx, targetId);
    const { count } = await tx.session.deleteMany({ where: { userId: targetId } });
    await recordAdminAction(tx, {
      actorId,
      action: 'sessions_revoked',
      targetId,
      targetLabel: target.username,
      data: { sessions: count },
    });
  });
  return getUserDetail(prisma, targetId);
}
