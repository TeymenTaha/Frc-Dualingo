import type { PublicProfileDto } from '@frc/shared';
import { useParams } from 'react-router';
import { BoltIcon, FlameIcon } from '../../components/icons/GamificationIcons.tsx';
import { Alert } from '../../components/ui/Alert.tsx';
import { LoadError } from '../../components/ui/LoadError.tsx';
import { Section } from '../../components/ui/Section.tsx';
import { Spinner } from '../../components/ui/Spinner.tsx';
import { useTranslation } from '../../i18n/useTranslation.ts';
import { ApiError } from '../../lib/apiClient.ts';
import { AchievementBadge } from '../gamification/AchievementBadge.tsx';
import { FriendButton } from '../social/FriendButton.tsx';
import { usePublicProfile } from './profileApi.ts';
import styles from './PublicProfilePage.module.css';
import { ProfileSummary } from './ProfileSummary.tsx';

export function PublicProfilePage() {
  const { username = '' } = useParams();
  const { t } = useTranslation();
  const profile = usePublicProfile(username);

  if (profile.isPending) return <Spinner label={t('common.loading')} />;
  if (profile.isError) {
    if (profile.error instanceof ApiError && profile.error.status === 404) {
      return <Alert tone="info">{t('profile.notFound')}</Alert>;
    }
    return <LoadError error={profile.error} onRetry={() => void profile.refetch()} />;
  }
  return <PublicProfile profile={profile.data} />;
}

function PublicProfile({ profile }: { profile: PublicProfileDto }) {
  const { t } = useTranslation();
  return (
    <div className={styles.page}>
      <ProfileSummary {...profile} />
      {profile.relation !== 'self' && (
        <div className={styles.actions}>
          <FriendButton username={profile.username} relation={profile.relation} />
        </div>
      )}
      <dl className={styles.stats}>
        <div className={styles.stat}>
          <dt>
            <FlameIcon width={18} height={18} /> {t('gamification.streak')}
          </dt>
          <dd>{t('gamification.days', { count: profile.streak.current })}</dd>
        </div>
        <div className={styles.stat}>
          <dt>
            <BoltIcon width={18} height={18} /> {t('social.week.current')}
          </dt>
          <dd>{t('gamification.xpValue', { xp: profile.weeklyXp })}</dd>
        </div>
        <div className={styles.stat}>
          <dt>
            <BoltIcon width={18} height={18} /> {t('gamification.totalXp')}
          </dt>
          <dd>{t('gamification.xpValue', { xp: profile.totalXp })}</dd>
        </div>
      </dl>
      <Section title={t('gamification.achievements')}>
        {profile.achievements.length === 0 ? (
          <p className={styles.muted}>{t('profile.noAchievements')}</p>
        ) : (
          <ul className={styles.badges}>
            {profile.achievements.map((achievement) => (
              <li key={achievement.key}>
                <AchievementBadge achievement={achievement} />
              </li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
}
