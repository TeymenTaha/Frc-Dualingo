import type { AdminUserSummaryDto } from '@frc/shared';
import { useTranslation } from '../../i18n/useTranslation.ts';
import styles from './RoleBadges.module.css';

/** Text badges (never colour alone) for the admin role and a suspension. */
export function RoleBadges({ user }: { user: Pick<AdminUserSummaryDto, 'role' | 'suspendedAt'> }) {
  const { t } = useTranslation();
  return (
    <>
      {user.role === 'admin' && <span className={styles.badge}>{t('admin.badges.admin')}</span>}
      {user.suspendedAt !== null && (
        <span className={`${styles.badge} ${styles.suspended}`}>{t('admin.badges.suspended')}</span>
      )}
    </>
  );
}
