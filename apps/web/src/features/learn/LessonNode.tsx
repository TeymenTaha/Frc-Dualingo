import type { LessonNodeDto } from '@frc/shared';
import { CheckIcon, LockIcon, PlayIcon } from '../../components/icons/StatusIcons.tsx';
import { useLocalized } from '../../i18n/useLocalized.ts';
import { useTranslation } from '../../i18n/useTranslation.ts';
import { NODE_SIZE, type NodePoint } from './trailLayout.ts';
import styles from './LessonNode.module.css';

interface LessonNodeProps {
  lesson: LessonNodeDto;
  point: NodePoint;
  /** The next lesson to take in this path: highlighted with a "Start" label. */
  isCurrent: boolean;
  isOpen: boolean;
  popoverId: string;
  /** Position in the whole path, used to stagger the entrance animation. */
  order: number;
  onToggle: () => void;
}

export function LessonNode({ lesson, point, isCurrent, isOpen, popoverId, order, onToggle }: LessonNodeProps) {
  const { t } = useTranslation();
  const localized = useLocalized();
  const label = t('learn.lessonNode', { title: localized(lesson.title), status: t(`learn.status.${lesson.status}`) });

  return (
    <div
      className={styles.anchor}
      style={{
        left: `calc(50% + ${point.x - NODE_SIZE / 2}px)`,
        top: point.y - NODE_SIZE / 2,
        animationDelay: `${Math.min(order, 12) * 40}ms`,
      }}
    >
      {isCurrent && (
        <span className={styles.startLabel} aria-hidden="true">
          {t('learn.startHere')}
        </span>
      )}
      <button
        type="button"
        className={styles.node}
        data-status={lesson.status}
        data-current={isCurrent || undefined}
        data-lesson-node
        aria-label={label}
        aria-expanded={isOpen}
        aria-controls={isOpen ? popoverId : undefined}
        onClick={onToggle}
      >
        {lesson.status === 'completed' && <CheckIcon width={28} height={28} />}
        {lesson.status === 'available' && <PlayIcon width={26} height={26} />}
        {lesson.status === 'locked' && <LockIcon width={24} height={24} />}
      </button>
    </div>
  );
}
