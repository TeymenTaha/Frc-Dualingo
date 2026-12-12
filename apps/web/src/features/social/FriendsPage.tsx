import { USER_SEARCH_MIN_LENGTH, type FriendDto, type FriendRequestDto } from '@frc/shared';
import { useId, useState } from 'react';
import { Button } from '../../components/ui/Button.tsx';
import { LoadError } from '../../components/ui/LoadError.tsx';
import { PageHeader } from '../../components/ui/PageHeader.tsx';
import { Section } from '../../components/ui/Section.tsx';
import { Spinner } from '../../components/ui/Spinner.tsx';
import { TextField } from '../../components/ui/TextField.tsx';
import { useTranslation } from '../../i18n/useTranslation.ts';
import { useDebouncedValue } from '../../lib/useDebouncedValue.ts';
import { FriendButton } from './FriendButton.tsx';
import styles from './FriendsPage.module.css';
import { useFriendAction, useFriends, useUserSearch } from './socialApi.ts';
import { UserRow } from './UserRow.tsx';

/** Friends: / friends */
export function FriendsPage() {
  const { t } = useTranslation();
  const friends = useFriends();
  return (
    <>
      <PageHeader title={t('nav.friends')} description={t('pages.friends.description')} />
      <div className={styles.stack}>
        <FriendSearch />
        {friends.isPending && <Spinner label={t('common.loading')} />}
        {friends.isError && <LoadError error={friends.error} onRetry={() => void friends.refetch()} />}
        {friends.data && (
          <>
            {friends.data.incoming.length > 0 && (
              <RequestList title={t('social.incoming')} requests={friends.data.incoming} relation="incoming" />
            )}
            <FriendList friends={friends.data.friends} />
            {friends.data.outgoing.length > 0 && (
              <RequestList title={t('social.outgoing')} requests={friends.data.outgoing} relation="outgoing" />
            )}
          </>
        )}
      </div>
    </>
  );
}

function FriendSearch() {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const debounced = useDebouncedValue(query.trim(), 300);
  const search = useUserSearch(debounced);
  const resultsId = useId();
  const tooShort = debounced.length > 0 && debounced.length < USER_SEARCH_MIN_LENGTH;

  return (
    <Section title={t('social.findTitle')}>
      <form role="search" onSubmit={(event) => event.preventDefault()}>
        <TextField
          label={t('social.searchLabel')}
          hint={t('social.searchHint')}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          autoComplete="off"
          spellCheck={false}
          aria-controls={resultsId}
        />
      </form>
      <div id={resultsId} aria-live="polite">
        {tooShort && <p className={styles.muted}>{t('social.searchTooShort', { count: USER_SEARCH_MIN_LENGTH })}</p>}
        {search.isError && <LoadError error={search.error} onRetry={() => void search.refetch()} />}
        {search.data &&
          debounced.length >= USER_SEARCH_MIN_LENGTH &&
          (search.data.users.length === 0 ? (
            <p className={styles.muted}>{t('social.noResults')}</p>
          ) : (
            <ul className={styles.list}>
              {search.data.users.map((user) => (
                <li key={user.username}>
                  <UserRow user={user} trailing={<FriendButton username={user.username} relation={user.relation} />} />
                </li>
              ))}
            </ul>
          ))}
      </div>
    </Section>
  );
}

function RequestList({
  title,
  requests,
  relation,
}: {
  title: string;
  requests: FriendRequestDto[];
  relation: 'incoming' | 'outgoing';
}) {
  return (
    <Section title={`${title} (${requests.length})`}>
      <ul className={styles.list}>
        {requests.map((request) => (
          <li key={request.username}>
            <UserRow user={request} trailing={<FriendButton username={request.username} relation={relation} />} />
          </li>
        ))}
      </ul>
    </Section>
  );
}

function FriendList({ friends }: { friends: FriendDto[] }) {
  const { t } = useTranslation();
  return (
    <Section title={`${t('social.friends')} (${friends.length})`}>
      {friends.length === 0 ? (
        <p className={styles.muted}>{t('social.noFriends')}</p>
      ) : (
        <ul className={styles.list}>
          {friends.map((friend) => (
            <li key={friend.username}>
              <UserRow
                user={friend}
                detail={`${t('social.weeklyXp', { xp: friend.weeklyXp })} · ${t('gamification.streak')}: ${t('gamification.days', { count: friend.streak })}`}
                trailing={<RemoveFriend username={friend.username} />}
              />
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}

/** Two-step removal so a stray tap does not end a friendship. */
function RemoveFriend({ username }: { username: string }) {
  const { t } = useTranslation();
  const action = useFriendAction();
  const [confirming, setConfirming] = useState(false);
  if (!confirming) {
    return (
      <Button variant="ghost" onClick={() => setConfirming(true)} aria-label={t('social.removeFor', { username })}>
        {t('social.remove')}
      </Button>
    );
  }
  return (
    <>
      <Button
        variant="danger"
        autoFocus
        loading={action.isPending}
        onClick={() => action.mutate({ action: 'remove', username })}
        aria-label={t('social.confirmRemoveFor', { username })}
      >
        {t('social.confirmRemove')}
      </Button>
      <Button variant="ghost" onClick={() => setConfirming(false)}>
        {t('common.cancel')}
      </Button>
    </>
  );
}
