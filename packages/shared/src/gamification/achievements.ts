import type { LocalizedText } from '../i18n/locales.ts';

/** Facts about a user's progress that achievements are judged on. Computed by the server. */
export interface AchievementMetrics {
  lessonsCompleted: number;
  perfectLessons: number;
  pathsCompleted: number;
  /** Track slugs in which the user completed at least one lesson. */
  tracksStarted: readonly string[];
  longestStreak: number;
  /** Days on which the daily XP goal (as set that day) was reached. */
  goalDays: number;
  totalXp: number;
  conceptsLearned: number;
}

export const ACHIEVEMENT_CATEGORIES = ['lessons', 'streak', 'xp', 'concepts'] as const;
export type AchievementCategory = (typeof ACHIEVEMENT_CATEGORIES)[number];

export interface AchievementDefinition {
  /** Stable identity stored with unlocked achievements; never rename. */
  key: string;
  category: AchievementCategory;
  title: LocalizedText;
  description: LocalizedText;
  target: number;
  progress: (metrics: AchievementMetrics) => number;
}

const count = (
  key: string,
  category: AchievementCategory,
  target: number,
  progress: AchievementDefinition['progress'],
  title: LocalizedText,
  description: LocalizedText,
): AchievementDefinition => ({ key, category, target, progress, title, description });

const trackStart = (track: string, tr: string, en: string) =>
  count(
    `track-${track}`,
    'lessons',
    1,
    (m) => (m.tracksStarted.includes(track) ? 1 : 0),
    { tr: `${tr} yolcusu`, en: `${en} explorer` },
    { tr: `${tr} alanında ilk dersini tamamla.`, en: `Complete your first lesson in ${en}.` },
  );

/**
 * Achievement configuration. Add entries here to extend the set; unlocks are stored by `key`.
 * Achievements are badges only: they grant no XP (XP comes from lessons, see xpRules).
 */
export const ACHIEVEMENTS: readonly AchievementDefinition[] = [
  count('first-lesson', 'lessons', 1, (m) => m.lessonsCompleted, { tr: 'İlk adım', en: 'First step' }, { tr: 'İlk dersini tamamla.', en: 'Complete your first lesson.' }),
  count('lessons-10', 'lessons', 10, (m) => m.lessonsCompleted, { tr: 'Isınma turu', en: 'Warmed up' }, { tr: '10 farklı ders tamamla.', en: 'Complete 10 different lessons.' }),
  count('lessons-25', 'lessons', 25, (m) => m.lessonsCompleted, { tr: 'Atölye müdavimi', en: 'Shop regular' }, { tr: '25 farklı ders tamamla.', en: 'Complete 25 different lessons.' }),
  count('first-path', 'lessons', 1, (m) => m.pathsCompleted, { tr: 'Yol bitti', en: 'Path complete' }, { tr: 'Bir öğrenme yolunun tüm derslerini tamamla.', en: 'Complete every lesson of a learning path.' }),
  trackStart('software', 'Yazılım', 'Software'),
  trackStart('mechanical', 'Mekanik', 'Mechanical'),
  trackStart('electronics', 'Elektronik', 'Electronics'),
  trackStart('pr', 'PR', 'PR'),
  count('streak-3', 'streak', 3, (m) => m.longestStreak, { tr: 'Üç gün üst üste', en: 'Three in a row' }, { tr: '3 günlük seriye ulaş.', en: 'Reach a 3-day streak.' }),
  count('streak-7', 'streak', 7, (m) => m.longestStreak, { tr: 'Bir hafta', en: 'One week' }, { tr: '7 günlük seriye ulaş.', en: 'Reach a 7-day streak.' }),
  count('streak-30', 'streak', 30, (m) => m.longestStreak, { tr: 'Sezon kondisyonu', en: 'Season fit' }, { tr: '30 günlük seriye ulaş.', en: 'Reach a 30-day streak.' }),
  count('first-goal', 'streak', 1, (m) => m.goalDays, { tr: 'Hedef tamam', en: 'Goal met' }, { tr: 'Günlük XP hedefine ilk kez ulaş.', en: 'Reach your daily XP goal for the first time.' }),
  count('goal-7', 'streak', 7, (m) => m.goalDays, { tr: 'İstikrarlı', en: 'Consistent' }, { tr: '7 farklı günde günlük hedefine ulaş.', en: 'Reach your daily goal on 7 different days.' }),
  count('xp-100', 'xp', 100, (m) => m.totalXp, { tr: '100 XP', en: '100 XP' }, { tr: 'Toplam 100 XP topla.', en: 'Earn 100 XP in total.' }),
  count('xp-500', 'xp', 500, (m) => m.totalXp, { tr: '500 XP', en: '500 XP' }, { tr: 'Toplam 500 XP topla.', en: 'Earn 500 XP in total.' }),
  count('xp-1000', 'xp', 1000, (m) => m.totalXp, { tr: '1000 XP', en: '1000 XP' }, { tr: 'Toplam 1000 XP topla.', en: 'Earn 1000 XP in total.' }),
  count('first-perfect', 'xp', 1, (m) => m.perfectLessons, { tr: 'Hatasız', en: 'Flawless' }, { tr: 'Bir dersi tüm alıştırmaları ilk denemede doğru yaparak bitir.', en: 'Finish a lesson with every exercise right on the first try.' }),
  count('perfect-10', 'xp', 10, (m) => m.perfectLessons, { tr: 'Keskin nişancı', en: 'Sharpshooter' }, { tr: '10 farklı dersi hatasız bitir.', en: 'Finish 10 different lessons without a mistake.' }),
  count('first-concept', 'concepts', 1, (m) => m.conceptsLearned, { tr: 'İlk kavram', en: 'First concept' }, { tr: 'Bir kavramı öğrendim olarak işaretle.', en: 'Mark a concept as learned.' }),
  count('concepts-10', 'concepts', 10, (m) => m.conceptsLearned, { tr: 'Sözlük', en: 'Glossary' }, { tr: '10 kavramı öğrendim olarak işaretle.', en: 'Mark 10 concepts as learned.' }),
  count('concepts-25', 'concepts', 25, (m) => m.conceptsLearned, { tr: 'Ansiklopedi', en: 'Encyclopedia' }, { tr: '25 kavramı öğrendim olarak işaretle.', en: 'Mark 25 concepts as learned.' }),
];

/** Keys of achievements whose target the metrics meet. */
export function earnedAchievements(metrics: AchievementMetrics): string[] {
  return ACHIEVEMENTS.filter((achievement) => achievement.progress(metrics) >= achievement.target).map((achievement) => achievement.key);
}

/** Progress toward an achievement, capped at its target. */
export function achievementProgress(achievement: AchievementDefinition, metrics: AchievementMetrics): number {
  return Math.min(achievement.progress(metrics), achievement.target);
}
