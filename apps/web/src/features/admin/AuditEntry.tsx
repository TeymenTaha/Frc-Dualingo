import type { AdminAuditEntryDto } from '@frc/shared';
import { useTranslation } from '../../i18n/useTranslation.ts';
import { relativeTime } from '../notifications/relativeTime.ts';
import styles from './AuditEntry.module.css';

function asText(value: string | number | boolean | null | undefined): string {
  return value === null || value === undefined ? '' : String(value);
}

/** One audit log line: what changed, by whom and when. */
export function AuditEntry({ entry }: { entry: AdminAuditEntryDto }) {
  const { t, locale } = useTranslation();
  const role = (value: string | number | boolean | null | undefined) =>
    value === 'admin' || value === 'user' ? t(`admin.audit.roles.${value}`) : asText(value);
  const text = t(`admin.audit.actions.${entry.action}`, {
    target: entry.targetLabel,
    from: role(entry.data['from']),
    to: role(entry.data['to']),
    sessions: asText(entry.data['sessions']),
  });
  const date = new Date(entry.createdAt);
  return (
    <li className={styles.entry}>
      <span>{text}</span>
      <span className={styles.meta}>
        {entry.actorUsername ? t('admin.audit.by', { actor: entry.actorUsername }) : t('admin.audit.commandLine')}
        {' · '}
        <time dateTime={entry.createdAt} title={date.toLocaleString(locale)}>
          {relativeTime(date, new Date(), locale)}
        </time>
      </span>
    </li>
  );
}

export function AuditList({ entries }: { entries: readonly AdminAuditEntryDto[] }) {
  return (
    <ul className={styles.list}>
      {entries.map((entry) => (
        <AuditEntry key={entry.id} entry={entry} />
      ))}
    </ul>
  );
}
