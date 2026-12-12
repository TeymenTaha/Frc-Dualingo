import { useImperativeHandle, useRef, type Ref } from 'react';
import { Button } from '../../components/ui/Button.tsx';
import { useTranslation } from '../../i18n/useTranslation.ts';
import styles from './ExitDialog.module.css';

export interface ExitDialogHandle {
  open: () => void;
}

/** Native modal dialog: focus trapping and Escape handling come from the browser. */
export function ExitDialog({ ref, onConfirm }: { ref: Ref<ExitDialogHandle>; onConfirm: () => void }) {
  const { t } = useTranslation();
  const dialog = useRef<HTMLDialogElement>(null);
  useImperativeHandle(ref, () => ({ open: () => dialog.current?.showModal() }), []);

  return (
    <dialog ref={dialog} className={styles.dialog} aria-labelledby="exit-title">
      <h2 id="exit-title" className={styles.title}>
        {t('lesson.exitTitle')}
      </h2>
      <p className={styles.body}>{t('lesson.exitBody')}</p>
      <div className={styles.actions}>
        <Button autoFocus onClick={() => dialog.current?.close()}>
          {t('lesson.exitCancel')}
        </Button>
        <Button variant="secondary" onClick={onConfirm}>
          {t('lesson.exitConfirm')}
        </Button>
      </div>
    </dialog>
  );
}
