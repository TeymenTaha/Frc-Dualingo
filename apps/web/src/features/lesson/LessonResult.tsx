import type { LessonResultDto } from '@frc/shared';
import { Button } from '../../components/ui/Button.tsx';
import { FlameIcon, TargetIcon } from '../../components/icons/GamificationIcons.tsx';
import { CheckIcon } from '../../components/icons/StatusIcons.tsx';
import { AchievementBadge } from '../gamification/AchievementBadge.tsx';
import { useTranslation } from '../../i18n/useTranslation.ts';
import styles from './LessonResult.module.css';

interface LessonResultProps {
  result: LessonResultDto;
  review: boolean;
  onBack: () => void;
  onPracticeAgain: () => void;
}

export function LessonResult({ result, review, onBack, onPracticeAgain }: LessonResultProps) {
  const { t } = useTranslation();
  const gained = result.xpAwarded.reduce((sum, award) => sum + award.amount, 0);

  return (
    <main className={styles.result}>
      <div className={styles.badge} aria-hidden="true">
        <CheckIcon width={44} height={44} />
      </div>
      <h1 className={styles.title}>{review ? t('lesson.resultReviewTitle') : t('lesson.resultTitle')}</h1>

      <dl className={styles.stats}>
        <div className={styles.stat}>
          <dt>{t('lesson.score')}</dt>
          <dd>{t('lesson.scoreValue', { score: result.score })}</dd>
        </div>
        <div className={styles.stat}>
          <dt>{t('lesson.xpEarned')}</dt>
          <dd>+{gained}</dd>
        </div>
      </dl>

      {result.perfect && <p className={styles.note}>{t('lesson.perfect')}</p>}
      {result.xpAwarded.length > 0 ? (
        <ul className={styles.awards}>
          {result.xpAwarded.map((award) => (
            <li key={award.reason}>
              <span>{t(`lesson.xpReason.${award.reason}`)}</span>
              <span>+{award.amount} XP</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className={styles.note}>{t('lesson.noXp')}</p>
      )}
      <p className={styles.total}>{t('lesson.totalXp', { total: result.totalXp })}</p>

      <ul className={styles.progress}>
        <li>
          <FlameIcon width={20} height={20} />
          <span>{t('gamification.resultStreak', { count: result.streak.current })}</span>
        </li>
        <li>
          <TargetIcon width={20} height={20} />
          <span>
            {result.dailyGoal.reachedNow
              ? t('gamification.resultGoalReachedNow', { goal: result.dailyGoal.goal })
              : result.dailyGoal.reached
                ? t('gamification.goalReached')
                : t('gamification.resultGoalProgress', { xp: result.dailyGoal.xp, goal: result.dailyGoal.goal })}
          </span>
        </li>
      </ul>

      {result.newAchievements.length > 0 && (
        <section className={styles.achievements} aria-labelledby="new-achievements">
          <h2 id="new-achievements" className={styles.achievementsTitle}>
            {t('gamification.newAchievements')}
          </h2>
          <ul>
            {result.newAchievements.map((achievement) => (
              <li key={achievement.key}>
                <AchievementBadge achievement={achievement} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className={styles.actions}>
        <Button autoFocus onClick={onBack}>
          {t('lesson.backToPath')}
        </Button>
        <Button variant="secondary" onClick={onPracticeAgain}>
          {t('lesson.retryLesson')}
        </Button>
      </div>
    </main>
  );
}
