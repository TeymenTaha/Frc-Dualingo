import type { LessonNodeDto } from '@frc/shared';
import { CheckIcon, LockIcon, PlayIcon } from '../../components/icons/StatusIcons.tsx';
import { useLocalized } from '../../i18n/useLocalized.ts';
import { useTranslation } from '../../i18n/useTranslation.ts';
import { labelLayout, NODE_SIZE, type NodePoint } from './trailLayout.ts';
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

/** Pointy-top hexagon (a nut) filling the node's square. */
const HEXAGON = 'M32 3 58 17.5v29L32 61 6 46.5v-29Z';

export function LessonNode({ lesson, point, isCurrent, isOpen, popoverId, order, onToggle }: LessonNodeProps) {
  const { t } = useTranslation();
  const localized = useLocalized();
  const title = localized(lesson.title);
  const label = t('learn.lessonNode', { title, status: t(`learn.status.${lesson.status}`) });
  const { side, maxWidth } = labelLayout(point.x);

  return (
    <div
      className={styles.anchor}
      style={{
        left: `calc(50% + ${point.x - NODE_SIZE / 2}px)`,
        top: point.y - NODE_SIZE / 2,
        animationDelay: `${Math.min(order, 12) * 40}ms`,
      }}
    >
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
        <svg className={styles.hexagon} viewBox="0 0 64 64" aria-hidden="true">
          <path d={HEXAGON} />
        </svg>
        {lesson.status === 'completed' && <CheckIcon className={styles.icon} width={26} height={26} />}
        {lesson.status === 'available' && <PlayIcon className={styles.icon} width={24} height={24} />}
        {lesson.status === 'locked' && <LockIcon className={styles.icon} width={22} height={22} />}
      </button>
      {/* The button's aria-label already names the lesson; this is the visible copy. */}
      <span className={styles.label} data-side={side} style={{ maxWidth }} aria-hidden="true">
        {isCurrent && <span className={styles.startLabel}>{t('learn.startHere')}</span>}
        <span className={styles.title} data-status={lesson.status}>
          {title}
        </span>
      </span>
    </div>
  );
}
