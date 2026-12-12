import {
  leaderboardWeek,
  type LeaderboardDto,
  type LeaderboardEntryDto,
  type LeaderboardScope,
  type LeaderboardWeekName,
} from '@frc/shared';
import { Prisma } from '../../generated/prisma/client.ts';
import type { Db } from '../../lib/db.ts';
import { friendIds } from './friendService.ts';

/** Rows shown from the top of a board; the user's own row is added when it falls below. */
export const LEADERBOARD_SIZE = 50;

interface RankedRow {
  id: string;
  username: string;
  avatarUrl: string | null;
  teamNumber: number | null;
  xp: number;
  rank: number;
  position: number;
  total: number;
}

/**
 * Who takes part in a board. The signed-in user always sees themself. Friends boards list every
 * friend (friends chose each other); team and global boards list only users who earned XP this
 * week and did not opt out of leaderboards. Suspended users are never listed.
 */
async function scopeFilter(db: Db, userId: string, scope: LeaderboardScope): Promise<Prisma.Sql | null> {
  const listed = Prisma.sql`(u.id = ${userId}::uuid OR (u."showOnLeaderboards" AND u."suspendedAt" IS NULL AND COALESCE(totals.xp, 0) > 0))`;
  switch (scope) {
    case 'friends': {
      const ids = [userId, ...(await friendIds(db, userId))];
      return Prisma.sql`u.id IN (${Prisma.join(ids.map((id) => Prisma.sql`${id}::uuid`))}) AND u."suspendedAt" IS NULL`;
    }
    case 'team': {
      const me = await db.user.findUniqueOrThrow({ where: { id: userId }, select: { teamId: true } });
      if (!me.teamId) return null;
      return Prisma.sql`u."teamId" = ${me.teamId}::uuid AND ${listed}`;
    }
    case 'global':
      return listed;
  }
}

export async function getLeaderboard(
  db: Db,
  userId: string,
  scope: LeaderboardScope,
  week: LeaderboardWeekName,
  now = new Date(),
): Promise<LeaderboardDto> {
  const { start, end } = leaderboardWeek(now, week === 'previous' ? -1 : 0);
  const base = { scope, week, startsAt: start.toISOString(), endsAt: end.toISOString() };
  const filter = await scopeFilter(db, userId, scope);
  if (!filter) return { ...base, entries: [], me: null, total: 0, available: false };

  const rows = await db.$queryRaw<RankedRow[]>`
    WITH totals AS (
      SELECT x."userId", SUM(x.amount)::int AS xp
      FROM xp_transactions x
      WHERE x."createdAt" >= ${start} AND x."createdAt" < ${end}
      GROUP BY x."userId"
    ),
    board AS (
      SELECT u.id, u.username, u."avatarUrl", t."frcNumber" AS "teamNumber", COALESCE(totals.xp, 0)::int AS xp
      FROM users u
      LEFT JOIN totals ON totals."userId" = u.id
      LEFT JOIN teams t ON t.id = u."teamId"
      WHERE ${filter}
    ),
    ranked AS (
      SELECT board.*,
        RANK() OVER (ORDER BY xp DESC)::int AS rank,
        ROW_NUMBER() OVER (ORDER BY xp DESC, username ASC)::int AS position,
        COUNT(*) OVER ()::int AS total
      FROM board
    )
    SELECT * FROM ranked
    WHERE position <= ${LEADERBOARD_SIZE} OR id = ${userId}::uuid
    ORDER BY position`;

  const toEntry = (row: RankedRow): LeaderboardEntryDto => ({
    rank: row.rank,
    username: row.username,
    avatarUrl: row.avatarUrl,
    teamNumber: row.teamNumber,
    xp: row.xp,
    isMe: row.id === userId,
  });
  const top = rows.filter((row) => row.position <= LEADERBOARD_SIZE);
  const mine = rows.find((row) => row.id === userId && row.position > LEADERBOARD_SIZE);
  return {
    ...base,
    entries: top.map(toEntry),
    me: mine ? toEntry(mine) : null,
    total: rows[0]?.total ?? 0,
    available: true,
  };
}
