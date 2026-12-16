import {
  ACHIEVEMENTS,
  achievementProgress,
  addDays,
  currentStreak,
  dailyGoalSchema,
  earnedAchievements,
  localDayKey,
  longestStreak,
  type AchievementDefinition,
  type AchievementDto,
  type AchievementMetrics,
  type DailyGoalDto,
  type DayActivityDto,
  type StreakDto,
} from '@frc/shared';
import type { Prisma } from '../../generated/prisma/client.ts';
import type { Db } from '../../lib/db.ts';
import { loadLearningState } from '../learning/learnService.ts';
import { notify } from '../notifications/notificationService.ts';

/** A day with at least one completed lesson or practice session counts for the streak. */
export const ACTIVE_DAY_WHERE = {
  OR: [{ lessonsCompleted: { gt: 0 } }, { practiceSessions: { gt: 0 } }],
} satisfies Prisma.UserDailyActivityWhereInput;

/** Records a completed lesson or practice session on the user's local day and returns today's goal state. */
export async function recordActivity(
  db: Db,
  input: {
    userId: string;
    kind: 'lesson' | 'practice';
    xpGained: number;
    now: Date;
    timeZone: string;
    dailyGoalXp: number;
  },
): Promise<DailyGoalDto & { reachedNow: boolean }> {
  const dayKey = localDayKey(input.now, input.timeZone);
  const counter = input.kind === 'lesson' ? 'lessonsCompleted' : 'practiceSessions';
  const day = await db.userDailyActivity.upsert({
    where: { userId_dayKey: { userId: input.userId, dayKey } },
    create: { userId: input.userId, dayKey, xp: input.xpGained, [counter]: 1 },
    update: { xp: { increment: input.xpGained }, [counter]: { increment: 1 } },
  });
  // The goal counts as reached with the goal that is set at the moment it is crossed.
  const reachedNow = !day.goalReached && day.xp >= input.dailyGoalXp;
  if (reachedNow) {
    await db.userDailyActivity.update({
      where: { userId_dayKey: { userId: input.userId, dayKey } },
      data: { goalReached: true },
    });
  }
  return {
    xp: day.xp,
    goal: dailyGoalSchema.parse(input.dailyGoalXp),
    reached: day.goalReached || reachedNow,
    reachedNow,
  };
}

async function activeDays(db: Db, userId: string): Promise<string[]> {
  const days = await db.userDailyActivity.findMany({
    where: { userId, ...ACTIVE_DAY_WHERE },
    select: { dayKey: true },
  });
  return days.map((day) => day.dayKey);
}

export async function getStreak(db: Db, userId: string, today: string): Promise<StreakDto> {
  const days = await activeDays(db, userId);
  return { ...currentStreak(new Set(days), today), longest: longestStreak(days) };
}

async function loadMetrics(db: Db, userId: string): Promise<AchievementMetrics> {
  const [completions, state, days, goalDays, stats, conceptsLearned] = await Promise.all([
    db.lessonCompletion.findMany({
      where: { userId },
      select: {
        bestScore: true,
        lesson: { select: { stage: { select: { path: { select: { track: { select: { slug: true } } } } } } } },
      },
    }),
    loadLearningState(db, userId),
    activeDays(db, userId),
    db.userDailyActivity.count({ where: { userId, goalReached: true } }),
    db.userStats.findUnique({ where: { userId }, select: { totalXp: true } }),
    db.userConcept.count({ where: { userId } }),
  ]);
  return {
    lessonsCompleted: completions.length,
    perfectLessons: completions.filter((completion) => completion.bestScore === 100).length,
    pathsCompleted: state.completedPathIds.size,
    tracksStarted: [...new Set(completions.map((completion) => completion.lesson.stage.path.track.slug))],
    longestStreak: longestStreak(days),
    goalDays,
    totalXp: stats?.totalXp ?? 0,
    conceptsLearned,
  };
}

function toAchievementDto(
  definition: AchievementDefinition,
  metrics: AchievementMetrics,
  unlockedAt: Date | null,
): AchievementDto {
  return {
    key: definition.key,
    category: definition.category,
    title: definition.title,
    description: definition.description,
    target: definition.target,
    progress: unlockedAt ? definition.target : achievementProgress(definition, metrics),
    unlockedAt: unlockedAt?.toISOString() ?? null,
  };
}

/**
 * Unlocks every achievement whose target the user's current progress meets and returns the new
 * ones. Unlocks are permanent (e.g. unmarking a concept later does not revoke one).
 */
export async function unlockAchievements(db: Db, userId: string, now: Date): Promise<AchievementDto[]> {
  const metrics = await loadMetrics(db, userId);
  const earned = new Set(earnedAchievements(metrics));
  const existing = new Set(
    (await db.userAchievement.findMany({ where: { userId }, select: { key: true } })).map((row) => row.key),
  );
  const fresh = ACHIEVEMENTS.filter((definition) => earned.has(definition.key) && !existing.has(definition.key));
  if (fresh.length === 0) return [];
  await db.userAchievement.createMany({
    data: fresh.map((definition) => ({ userId, key: definition.key, unlockedAt: now })),
    skipDuplicates: true,
  });
  for (const definition of fresh) {
    await notify(db, {
      userId,
      type: 'achievement',
      dedupeKey: `achievement:${definition.key}`,
      data: { key: definition.key },
      now,
    });
  }
  return fresh.map((definition) => toAchievementDto(definition, metrics, now));
}

/**
 * Every configured achievement with the user's progress; unlocked ones keep their unlock date.
 * Earned but not yet stored ones are unlocked first, so achievements added to the configuration
 * later are granted to users who already qualify.
 */
export async function listAchievements(db: Db, userId: string): Promise<AchievementDto[]> {
  await unlockAchievements(db, userId, new Date());
  const [metrics, unlocked] = await Promise.all([
    loadMetrics(db, userId),
    db.userAchievement.findMany({ where: { userId }, select: { key: true, unlockedAt: true } }),
  ]);
  const unlockedAt = new Map(unlocked.map((row) => [row.key, row.unlockedAt]));
  return ACHIEVEMENTS.map((definition) =>
    toAchievementDto(definition, metrics, unlockedAt.get(definition.key) ?? null),
  );
}

/** Achievements another user has unlocked, most recent first; progress is not shown for others. */
export async function listUnlockedAchievements(db: Db, userId: string): Promise<AchievementDto[]> {
  const rows = await db.userAchievement.findMany({ where: { userId }, orderBy: { unlockedAt: 'desc' } });
  const definitions = new Map(ACHIEVEMENTS.map((definition) => [definition.key, definition]));
  return rows.flatMap((row) => {
    const definition = definitions.get(row.key);
    // Rows of achievements removed from the configuration are kept but not shown.
    if (!definition) return [];
    const { key, category, title, description, target } = definition;
    return [{ key, category, title, description, target, progress: target, unlockedAt: row.unlockedAt.toISOString() }];
  });
}

/** The last 7 local days ending today, oldest first, with zero-filled gaps. */
export async function getWeek(db: Db, userId: string, today: string): Promise<DayActivityDto[]> {
  const keys = Array.from({ length: 7 }, (_, index) => addDays(today, index - 6));
  const rows = await db.userDailyActivity.findMany({ where: { userId, dayKey: { in: keys } } });
  const byDay = new Map(rows.map((row) => [row.dayKey, row]));
  return keys.map((dayKey) => ({
    dayKey,
    xp: byDay.get(dayKey)?.xp ?? 0,
    goalReached: byDay.get(dayKey)?.goalReached ?? false,
  }));
}
