import { NavLink } from 'react-router';
import { useTranslation } from '../../i18n/useTranslation.ts';
import { UnreadBadge } from '../../features/notifications/UnreadBadge.tsx';
import { BrandMark } from './BrandMark.tsx';
import { useCurrentUser } from '../../features/auth/useCurrentUser.ts';
import { navItemsFor } from './navItems.ts';
import styles from './MobileHeader.module.css';

export function MobileHeader() {
  const { t } = useTranslation();
  const items = navItemsFor(useCurrentUser()).filter((item) => item.mobilePlacement === 'header');
  return (
    <header className={styles.header}>
      <BrandMark />
      <nav aria-label={t('nav.mainLabel')}>
        <ul className={styles.actions}>
          {items.map(({ to, labelKey, Icon, showsUnreadCount }) => (
            <li key={to}>
              <NavLink
                to={to}
                className={({ isActive }) => (isActive ? `${styles.action} ${styles.active}` : styles.action)}
                title={t(labelKey)}
              >
                <Icon />
                {/* Text label (not aria-label) so the badge's count joins the accessible name. */}
                <span className="visually-hidden">{t(labelKey)}</span>
                {showsUnreadCount && <UnreadBadge />}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
