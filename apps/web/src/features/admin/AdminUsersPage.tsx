import { adminUserListQuerySchema, type AdminUserSummaryDto } from '@frc/shared';
import { useId, useState } from 'react';
import { Link } from 'react-router';
import { Button } from '../../components/ui/Button.tsx';
import { LoadError } from '../../components/ui/LoadError.tsx';
import { Section } from '../../components/ui/Section.tsx';
import { Spinner } from '../../components/ui/Spinner.tsx';
import { TextField } from '../../components/ui/TextField.tsx';
import { useTranslation } from '../../i18n/useTranslation.ts';
import { useDebouncedValue } from '../../lib/useDebouncedValue.ts';
import { useAdminUsers } from './adminApi.ts';
import styles from './admin.module.css';
import { formatDayKey } from './formatDay.ts';
import { RoleBadges } from './RoleBadges.tsx';

/** User list: /admin/users */
export function AdminUsersPage() {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const debounced = useDebouncedValue(query, 300);
  // Characters a username or e-mail cannot start with are not sent; the list stays unfiltered.
  const parsed = adminUserListQuerySchema.safeParse({ q: debounced });
  const users = useAdminUsers(parsed.success ? parsed.data.q : '', page);
  const resultsId = useId();
  const pages = users.data ? Math.max(1, Math.ceil(users.data.total / users.data.pageSize)) : 1;

  return (
    <Section title={t('admin.tabs.users')}>
      <form role="search" onSubmit={(event) => event.preventDefault()}>
        <TextField
          label={t('admin.users.searchLabel')}
          hint={t('admin.users.searchHint')}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setPage(1);
          }}
          autoComplete="off"
          spellCheck={false}
          aria-controls={resultsId}
        />
      </form>
      <div id={resultsId} aria-live="polite" aria-busy={users.isFetching}>
        {users.isPending && <Spinner label={t('common.loading')} />}
        {users.isError && <LoadError error={users.error} onRetry={() => void users.refetch()} />}
        {users.data && (
          <>
            <p className={styles.muted}>{t('admin.users.total', { count: users.data.total })}</p>
            {users.data.users.length === 0 ? (
              <p className={styles.muted}>{t('admin.users.empty')}</p>
            ) : (
              <ul className={styles.list}>
                {users.data.users.map((user) => (
                  <UserListRow key={user.id} user={user} />
                ))}
              </ul>
            )}
          </>
        )}
      </div>
      {pages > 1 && (
        <div className={styles.pager}>
          <Button variant="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>
            {t('admin.users.previous')}
          </Button>
          <span>{t('admin.users.page', { page, pages })}</span>
          <Button variant="secondary" disabled={page >= pages} onClick={() => setPage(page + 1)}>
            {t('admin.users.next')}
          </Button>
        </div>
      )}
    </Section>
  );
}

function UserListRow({ user }: { user: AdminUserSummaryDto }) {
  const { t, locale } = useTranslation();
  const lastActive = user.lastActiveDay
    ? t('admin.users.lastActive', { date: formatDayKey(user.lastActiveDay, locale) })
    : t('admin.users.neverActive');
  return (
    <li className={styles.row}>
      <div className={styles.rowMain}>
        <span className={styles.rowTitle}>
          <Link to={`/admin/users/${user.id}`}>@{user.username}</Link>
          <RoleBadges user={user} />
        </span>
        <span className={styles.rowMeta}>
          {user.email}
          {user.team && ` · ${t('team.display', { number: user.team.frcNumber })}`}
        </span>
      </div>
      <span className={styles.rowMeta}>
        {t('admin.users.xp', { xp: user.totalXp })} · {lastActive}
      </span>
    </li>
  );
}
