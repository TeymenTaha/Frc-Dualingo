import type { NotificationDto } from '@frc/shared';
import type { ComponentType, SVGProps } from 'react';
import { Link } from 'react-router';
import { FlameIcon, TrophyIcon } from '../../components/icons/GamificationIcons.tsx';
import { FriendsIcon } from '../../components/icons/NavIcons.tsx';
import { useLocalized } from '../../i18n/useLocalized.ts';
import { useTranslation } from '../../i18n/useTranslation.ts';
import styles from './NotificationItem.module.css';
import { relativeTime } from './relativeTime.ts';

interface Rendered {
  Icon: ComponentType<Omit<SVGProps<SVGSVGElement>, 'children'>>;
  title: string;
  body?: string;
  to: string;
}

function useRendered(notification: NotificationDto): Rendered {
  const { t } = useTranslation();
  const localized = useLocalized();
  switch (notification.type) {
    case 'friend_request':
      return {
        Icon: FriendsIcon,
        title: t('notifications.friendRequest', { username: notification.actor.username }),
        to: '/friends',
      };
    case 'friend_accepted':
      return {
        Icon: FriendsIcon,
        title: t('notifications.friendAccepted', { username: notification.actor.username }),
        to: `/u/${notification.actor.username}`,
      };
    case 'achievement':
      return {
        Icon: TrophyIcon,
        title: t('notifications.achievement', { title: localized(notification.achievement.title) }),
        body: localized(notification.achievement.description),
        to: '/profile#achievements',
      };
    case 'streak_at_risk':
      return {
        Icon: FlameIcon,
        title: t('notifications.streakAtRisk', { count: notification.streak }),
        body: t('notifications.streakAtRiskBody'),
        to: '/',
      };
    case 'weekly_result': {
      const ranks = [
        notification.friends && t('notifications.weeklyFriends', { ...notification.friends }),
        notification.team && t('notifications.weeklyTeam', { ...notification.team }),
      ].filter(Boolean);
      return {
        Icon: TrophyIcon,
        title: t('notifications.weeklyResult', { xp: notification.xp }),
        ...(ranks.length > 0 && { body: ranks.join(' · ') }),
        to: `/leaderboard?scope=${notification.friends ? 'friends' : notification.team ? 'team' : 'global'}&week=previous`,
      };
    }
  }
}

export function NotificationItem({ notification }: { notification: NotificationDto }) {
  const { t, locale } = useTranslation();
  const { Icon, title, body, to } = useRendered(notification);
  return (
    <Link to={to} className={notification.read ? styles.item : `${styles.item} ${styles.unread}`}>
      <span className={styles.icon} aria-hidden="true">
        <Icon width={20} height={20} />
      </span>
      <span className={styles.text}>
        <span className={styles.title}>
          {!notification.read && <span className="visually-hidden">{t('notifications.new')}: </span>}
          {title}
        </span>
        {body && <span className={styles.body}>{body}</span>}
        <time className={styles.time} dateTime={notification.createdAt}>
          {relativeTime(new Date(notification.createdAt), new Date(), locale)}
        </time>
      </span>
      {!notification.read && <span className={styles.dot} aria-hidden="true" />}
    </Link>
  );
}
