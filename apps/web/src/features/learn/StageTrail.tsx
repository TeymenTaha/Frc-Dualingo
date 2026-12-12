import type { StageDto } from '@frc/shared';
import { useLocalized } from '../../i18n/useLocalized.ts';
import { useTranslation } from '../../i18n/useTranslation.ts';
import { LessonNode } from './LessonNode.tsx';
import { LessonPopover } from './LessonPopover.tsx';
import { connectorPath, NODE_SIZE, nodePoints, TRAIL_WIDTH, trailHeight } from './trailLayout.ts';
import styles from './StageTrail.module.css';

interface StageTrailProps {
  stage: StageDto;
  stageNumber: number;
  /** Index of this stage's first lesson within the path (continues the zigzag). */
  firstIndex: number;
  currentLessonSlug: string | null;
  openLessonSlug: string | null;
  lockedMessage: string;
  onToggleLesson: (slug: string) => void;
  onClosePopover: () => void;
}

export function StageTrail({
  stage,
  stageNumber,
  firstIndex,
  currentLessonSlug,
  openLessonSlug,
  lockedMessage,
  onToggleLesson,
  onClosePopover,
}: StageTrailProps) {
  const { t } = useTranslation();
  const localized = useLocalized();
  const points = nodePoints(stage.lessons.length, firstIndex);
  const height = trailHeight(stage.lessons.length);
  const openIndex = stage.lessons.findIndex((lesson) => lesson.slug === openLessonSlug);
  const openLesson = stage.lessons[openIndex];
  const openPoint = points[openIndex];

  return (
    <section className={styles.stage} data-status={stage.status} aria-labelledby={`stage-${stage.slug}`}>
      <header className={styles.header}>
        <p className={styles.number}>{t('learn.stageLabel', { number: stageNumber })}</p>
        <h3 id={`stage-${stage.slug}`} className={styles.title}>
          {localized(stage.title)}
        </h3>
        {stage.description && <p className={styles.description}>{localized(stage.description)}</p>}
        <span className={styles.status}>{t(`learn.status.${stage.status}`)}</span>
      </header>

      <div className={styles.trail} style={{ width: TRAIL_WIDTH, height }}>
        <svg
          className={styles.connectors}
          width={TRAIL_WIDTH}
          height={height}
          viewBox={`${-TRAIL_WIDTH / 2} 0 ${TRAIL_WIDTH} ${height}`}
          aria-hidden="true"
        >
          {points.slice(1).map((point, index) => {
            const from = points[index];
            const done =
              stage.lessons[index]?.status === 'completed' && stage.lessons[index + 1]?.status === 'completed';
            return from ? (
              <path key={index} d={connectorPath(from, point)} className={done ? styles.lineDone : styles.line} />
            ) : null;
          })}
        </svg>

        <ol className={styles.nodes}>
          {stage.lessons.map((lesson, index) => {
            const point = points[index];
            if (!point) return null;
            return (
              <li key={lesson.slug}>
                <LessonNode
                  lesson={lesson}
                  point={point}
                  isCurrent={lesson.slug === currentLessonSlug}
                  isOpen={lesson.slug === openLessonSlug}
                  popoverId={`lesson-${lesson.slug}`}
                  order={firstIndex + index}
                  onToggle={() => onToggleLesson(lesson.slug)}
                />
              </li>
            );
          })}
        </ol>

        {openLesson && openPoint && (
          <LessonPopover
            id={`lesson-${openLesson.slug}`}
            lesson={openLesson}
            top={openPoint.y + NODE_SIZE / 2 + 14}
            lockedMessage={lockedMessage}
            onClose={onClosePopover}
          />
        )}
      </div>
    </section>
  );
}
