import { useEffect } from 'react';
import { LoadError } from '../../components/ui/LoadError.tsx';
import { PageHeader } from '../../components/ui/PageHeader.tsx';
import { Spinner } from '../../components/ui/Spinner.tsx';
import { useTranslation } from '../../i18n/useTranslation.ts';
import { NotificationItem } from './NotificationItem.tsx';
import styles from './NotificationsPage.module.css';
import { useMarkAllRead, useNotifications } from './notificationsApi.ts';

/** Notifications: /notifications. Opening the page marks everything read. */
export function NotificationsPage() {
  const { t } = useTranslation();
  const notifications = useNotifications();
  const { mutate: markAllRead } = useMarkAllRead();
  const unread = notifications.data?.unread ?? 0;

  useEffect(() => {
    if (unread > 0) markAllRead();
  }, [unread, markAllRead]);

  return (
    <>
      <PageHeader title={t('nav.notifications')} description={t('pages.notifications.description')} />
      {notifications.isPending && <Spinner label={t('common.loading')} />}
      {notifications.isError && <LoadError error={notifications.error} onRetry={() => void notifications.refetch()} />}
      {notifications.data &&
        (notifications.data.notifications.length === 0 ? (
          <p className={styles.empty}>{t('notifications.empty')}</p>
        ) : (
          <ul className={styles.list}>
            {notifications.data.notifications.map((notification) => (
              <li key={notification.id}>
                <NotificationItem notification={notification} />
              </li>
            ))}
          </ul>
        ))}
    </>
  );
}
