import { NavLink } from 'react-router';
import { useTranslation } from '../../i18n/useTranslation.ts';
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
          {HEADER_ITEMS.map(({ to, labelKey, Icon }) => (
            <li key={to}>
              <NavLink
                to={to}
                className={({ isActive }) => (isActive ? `${styles.action} ${styles.active}` : styles.action)}
                aria-label={t(labelKey)}
                title={t(labelKey)}
              >
                <Icon />
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
