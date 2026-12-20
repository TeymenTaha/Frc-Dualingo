import { NavLink } from 'react-router';
import { useTranslation } from '../../i18n/useTranslation.ts';
import { UnreadBadge } from '../../features/notifications/UnreadBadge.tsx';
import { BrandMark } from './BrandMark.tsx';
import { useCurrentUser } from '../../features/auth/useCurrentUser.ts';
import { navItemsFor } from './navItems.ts';
import styles from './SideNav.module.css';

/** Full sidebar on desktop, icon rail on tablet. Hidden on mobile (see BottomNav). */
export function SideNav() {
  const { t } = useTranslation();
  const items = navItemsFor(useCurrentUser());
  return (
    <aside className={styles.sidebar}>
      <div className={styles.brand}>
        <BrandMark nameClassName={styles.brandName} />
      </div>
      <nav aria-label={t('nav.mainLabel')}>
        <ul className={styles.list}>
          {items.map(({ to, labelKey, Icon, showsUnreadCount }, index) => (
            <li key={to}>
              <NavLink
                to={to}
                end={to === '/'}
                className={({ isActive }) => (isActive ? `${styles.link} ${styles.active}` : styles.link)}
                title={t(labelKey)}
              >
                <Icon className={styles.icon} />
                <span className={styles.number} aria-hidden="true">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span className={styles.label}>{t(labelKey)}</span>
                {showsUnreadCount && <UnreadBadge />}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  );
}
