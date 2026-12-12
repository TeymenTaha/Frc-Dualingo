import { Outlet } from 'react-router';
import { BrandMark } from '../../components/layout/BrandMark.tsx';
import { LanguageSwitch } from '../../components/layout/LanguageSwitch.tsx';
import { useTranslation } from '../../i18n/useTranslation.ts';
import styles from './AuthLayout.module.css';

export function AuthLayout() {
  const { t } = useTranslation();
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <BrandMark />
        <LanguageSwitch />
      </header>
      <main className={styles.main}>
        <p className={styles.tagline}>{t('app.tagline')}</p>
        <div className={styles.card}>
          <Outlet />
        </div>
      </main>
    </div>
  );
}
