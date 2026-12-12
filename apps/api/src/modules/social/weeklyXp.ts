import { leaderboardWeek } from '@frc/shared';
import type { Db } from '../../lib/db.ts';

/** XP each of the given users earned in the current leaderboard week. Users without XP map to 0. */
export async function weeklyXpByUser(
  db: Db,
  userIds: readonly string[],
  now = new Date(),
): Promise<Map<string, number>> {
  const { start, end } = leaderboardWeek(now);
  const sums = userIds.length
    ? await db.xpTransaction.groupBy({
        by: ['userId'],
        where: { userId: { in: [...userIds] }, createdAt: { gte: start, lt: end } },
        _sum: { amount: true },
      })
    : [];
  const totals = new Map(userIds.map((id) => [id, 0]));
  for (const row of sums) totals.set(row.userId, row._sum.amount ?? 0);
  return totals;
}
