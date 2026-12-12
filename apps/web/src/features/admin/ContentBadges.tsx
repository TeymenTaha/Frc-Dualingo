import { useTranslation } from '../../i18n/useTranslation.ts';
import styles from './RoleBadges.module.css';

/** Text badges for content state: archived (removed from content/) and lessons without a body yet. */
export function ContentBadges({ archived = false, noBody = false }: { archived?: boolean; noBody?: boolean }) {
  const { t } = useTranslation();
  return (
    <>
      {archived && <span className={`${styles.badge} ${styles.suspended}`}>{t('admin.content.archived')}</span>}
      {noBody && <span className={`${styles.badge} ${styles.neutral}`}>{t('admin.content.noBody')}</span>}
    </>
  );
}
