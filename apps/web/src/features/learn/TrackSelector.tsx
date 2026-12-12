import type { TrackDto } from '@frc/shared';
import type { CSSProperties } from 'react';
import { useLocalized } from '../../i18n/useLocalized.ts';
import { useTranslation } from '../../i18n/useTranslation.ts';
import { trackAccent } from '../tracks/trackAccent.ts';
import styles from './TrackSelector.module.css';

interface TrackSelectorProps {
  tracks: readonly TrackDto[];
  value: string;
  onChange: (trackSlug: string) => void;
}

/** Segmented control for switching between the user's tracks. */
export function TrackSelector({ tracks, value, onChange }: TrackSelectorProps) {
  const { t } = useTranslation();
  const localized = useLocalized();
  return (
    <div className={styles.selector} role="group" aria-label={t('learn.trackSelectorLabel')}>
      {tracks.map((track) => (
        <button
          key={track.slug}
          type="button"
          className={styles.option}
          aria-pressed={track.slug === value}
          onClick={() => onChange(track.slug)}
          style={{ '--track-color': trackAccent(track.slug) } as CSSProperties}
        >
          <span className={styles.dot} aria-hidden="true" />
          {localized(track.name)}
        </button>
      ))}
    </div>
  );
}
