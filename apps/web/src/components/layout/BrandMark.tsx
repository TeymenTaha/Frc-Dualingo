import { Link } from 'react-router';
import { useTranslation } from '../../i18n/useTranslation.ts';
import styles from './BrandMark.module.css';

export function BrandMark({ nameClassName }: { nameClassName?: string | undefined }) {
  const { t } = useTranslation();
  return (
    <Link to="/" className={styles.brand}>
      <span className={styles.logo} aria-hidden="true">
        F
      </span>
      <span className={nameClassName ? `${styles.name} ${nameClassName}` : styles.name}>{t('app.name')}</span>
    </Link>
  );
}
