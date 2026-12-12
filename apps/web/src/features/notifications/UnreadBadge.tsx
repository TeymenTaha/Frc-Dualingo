import { useTranslation } from '../../i18n/useTranslation.ts';
import styles from './UnreadBadge.module.css';
import { useUnreadCount } from './notificationsApi.ts';

/** Unread count next to the notifications nav item; renders nothing when there is none. */
export function UnreadBadge() {
  const { t } = useTranslation();
  const unread = useUnreadCount();
  if (!unread.data) return null;
  return (
    <span className={styles.badge}>
      <span aria-hidden="true">{unread.data > 99 ? '99+' : unread.data}</span>
      <span className="visually-hidden">{t('notifications.unreadCount', { count: unread.data })}</span>
    </span>
  );
}
