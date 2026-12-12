import { LoadError } from '../../components/ui/LoadError.tsx';
import { Section } from '../../components/ui/Section.tsx';
import { Spinner } from '../../components/ui/Spinner.tsx';
import { useTranslation } from '../../i18n/useTranslation.ts';
import { useAdminAudit } from './adminApi.ts';
import { AuditList } from './AuditEntry.tsx';
import styles from './admin.module.css';

/** Audit log: /admin/audit (latest 100 changes). */
export function AdminAuditPage() {
  const { t } = useTranslation();
  const audit = useAdminAudit();
  return (
    <Section title={t('admin.tabs.audit')}>
      {audit.isPending && <Spinner label={t('common.loading')} />}
      {audit.isError && <LoadError error={audit.error} onRetry={() => void audit.refetch()} />}
      {audit.data &&
        (audit.data.entries.length === 0 ? (
          <p className={styles.muted}>{t('admin.audit.empty')}</p>
        ) : (
          <AuditList entries={audit.data.entries} />
        ))}
    </Section>
  );
}
