import {
  LEADERBOARD_SCOPES,
  LEADERBOARD_WEEKS,
  type LeaderboardDto,
  type LeaderboardEntryDto,
  type LeaderboardScope,
  type LeaderboardWeekName,
} from '@frc/shared';
import { Link, useSearchParams } from 'react-router';
import { Alert } from '../../components/ui/Alert.tsx';
import { LoadError } from '../../components/ui/LoadError.tsx';
import { PageHeader } from '../../components/ui/PageHeader.tsx';
import { Spinner } from '../../components/ui/Spinner.tsx';
import { useTranslation } from '../../i18n/useTranslation.ts';
import { useCurrentUser } from '../auth/useCurrentUser.ts';
import styles from './LeaderboardPage.module.css';
import { SegmentedControl } from '../../components/ui/SegmentedControl.tsx';
import { useLeaderboard } from './socialApi.ts';
import { UserRow } from './UserRow.tsx';

function pick<T extends string>(options: readonly T[], value: string | null, fallback: T): T {
  return options.find((option) => option === value) ?? fallback;
}

/** Leaderboard: /leaderboard?scope=friends|team|region|country|global&week=current|previous */
export function LeaderboardPage() {
  const { t } = useTranslation();
  const me = useCurrentUser();
  const [params, setParams] = useSearchParams();
  const scope = pick(LEADERBOARD_SCOPES, params.get('scope'), 'friends');
  const week = pick(LEADERBOARD_WEEKS, params.get('week'), 'current');
  const board = useLeaderboard(scope, week);
  const update = (next: { scope?: LeaderboardScope; week?: LeaderboardWeekName }) =>
    setParams({ scope: next.scope ?? scope, week: next.week ?? week }, { replace: true });

  return (
    <>
      <PageHeader title={t('nav.leaderboard')} description={t('pages.leaderboard.description')} />
      <div className={styles.page}>
        <div className={styles.controls}>
          <SegmentedControl
            label={t('social.scopeLabel')}
            options={LEADERBOARD_SCOPES.map((value) => ({ value, label: t(`social.scope.${value}`) }))}
            value={scope}
            onChange={(value) => update({ scope: value })}
          />
          <SegmentedControl
            label={t('social.weekLabel')}
            options={LEADERBOARD_WEEKS.map((value) => ({ value, label: t(`social.week.${value}`) }))}
            value={week}
            onChange={(value) => update({ week: value })}
          />
        </div>
        {!me.showOnLeaderboards && scope !== 'friends' && (
          <Alert tone="info">
            {t('social.hiddenNotice')} <Link to="/settings">{t('social.hiddenNoticeLink')}</Link>
          </Alert>
        )}
        {board.isPending && <Spinner label={t('common.loading')} />}
        {board.isError && <LoadError error={board.error} onRetry={() => void board.refetch()} />}
        {board.data && <Board board={board.data} />}
      </div>
    </>
  );
}

function Board({ board }: { board: LeaderboardDto }) {
  const { t, locale } = useTranslation();
  const range = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', timeZone: 'UTC' });
  // endsAt is exclusive: the last day shown is the Sunday before it.
  const lastDay = new Date(new Date(board.endsAt).getTime() - 1);
  const period = t('social.period', { start: range.format(new Date(board.startsAt)), end: range.format(lastDay) });

  if (board.unavailable === 'no-team') {
    return (
      <div className={styles.empty}>
        <p>{t('social.noTeam')}</p>
        <Link to="/settings">{t('social.setTeam')}</Link>
      </div>
    );
  }
  if (board.unavailable === 'no-region') {
    return (
      <div className={styles.empty}>
        <p>{t('social.noRegion')}</p>
      </div>
    );
  }
  return (
    <section className={styles.board} aria-labelledby="board-title">
      <header className={styles.boardHeader}>
        <h2 id="board-title" className={styles.boardTitle}>
          {t(`social.scope.${board.scope}`)}
          {board.region && ` · ${board.region.name}`}
        </h2>
        <p className={styles.muted}>
          {period} · {board.week === 'current' ? t('social.resetsMonday') : t('social.finalResults')}
        </p>
      </header>
      {board.scope === 'friends' && board.total <= 1 && (
        <div className={styles.empty}>
          <p>{t('social.friendsEmpty')}</p>
          <Link to="/friends">{t('social.findFriends')}</Link>
        </div>
      )}
      {board.entries.length === 0 ? (
        <p className={styles.empty}>{t('social.boardEmpty')}</p>
      ) : (
        <ol className={styles.list}>
          {board.entries.map((entry) => (
            <Row key={entry.username} entry={entry} />
          ))}
          {board.me && (
            <>
              <li className={styles.gap} aria-hidden="true">
                ⋯
              </li>
              <Row entry={board.me} />
            </>
          )}
        </ol>
      )}
      <p className={styles.muted}>{t('social.total', { count: board.total })}</p>
    </section>
  );
}

function Row({ entry }: { entry: LeaderboardEntryDto }) {
  const { t } = useTranslation();
  const podium = entry.rank <= 3 && entry.xp > 0;
  return (
    <li aria-current={entry.isMe ? 'true' : undefined}>
      <UserRow
        user={entry}
        highlighted={entry.isMe}
        leading={
          <span className={podium ? `${styles.rank} ${styles.podium}` : styles.rank}>
            <span className="visually-hidden">{t('social.rank')} </span>
            {entry.rank}
          </span>
        }
        detail={entry.isMe ? t('social.you') : undefined}
        trailing={<span className={styles.xp}>{t('gamification.xpValue', { xp: entry.xp })}</span>}
      />
    </li>
  );
}
