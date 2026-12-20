import { dailyGoalSchema, localDayKey, type DashboardDto } from '@frc/shared';
import type { Db } from '../../lib/db.ts';
import { getLearningOverview } from '../learning/learnService.ts';
import { getStreak, getWeek, listAchievements } from './gamificationService.ts';

/** Everything the dashboard shows, computed for the user's local day. */
export async function getDashboard(db: Db, userId: string, now = new Date()): Promise<DashboardDto> {
  const user = await db.user.findUniqueOrThrow({
    where: { id: userId },
    select: { timezone: true, dailyGoalXp: true, activeTrack: { select: { slug: true } }, stats: { select: { totalXp: true } } },
  });
  const today = localDayKey(now, user.timezone);
  const [streak, week, achievements, learning] = await Promise.all([
    getStreak(db, userId, today),
    getWeek(db, userId, today),
    listAchievements(db, userId),
    getLearningOverview(db, userId, user.activeTrack?.slug ?? null),
  ]);
  const todayActivity = week.at(-1);
  const goal = dailyGoalSchema.parse(user.dailyGoalXp);
  const xp = todayActivity?.xp ?? 0;

  const unlocked = achievements.filter((achievement) => achievement.unlockedAt !== null);
  const recent = [...unlocked].sort((a, b) => (b.unlockedAt ?? '').localeCompare(a.unlockedAt ?? '')).slice(0, 3);
  const locked = achievements.filter((achievement) => achievement.unlockedAt === null);
  const closest = [...locked].sort((a, b) => b.progress / b.target - a.progress / a.target)[0] ?? null;

  return {
    // The goal may have been lowered after today's activity; show it as reached then too.
    today: { xp, goal, reached: (todayActivity?.goalReached ?? false) || xp >= goal },
    streak,
    totalXp: user.stats?.totalXp ?? 0,
    week,
    next: learning.next,
    tracks: learning.tracks,
    achievements: { recent, next: closest, unlocked: unlocked.length, total: achievements.length },
  };
}
