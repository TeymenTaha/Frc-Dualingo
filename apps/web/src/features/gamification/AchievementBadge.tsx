import type { AchievementCategory, AchievementDto } from '@frc/shared';
import type { ComponentType, SVGProps } from 'react';
import { BookIcon, BoltIcon, BulbIcon, FlameIcon } from '../../components/icons/GamificationIcons.tsx';
import { LockIcon } from '../../components/icons/StatusIcons.tsx';
import { ProgressBar } from '../../components/ui/ProgressBar.tsx';
import { useLocalized } from '../../i18n/useLocalized.ts';
import { useTranslation } from '../../i18n/useTranslation.ts';
import styles from './AchievementBadge.module.css';

const CATEGORY_ICONS: Record<AchievementCategory, ComponentType<Omit<SVGProps<SVGSVGElement>, 'children'>>> = {
  lessons: BookIcon,
  streak: FlameIcon,
  xp: BoltIcon,
  concepts: BulbIcon,
};

/** One achievement: unlocked ones show their date, locked ones a lock and their progress. */
export function AchievementBadge({ achievement, compact = false }: { achievement: AchievementDto; compact?: boolean }) {
  const { t, locale } = useTranslation();
  const localized = useLocalized();
  const Icon = CATEGORY_ICONS[achievement.category];
  const unlocked = achievement.unlockedAt !== null;
  const title = localized(achievement.title);

  return (
    <div className={`${styles.badge} ${unlocked ? styles.unlocked : styles.locked} ${compact ? styles.compact : ''}`}>
      <span className={styles.icon} aria-hidden="true">
        <Icon width={22} height={22} />
        {!unlocked && (
          <span className={styles.lock}>
            <LockIcon width={12} height={12} />
          </span>
        )}
      </span>
      <span className={styles.text}>
        <span className={styles.title}>{title}</span>
        <span className={styles.description}>{localized(achievement.description)}</span>
        {unlocked && achievement.unlockedAt ? (
          <span className={styles.meta}>
            {t('gamification.unlockedOn', {
              date: new Intl.DateTimeFormat(locale, {
                dateStyle: 'medium',
              }).format(new Date(achievement.unlockedAt)),
            })}
          </span>
        ) : (
          <span className={styles.progress}>
            <ProgressBar
              value={achievement.progress}
              max={achievement.target}
              label={t('gamification.progressLabel', {
                title,
                progress: achievement.progress,
                target: achievement.target,
              })}
            />
            <span className={styles.meta}>
              {t('gamification.locked')} · {achievement.progress}/{achievement.target}
            </span>
          </span>
        )}
      </span>
    </div>
  );
}
