import { PageHeader } from '../components/ui/PageHeader.tsx';
import type { MessageKey } from '../i18n/types.ts';
import { useTranslation } from '../i18n/useTranslation.ts';
import styles from './PlannedPage.module.css';

interface PlannedPageProps {
  titleKey: MessageKey;
  descriptionKey: MessageKey;
  /** Development phase (docs/ARCHITECTURE.md §9) in which this page gets built. */
  phase: number;
}

/** Temporary route target for pages scheduled in a later phase; replaced as each phase lands. */
export function PlannedPage({ titleKey, descriptionKey, phase }: PlannedPageProps) {
  const { t } = useTranslation();
  return (
    <>
      <PageHeader title={t(titleKey)} description={t(descriptionKey)} />
      <p className={styles.notice}>{t('planned.notice', { phase })}</p>
    </>
  );
}
