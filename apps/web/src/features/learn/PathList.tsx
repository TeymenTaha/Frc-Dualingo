import type { PathSummaryDto } from '@frc/shared';
import type { CSSProperties } from 'react';
import { CheckIcon, LockIcon } from '../../components/icons/StatusIcons.tsx';
import { ProgressBar } from '../../components/ui/ProgressBar.tsx';
import { useLocalized } from '../../i18n/useLocalized.ts';
import { useTranslation } from '../../i18n/useTranslation.ts';
import { trackAccent } from '../tracks/trackAccent.ts';
import styles from './PathList.module.css';

interface PathListProps {
  paths: readonly PathSummaryDto[];
  selectedSlug: string | null;
  onSelect: (pathSlug: string) => void;
}

export function PathList({ paths, selectedSlug, onSelect }: PathListProps) {
  const { t } = useTranslation();
  const localized = useLocalized();

  return (
    <nav aria-label={t('learn.pathsLabel')}>
      <ol className={styles.list}>
        {paths.map((path) => {
          const pending = path.prerequisites.filter((prerequisite) => !prerequisite.completed);
          const progressLabel = t('learn.lessonsProgress', { done: path.completedLessons, total: path.totalLessons });
          return (
            <li key={path.slug}>
              <button
                type="button"
                className={styles.card}
                aria-current={path.slug === selectedSlug ? 'true' : undefined}
                data-status={path.status}
                onClick={() => onSelect(path.slug)}
                style={{ '--track-color': trackAccent(path.trackSlug) } as CSSProperties}
              >
                <span className={styles.header}>
                  <span className={styles.title}>{localized(path.title)}</span>
                  <span className={styles.badge} title={t(`learn.status.${path.status}`)}>
                    {path.status === 'completed' && <CheckIcon width={16} height={16} />}
                    {path.status === 'locked' && <LockIcon width={16} height={16} />}
                    <span className="visually-hidden">{t(`learn.status.${path.status}`)}</span>
                  </span>
                </span>
                <span className={styles.meta}>{progressLabel}</span>
                <ProgressBar
                  value={path.completedLessons}
                  max={path.totalLessons}
                  label={progressLabel}
                  color={trackAccent(path.trackSlug)}
                />
                {path.status === 'locked' && pending.length > 0 && (
                  <span className={styles.requires}>
                    {t('learn.requires', { paths: pending.map((prerequisite) => localized(prerequisite.title)).join(', ') })}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
