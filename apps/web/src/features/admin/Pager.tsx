import { Button } from '../../components/ui/Button.tsx';
import { useTranslation } from '../../i18n/useTranslation.ts';
import styles from './admin.module.css';

/** Previous/next paging for admin lists; hidden when everything fits on one page. */
export function Pager({
  page,
  total,
  pageSize,
  onChange,
}: {
  page: number;
  total: number;
  pageSize: number;
  onChange: (page: number) => void;
}) {
  const { t } = useTranslation();
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) return null;
  return (
    <div className={styles.pager}>
      <Button variant="secondary" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        {t('admin.users.previous')}
      </Button>
      <span>{t('admin.users.page', { page, pages })}</span>
      <Button variant="secondary" disabled={page >= pages} onClick={() => onChange(page + 1)}>
        {t('admin.users.next')}
      </Button>
    </div>
  );
}
