import type { CSSProperties } from 'react';
import { useCallback, useState } from 'react';
import type { PathDetailDto } from '@frc/shared';
import { ProgressBar } from '../../components/ui/ProgressBar.tsx';
import { useLocalized } from '../../i18n/useLocalized.ts';
import { useTranslation } from '../../i18n/useTranslation.ts';
import { trackAccent } from '../tracks/trackAccent.ts';
import { StageTrail } from './StageTrail.tsx';
import styles from './PathMap.module.css';

export function PathMap({ path }: { path: PathDetailDto }) {
  const { t } = useTranslation();
  const localized = useLocalized();
  const [openLessonSlug, setOpenLessonSlug] = useState<string | null>(null);
  const closePopover = useCallback(() => setOpenLessonSlug(null), []);

  const lessons = path.stages.flatMap((stage) => stage.lessons);
  const currentLessonSlug = lessons.find((lesson) => lesson.status === 'available')?.slug ?? null;
  const pendingPrerequisites = path.prerequisites.filter((prerequisite) => !prerequisite.completed);
  const lockedMessage =
    path.status === 'locked' && pendingPrerequisites.length > 0
      ? t('learn.lockedPath', { paths: pendingPrerequisites.map((prerequisite) => localized(prerequisite.title)).join(', ') })
      : t('learn.lockedLesson');
  const progressLabel = t('learn.lessonsProgress', { done: path.completedLessons, total: path.totalLessons });

  // Index of each stage's first lesson within the path, so the zigzag continues across stages.
  const firstIndexes = path.stages.map((_, index) =>
    path.stages.slice(0, index).reduce((count, stage) => count + stage.lessons.length, 0),
  );

  return (
    <div className={styles.map} style={{ '--track-color': trackAccent(path.trackSlug) } as CSSProperties}>
      <header className={styles.header}>
        <h2 className={styles.title}>{localized(path.title)}</h2>
        <p className={styles.description}>{localized(path.description)}</p>
        <div className={styles.progress}>
          <ProgressBar value={path.completedLessons} max={path.totalLessons} label={progressLabel} color="var(--track-color)" />
          <span>{progressLabel}</span>
        </div>
        {path.status === 'locked' && <p className={styles.locked}>{lockedMessage}</p>}
      </header>

      {path.stages.map((stage, index) => {
        return (
          <StageTrail
            key={stage.slug}
            stage={stage}
            stageNumber={index + 1}
            firstIndex={firstIndexes[index] ?? 0}
            currentLessonSlug={currentLessonSlug}
            openLessonSlug={openLessonSlug}
            lockedMessage={lockedMessage}
            onToggleLesson={(slug) => setOpenLessonSlug((current) => (current === slug ? null : slug))}
            onClosePopover={closePopover}
          />
        );
      })}
    </div>
  );
}
