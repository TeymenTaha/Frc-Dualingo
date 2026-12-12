import { NavLink, Outlet } from 'react-router';
import { PageHeader } from '../../components/ui/PageHeader.tsx';
import type { MessageKey } from '../../i18n/types.ts';
import { useTranslation } from '../../i18n/useTranslation.ts';
import { NotFoundPage } from '../../pages/NotFoundPage.tsx';
import { useCurrentUser } from '../auth/useCurrentUser.ts';
import styles from './AdminLayout.module.css';

const TABS: readonly { to: string; labelKey: MessageKey; end?: boolean }[] = [
  { to: '/admin', labelKey: 'admin.tabs.overview', end: true },
  { to: '/admin/users', labelKey: 'admin.tabs.users' },
  { to: '/admin/content', labelKey: 'admin.tabs.content' },
  { to: '/admin/teams', labelKey: 'admin.tabs.teams' },
  { to: '/admin/audit', labelKey: 'admin.tabs.audit' },
];

/**
 * Admin area: /admin/*. Non-admins see the not-found page, so the area is not advertised;
 * the API checks the role on every request regardless.
 */
export function AdminLayout() {
  const { t } = useTranslation();
  if (useCurrentUser().role !== 'admin') return <NotFoundPage />;
  return (
    <>
      <PageHeader title={t('nav.admin')} description={t('pages.admin.description')} />
      <nav className={styles.tabs} aria-label={t('admin.sectionsLabel')}>
        {TABS.map(({ to, labelKey, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end ?? false}
            className={({ isActive }) => (isActive ? `${styles.tab} ${styles.active}` : styles.tab)}
          >
            {t(labelKey)}
          </NavLink>
        ))}
      </nav>
      <div className={styles.content}>
        <Outlet />
      </div>
    </>
  );
}
