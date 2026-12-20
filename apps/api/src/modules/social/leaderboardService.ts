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
  /** 1-based place; unique even on equal XP. */
  position: number;
  total: number;
}

type BoardScope =
  | { filter: Prisma.Sql; region: LeaderboardDto['region'] }
  | { unavailable: NonNullable<LeaderboardDto['unavailable']> };

/** The top-level ancestor of a region (regions form a tree without cycles, see teamAdminService). */
async function rootRegion(db: Db, regionId: string) {
  let region = await db.region.findUniqueOrThrow({ where: { id: regionId } });
  while (region.parentId) region = await db.region.findUniqueOrThrow({ where: { id: region.parentId } });
  return region;
}

/**
 * Who takes part in a board. The signed-in user always sees themself. Friends boards list every
 * friend (friends chose each other); team, regional and global boards list only users who earned
 * XP this week and did not opt out of leaderboards. Suspended users are never listed. Regional
 * boards cover the user's team's region (or its top-level region) with all sub-regions.
 */
async function boardScope(db: Db, userId: string, scope: LeaderboardScope): Promise<BoardScope> {
  const listed = Prisma.sql`(u.id = ${userId}::uuid OR (u."showOnLeaderboards" AND u."suspendedAt" IS NULL AND COALESCE(totals.xp, 0) > 0))`;
  if (scope === 'friends') {
    const ids = [userId, ...(await friendIds(db, userId))];
    const filter = Prisma.sql`u.id IN (${Prisma.join(ids.map((id) => Prisma.sql`${id}::uuid`))}) AND u."suspendedAt" IS NULL`;
    return { filter, region: null };
  }
  if (scope === 'global') return { filter: listed, region: null };

  const me = await db.user.findUniqueOrThrow({
    where: { id: userId },
    select: { teamId: true, team: { select: { regionId: true } } },
  });
  if (!me.teamId) return { unavailable: 'no-team' };
  if (scope === 'team') return { filter: Prisma.sql`u."teamId" = ${me.teamId}::uuid AND ${listed}`, region: null };

  const regionId = me.team?.regionId;
  if (!regionId) return { unavailable: 'no-region' };
  const region =
    scope === 'country'
      ? await rootRegion(db, regionId)
      : await db.region.findUniqueOrThrow({ where: { id: regionId } });
  const filter = Prisma.sql`u."teamId" IN (
    SELECT tm.id FROM teams tm WHERE tm."regionId" IN (
      WITH RECURSIVE subtree AS (
        SELECT r.id FROM regions r WHERE r.id = ${region.id}::uuid
        UNION ALL
        SELECT r.id FROM regions r JOIN subtree ON r."parentId" = subtree.id
      )
      SELECT id FROM subtree
    )
  ) AND ${listed}`;
  return { filter, region: { code: region.code, name: region.name } };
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
  const board = await boardScope(db, userId, scope);
  if ('unavailable' in board)
    return { ...base, entries: [], me: null, total: 0, unavailable: board.unavailable, region: null };
  const { filter } = board;

  const rows = await db.$queryRaw<RankedRow[]>`
    WITH totals AS (
      -- reachedAt: when the user's weekly total reached its current value (their last XP this week).
      SELECT x."userId", SUM(x.amount)::int AS xp, MAX(x."createdAt") AS "reachedAt"
      FROM xp_transactions x
      WHERE x."createdAt" >= ${start} AND x."createdAt" < ${end}
      GROUP BY x."userId"
    ),
    board AS (
      SELECT u.id, u.username, u."avatarUrl", t."frcNumber" AS "teamNumber", COALESCE(totals.xp, 0)::int AS xp,
        totals."reachedAt"
      FROM users u
      LEFT JOIN totals ON totals."userId" = u.id
      LEFT JOIN teams t ON t.id = u."teamId"
      WHERE ${filter}
    ),
    ranked AS (
      SELECT board.*,
        -- Every row gets its own place: on equal XP, whoever reached it first ranks higher.
        ROW_NUMBER() OVER (ORDER BY xp DESC, "reachedAt" ASC NULLS LAST, username ASC)::int AS position,
        COUNT(*) OVER ()::int AS total
      FROM board
    )
    SELECT * FROM ranked
    WHERE position <= ${LEADERBOARD_SIZE} OR id = ${userId}::uuid
    ORDER BY position`;

  const toEntry = (row: RankedRow): LeaderboardEntryDto => ({
    rank: row.position,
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
    unavailable: null,
    region: board.region,
  };
}
