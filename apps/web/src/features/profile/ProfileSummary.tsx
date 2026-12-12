import type { TeamDto, TrackDto } from '@frc/shared';
import type { CSSProperties } from 'react';
import { Avatar } from '../../components/ui/Avatar.tsx';
import { Section } from '../../components/ui/Section.tsx';
import { useLocalized } from '../../i18n/useLocalized.ts';
import { useTranslation } from '../../i18n/useTranslation.ts';
import { trackAccent } from '../tracks/trackAccent.ts';
import styles from './ProfileSummary.module.css';

interface ProfileSummaryProps {
  username: string;
  avatarUrl: string | null;
  team: TeamDto | null;
  tracks: readonly TrackDto[];
  createdAt: string;
  /** Own profile only. */
  displayName?: string | null;
  activeTrackSlug?: string | null;
}

export function ProfileSummary({
  username,
  avatarUrl,
  team,
  tracks,
  createdAt,
  displayName,
  activeTrackSlug,
}: ProfileSummaryProps) {
  const { t, locale } = useTranslation();
  const localized = useLocalized();
  const joined = new Intl.DateTimeFormat(locale, { dateStyle: 'long' }).format(new Date(createdAt));

  return (
    <div className={styles.layout}>
      <header className={styles.identity}>
        <Avatar username={username} avatarUrl={avatarUrl} size="lg" />
        <div className={styles.names}>
          <h1 className={styles.username}>@{username}</h1>
          {displayName && (
            <p className={styles.displayName}>
              {displayName} <span className={styles.private}>· {t('profile.privateName')}</span>
            </p>
          )}
          <p className={styles.meta}>{t('profile.joined', { date: joined })}</p>
        </div>
      </header>

      <div className={styles.grid}>
        <Section title={t('profile.team')}>
          <p className={styles.team}>{team ? t('team.display', { number: team.frcNumber }) : t('team.none')}</p>
        </Section>
        <Section title={t('profile.tracks')}>
          <ul className={styles.tracks}>
            {tracks.map((track) => (
              <li
                key={track.slug}
                className={styles.track}
                style={{ '--track-color': trackAccent(track.slug) } as CSSProperties}
              >
                {localized(track.name)}
                {track.slug === activeTrackSlug && <span className={styles.badge}>{t('tracks.active')}</span>}
              </li>
            ))}
          </ul>
        </Section>
      </div>
    </div>
  );
}
