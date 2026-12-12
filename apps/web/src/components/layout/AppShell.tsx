import { Outlet } from 'react-router';
import { useTranslation } from '../../i18n/useTranslation.ts';
import { BottomNav } from './BottomNav.tsx';
import { MobileHeader } from './MobileHeader.tsx';
import { SideNav } from './SideNav.tsx';
import styles from './AppShell.module.css';

export function AppShell() {
  const { t } = useTranslation();
  return (
    <div className={styles.shell}>
      <a href="#main" className={styles.skipLink}>
        {t('app.skipToContent')}
      </a>
      <SideNav />
      <div className={styles.body}>
        <MobileHeader />
        <main id="main" tabIndex={-1} className={styles.main}>
          <Outlet />
        </main>
      </div>
      <BottomNav />
    </div>
  );
}
