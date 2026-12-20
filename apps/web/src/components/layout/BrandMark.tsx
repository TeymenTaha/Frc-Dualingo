import { Link } from 'react-router';
import { useTranslation } from '../../i18n/useTranslation.ts';
import styles from './BrandMark.module.css';

export function BrandMark({ nameClassName }: { nameClassName?: string | undefined }) {
  const { t } = useTranslation();
  return (
    <Link to="/" className={styles.brand}>
      <svg className={styles.logo} width="30" height="30" viewBox="0 0 30 30" aria-hidden="true">
        <path className={styles.logoBody} d="M15 2 26 8.5v13L15 28 4 21.5v-13Z" strokeWidth="2" />
        <circle className={styles.logoHole} cx="15" cy="15" r="4.5" strokeWidth="2" />
      </svg>
      <span className={nameClassName ? `${styles.name} ${nameClassName}` : styles.name}>{t('app.name')}</span>
    </Link>
  );
}
