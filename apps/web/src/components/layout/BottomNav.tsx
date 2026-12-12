import { NavLink } from 'react-router';
import { useTranslation } from '../../i18n/useTranslation.ts';
import { NAV_ITEMS } from './navItems.ts';
import styles from './BottomNav.module.css';

const BOTTOM_ITEMS = NAV_ITEMS.filter((item) => item.mobilePlacement === 'bottom');

export function BottomNav() {
  const { t } = useTranslation();
  return (
    <nav className={styles.bar} aria-label={t('nav.mainLabel')}>
      <ul className={styles.list}>
        {BOTTOM_ITEMS.map(({ to, labelKey, shortLabelKey, Icon }) => (
          <li key={to} className={styles.item}>
            <NavLink
              to={to}
              end={to === '/'}
              className={({ isActive }) => (isActive ? `${styles.link} ${styles.active}` : styles.link)}
            >
              <Icon />
              <span className={styles.label}>{t(shortLabelKey ?? labelKey)}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
