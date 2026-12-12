import type { AdminUserDetailDto } from '@frc/shared';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { Alert } from '../../components/ui/Alert.tsx';
import { Button } from '../../components/ui/Button.tsx';
import { LoadError } from '../../components/ui/LoadError.tsx';
import { Section } from '../../components/ui/Section.tsx';
import { Spinner } from '../../components/ui/Spinner.tsx';
import { useErrorMessage } from '../../i18n/useErrorMessage.ts';
import { useTranslation } from '../../i18n/useTranslation.ts';
import { useLocalized } from '../../i18n/useLocalized.ts';
import { useCurrentUser } from '../auth/useCurrentUser.ts';
import { useAdminUser, useAdminUserAction, type AdminUserAction } from './adminApi.ts';
import styles from './admin.module.css';
import { AuditList } from './AuditEntry.tsx';
import { formatDayKey } from './formatDay.ts';
import { RoleBadges } from './RoleBadges.tsx';

/** One user: /admin/users/:userId */
export function AdminUserPage() {
  const { t } = useTranslation();
  const { userId = '' } = useParams();
  const user = useAdminUser(userId);
  return (
    <>
      <Link to="/admin/users" className={styles.back}>
        ← {t('admin.user.back')}
      </Link>
      {user.isPending && <Spinner label={t('common.loading')} />}
      {user.isError && <LoadError error={user.error} onRetry={() => void user.refetch()} />}
      {user.data && <UserDetail user={user.data} />}
    </>
  );
}

function UserDetail({ user }: { user: AdminUserDetailDto }) {
  const { t, locale } = useTranslation();
  const localized = useLocalized();
  const isSelf = useCurrentUser().id === user.id;
  const date = (iso: string) => new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(new Date(iso));
  const none = t('admin.user.none');

  return (
    <>
      <Section>
        <h2 className={styles.rowTitle}>
          @{user.username} <RoleBadges user={user} />
        </h2>
        <dl className={styles.facts}>
          <Fact label={t('admin.user.email')} value={user.email} />
          <Fact label={t('admin.user.displayName')} value={user.displayName ?? none} />
          <Fact
            label={t('admin.user.team')}
            value={user.team ? t('team.display', { number: user.team.frcNumber }) : t('team.none')}
          />
          <Fact label={t('admin.user.joined')} value={date(user.createdAt)} />
          <Fact label={t('admin.user.totalXp')} value={String(user.totalXp)} />
          <Fact
            label={t('admin.user.lastActive')}
            value={user.lastActiveDay ? formatDayKey(user.lastActiveDay, locale) : none}
          />
          <Fact
            label={t('admin.user.tracks')}
            value={user.tracks.length > 0 ? user.tracks.map((track) => localized(track.name)).join(', ') : none}
          />
          <Fact label={t('admin.user.completedLessons')} value={String(user.completedLessons)} />
          <Fact label={t('admin.user.learnedConcepts')} value={String(user.learnedConcepts)} />
          <Fact label={t('admin.user.activeSessions')} value={String(user.activeSessions)} />
        </dl>
      </Section>
      <Section title={t('admin.user.actions')}>
        {isSelf ? <p className={styles.muted}>{t('admin.user.selfNote')}</p> : <UserActions user={user} />}
      </Section>
      {user.audit.length > 0 && (
        <Section title={t('admin.user.history')}>
          <AuditList entries={user.audit} />
        </Section>
      )}
    </>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function UserActions({ user }: { user: AdminUserDetailDto }) {
  const { t } = useTranslation();
  const { errorMessage } = useErrorMessage();
  const action = useAdminUserAction(user.id);
  const [confirming, setConfirming] = useState<AdminUserAction | null>(null);
  const isAdmin = user.role === 'admin';

  const available: AdminUserAction[] = [
    isAdmin ? 'removeAdmin' : 'makeAdmin',
    ...(isAdmin ? [] : [user.suspendedAt ? ('unsuspend' as const) : ('suspend' as const)]),
    'revokeSessions',
  ];

  if (confirming) {
    return (
      <div className={styles.actions}>
        <Button
          variant={confirming === 'suspend' || confirming === 'removeAdmin' ? 'danger' : 'primary'}
          loading={action.isPending}
          autoFocus
          onClick={() => action.mutate(confirming, { onSettled: () => setConfirming(null) })}
        >
          {t('admin.user.confirm', { action: t(`admin.user.${confirming}`) })}
        </Button>
        <Button variant="ghost" onClick={() => setConfirming(null)}>
          {t('common.cancel')}
        </Button>
      </div>
    );
  }

  return (
    <>
      <p className={styles.muted}>{isAdmin ? t('admin.user.adminSuspendHint') : t('admin.user.suspendHint')}</p>
      {action.isError && <Alert tone="error">{errorMessage(action.error)}</Alert>}
      <div className={styles.actions}>
        {available.map((name) => (
          <Button
            key={name}
            variant={name === 'suspend' ? 'danger' : 'secondary'}
            onClick={() => {
              action.reset();
              setConfirming(name);
            }}
          >
            {t(`admin.user.${name}`)}
          </Button>
        ))}
      </div>
    </>
  );
}
