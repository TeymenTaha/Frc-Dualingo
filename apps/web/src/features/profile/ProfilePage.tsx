import { useEffect } from 'react';
import { useLocation } from 'react-router';
import { Section } from '../../components/ui/Section.tsx';
import { useTranslation } from '../../i18n/useTranslation.ts';
import { useCurrentUser } from '../auth/useCurrentUser.ts';
import { AchievementGrid } from '../gamification/AchievementGrid.tsx';
import { useAchievements } from '../gamification/gamificationApi.ts';
import styles from './ProfilePage.module.css';
import { ProfileSummary } from './ProfileSummary.tsx';

export function ProfilePage() {
  const me = useCurrentUser();
  const { t } = useTranslation();
  const { hash } = useLocation();
  const achievementsLoaded = useAchievements().isSuccess;

  // The router does not scroll to hash targets; the dashboard links to #achievements.
  // Wait for the list so the page is tall enough to scroll to it.
  useEffect(() => {
    if (hash === '#achievements' && achievementsLoaded) document.getElementById('achievements')?.scrollIntoView();
  }, [hash, achievementsLoaded]);

  return (
    <div className={styles.page}>
      <ProfileSummary
        username={me.username}
        avatarUrl={me.avatarUrl}
        team={me.team}
        tracks={me.tracks}
        createdAt={me.createdAt}
        displayName={me.displayName}
        activeTrackSlug={me.activeTrackSlug}
      />
      <div id="achievements" className={styles.anchor}>
        <Section title={t('gamification.achievements')}>
          <AchievementGrid />
        </Section>
      </div>
    </div>
  );
}
