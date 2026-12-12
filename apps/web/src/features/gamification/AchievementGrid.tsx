import { LoadError } from '../../components/ui/LoadError.tsx';
import { Spinner } from '../../components/ui/Spinner.tsx';
import { useTranslation } from '../../i18n/useTranslation.ts';
import { AchievementBadge } from './AchievementBadge.tsx';
import styles from './AchievementGrid.module.css';
import { useAchievements } from './gamificationApi.ts';

/** All achievements, unlocked first (most recent first), then locked ones by progress. */
export function AchievementGrid() {
  const { t } = useTranslation();
  const achievements = useAchievements();
  if (achievements.isPending) return <Spinner label={t('common.loading')} />;
  if (achievements.isError) return <LoadError error={achievements.error} onRetry={() => void achievements.refetch()} />;

  const list = achievements.data.achievements;
  const unlocked = list
    .filter((a) => a.unlockedAt !== null)
    .sort((a, b) => (b.unlockedAt ?? '').localeCompare(a.unlockedAt ?? ''));
  const locked = list
    .filter((a) => a.unlockedAt === null)
    .sort((a, b) => b.progress / b.target - a.progress / a.target);

  return (
    <div className={styles.wrapper}>
      <p className={styles.count}>
        {t('gamification.unlockedCount', {
          unlocked: unlocked.length,
          total: list.length,
        })}
      </p>
      <ul className={styles.grid}>
        {[...unlocked, ...locked].map((achievement) => (
          <li key={achievement.key}>
            <AchievementBadge achievement={achievement} />
          </li>
        ))}
      </ul>
    </div>
  );
}
