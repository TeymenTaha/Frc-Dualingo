import type { LessonNodeDto } from '@frc/shared';
import { useEffect, useRef } from 'react';
import { Link } from 'react-router';
import { useLocalized } from '../../i18n/useLocalized.ts';
import { useTranslation } from '../../i18n/useTranslation.ts';
import styles from './LessonPopover.module.css';

interface LessonPopoverProps {
  id: string;
  lesson: LessonNodeDto;
  top: number;
  /** Message shown for locked lessons (depends on whether the whole path is locked). */
  lockedMessage: string;
  onClose: () => void;
}

export function LessonPopover({ id, lesson, top, lockedMessage, onClose }: LessonPopoverProps) {
  const { t } = useTranslation();
  const localized = useLocalized();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
    }
    function onPointerDown(event: PointerEvent) {
      const target = event.target as Element | null;
      // Clicks on lesson nodes are handled by the nodes themselves (toggle/switch).
      if (ref.current?.contains(target) || target?.closest('[data-lesson-node]')) return;
      onClose();
    }
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [onClose]);

  return (
    <div id={id} ref={ref} className={styles.popover} style={{ top }} data-status={lesson.status} role="dialog" aria-label={localized(lesson.title)}>
      <p className={styles.status}>{t(`learn.status.${lesson.status}`)}</p>
      <h3 className={styles.title}>{localized(lesson.title)}</h3>
      <p className={styles.description}>{localized(lesson.description)}</p>
      {lesson.status === 'locked' ? (
        <p className={styles.locked}>{lockedMessage}</p>
      ) : !lesson.ready ? (
        <p className={styles.locked}>{t('learn.notReady')}</p>
      ) : (
        <Link to={`/lesson/${lesson.slug}`} className={styles.action}>
          {lesson.status === 'completed' ? t('learn.reviewLesson') : t('learn.startLesson')}
        </Link>
      )}
    </div>
  );
}
