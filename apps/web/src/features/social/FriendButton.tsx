import type { FriendRelation } from '@frc/shared';
import type { ReactNode } from 'react';
import { Button } from '../../components/ui/Button.tsx';
import { useErrorMessage } from '../../i18n/useErrorMessage.ts';
import { useTranslation } from '../../i18n/useTranslation.ts';
import styles from './FriendButton.module.css';
import { useFriendAction } from './socialApi.ts';

/** The next friend action for a relation: add, cancel, accept/decline, or a "friends" note. */
export function FriendButton({ username, relation }: { username: string; relation: FriendRelation }) {
  const { errorMessage } = useErrorMessage();
  const action = useFriendAction();
  return (
    <>
      <FriendButtons username={username} relation={relation} action={action} />
      {action.isError && (
        <span role="alert" className={styles.error}>
          {errorMessage(action.error)}
        </span>
      )}
    </>
  );
}

function FriendButtons({
  username,
  relation,
  action,
}: {
  username: string;
  relation: FriendRelation;
  action: ReturnType<typeof useFriendAction>;
}): ReactNode {
  const { t } = useTranslation();
  const run = (kind: 'request' | 'accept' | 'remove') => action.mutate({ action: kind, username });
  const busy = action.isPending;

  switch (relation) {
    case 'self':
      return null;
    case 'friends':
      return <span>{t('social.isFriend')}</span>;
    case 'none':
      return (
        <Button variant="secondary" loading={busy} onClick={() => run('request')}>
          {t('social.add')}
        </Button>
      );
    case 'outgoing':
      return (
        <Button
          variant="ghost"
          loading={busy}
          onClick={() => run('remove')}
          aria-label={t('social.cancelRequestFor', { username })}
        >
          {t('social.cancelRequest')}
        </Button>
      );
    case 'incoming':
      return (
        <>
          <Button loading={busy} onClick={() => run('accept')} aria-label={t('social.acceptFrom', { username })}>
            {t('social.accept')}
          </Button>
          <Button
            variant="ghost"
            loading={busy}
            onClick={() => run('remove')}
            aria-label={t('social.declineFrom', { username })}
          >
            {t('social.decline')}
          </Button>
        </>
      );
  }
}
