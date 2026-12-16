import type { LessonResultDto } from '@frc/shared';
import type { ReactNode } from 'react';
import { FlameIcon, TargetIcon } from '../../components/icons/GamificationIcons.tsx';
import { CheckIcon } from '../../components/icons/StatusIcons.tsx';
import { useTranslation } from '../../i18n/useTranslation.ts';
import { AchievementBadge } from '../gamification/AchievementBadge.tsx';
import styles from './ResultSummary.module.css';

/** What a completed lesson or practice session earned; the server decides all of it. */
export type CompletionRewards = Pick<
  LessonResultDto,
  'xpAwarded' | 'totalXp' | 'streak' | 'dailyGoal' | 'newAchievements'
>;

interface ResultSummaryProps {
  title: string;
  stats: readonly { label: string; value: string }[];
  note?: string | null;
  rewards: CompletionRewards;
  /** Explains an empty award list. */
  noXp: string;
  actions: ReactNode;
}

/** End screen of a lesson or practice run. */
export function ResultSummary({ title, stats, note, rewards, noXp, actions }: ResultSummaryProps) {
  const { t } = useTranslation();
  const { dailyGoal } = rewards;

  return (
    <main className={styles.result}>
      <div className={styles.badge} aria-hidden="true">
        <CheckIcon width={44} height={44} />
      </div>
      <h1 className={styles.title}>{title}</h1>

      <dl className={styles.stats}>
        {stats.map((stat) => (
          <div key={stat.label} className={styles.stat}>
            <dt>{stat.label}</dt>
            <dd>{stat.value}</dd>
          </div>
        ))}
      </dl>

      {note && <p className={styles.note}>{note}</p>}
      {rewards.xpAwarded.length > 0 ? (
        <ul className={styles.awards}>
          {rewards.xpAwarded.map((award) => (
            <li key={award.reason}>
              <span>{t(`lesson.xpReason.${award.reason}`)}</span>
              <span>+{award.amount} XP</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className={styles.note}>{noXp}</p>
      )}
      <p className={styles.total}>{t('lesson.totalXp', { total: rewards.totalXp })}</p>

      <ul className={styles.progress}>
        <li>
          <FlameIcon width={20} height={20} />
          <span>{t('gamification.resultStreak', { count: rewards.streak.current })}</span>
        </li>
        <li>
          <TargetIcon width={20} height={20} />
          <span>
            {dailyGoal.reachedNow
              ? t('gamification.resultGoalReachedNow', { goal: dailyGoal.goal })
              : dailyGoal.reached
                ? t('gamification.goalReached')
                : t('gamification.resultGoalProgress', { xp: dailyGoal.xp, goal: dailyGoal.goal })}
          </span>
        </li>
      </ul>

      {rewards.newAchievements.length > 0 && (
        <section className={styles.achievements} aria-labelledby="new-achievements">
          <h2 id="new-achievements" className={styles.achievementsTitle}>
            {t('gamification.newAchievements')}
          </h2>
          <ul>
            {rewards.newAchievements.map((achievement) => (
              <li key={achievement.key}>
                <AchievementBadge achievement={achievement} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className={styles.actions}>{actions}</div>
    </main>
  );
}

/** XP gained in this run. */
export function gainedXp(rewards: CompletionRewards): number {
  return rewards.xpAwarded.reduce((sum, award) => sum + award.amount, 0);
}
