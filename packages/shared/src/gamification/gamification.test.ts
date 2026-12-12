import { describe, expect, it } from 'vitest';
import { ACHIEVEMENTS, achievementProgress, earnedAchievements, type AchievementMetrics } from './achievements.ts';
import { addDays, currentStreak, longestStreak } from './streak.ts';

describe('streak', () => {
  it('does calendar arithmetic across month and year ends', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2028-03-01', -1)).toBe('2028-02-29');
  });

  it('counts consecutive days ending today or yesterday', () => {
    const days = new Set(['2026-12-08', '2026-12-10', '2026-12-11', '2026-12-12']);
    expect(currentStreak(days, '2026-12-12')).toEqual({ current: 3, activeToday: true });
    // Today not done yet: yesterday's streak is still alive.
    expect(currentStreak(days, '2026-12-13')).toEqual({ current: 3, activeToday: false });
    expect(currentStreak(days, '2026-12-14')).toEqual({ current: 0, activeToday: false });
    expect(currentStreak(new Set(), '2026-12-14')).toEqual({ current: 0, activeToday: false });
  });

  it('finds the longest run', () => {
    expect(longestStreak(['2026-12-01', '2026-12-02', '2026-12-05', '2026-12-06', '2026-12-07'])).toBe(3);
    expect(longestStreak([])).toBe(0);
  });
});

describe('achievements', () => {
  const none: AchievementMetrics = {
    lessonsCompleted: 0,
    perfectLessons: 0,
    pathsCompleted: 0,
    tracksStarted: [],
    longestStreak: 0,
    goalDays: 0,
    totalXp: 0,
    conceptsLearned: 0,
  };

  it('has unique keys and positive targets', () => {
    expect(new Set(ACHIEVEMENTS.map((a) => a.key)).size).toBe(ACHIEVEMENTS.length);
    for (const achievement of ACHIEVEMENTS) expect(achievement.target).toBeGreaterThan(0);
  });

  it('earns nothing without progress and the right ones with it', () => {
    expect(earnedAchievements(none)).toEqual([]);
    const earned = earnedAchievements({ ...none, lessonsCompleted: 10, tracksStarted: ['electronics'], longestStreak: 3, totalXp: 120 });
    expect(earned).toEqual(['first-lesson', 'lessons-10', 'track-electronics', 'streak-3', 'xp-100']);
  });

  it('caps progress at the target', () => {
    const xp500 = ACHIEVEMENTS.find((a) => a.key === 'xp-500');
    if (!xp500) throw new Error('missing');
    expect(achievementProgress(xp500, { ...none, totalXp: 120 })).toBe(120);
    expect(achievementProgress(xp500, { ...none, totalXp: 900 })).toBe(500);
  });
});
