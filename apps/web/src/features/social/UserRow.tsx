import type { UserSummaryDto } from '@frc/shared';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Avatar } from '../../components/ui/Avatar.tsx';
import { useTranslation } from '../../i18n/useTranslation.ts';
import styles from './UserRow.module.css';

interface UserRowProps {
  user: UserSummaryDto;
  /** Shown before the avatar, e.g. a rank. */
  leading?: ReactNode;
  /** Extra line under the name, e.g. weekly XP. */
  detail?: ReactNode;
  /** Shown at the end, e.g. actions or a score. */
  trailing?: ReactNode;
  highlighted?: boolean;
}

/** A user in a list: avatar, @username linking to their profile, and team number. */
export function UserRow({ user, leading, detail, trailing, highlighted = false }: UserRowProps) {
  const { t } = useTranslation();
  return (
    <div className={highlighted ? `${styles.row} ${styles.highlighted}` : styles.row}>
      {leading}
      <Avatar username={user.username} avatarUrl={user.avatarUrl} />
      <div className={styles.text}>
        <Link to={`/u/${user.username}`} className={styles.name}>
          @{user.username}
        </Link>
        <span className={styles.meta}>
          {user.teamNumber !== null && t('team.display', { number: user.teamNumber })}
          {user.teamNumber !== null && detail && ' · '}
          {detail}
        </span>
      </div>
      {trailing && <div className={styles.trailing}>{trailing}</div>}
    </div>
  );
}
