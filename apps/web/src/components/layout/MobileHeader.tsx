import { NavLink } from 'react-router';
import { useTranslation } from '../../i18n/useTranslation.ts';
import { UnreadBadge } from '../../features/notifications/UnreadBadge.tsx';
import { BrandMark } from './BrandMark.tsx';
import { NAV_ITEMS } from './navItems.ts';
import styles from './MobileHeader.module.css';

const HEADER_ITEMS = NAV_ITEMS.filter((item) => item.mobilePlacement === 'header');

export function MobileHeader() {
  const { t } = useTranslation();
  return (
    <header className={styles.header}>
      <BrandMark />
      <nav aria-label={t('nav.mainLabel')}>
        <ul className={styles.actions}>
          {HEADER_ITEMS.map(({ to, labelKey, Icon, showsUnreadCount }) => (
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
