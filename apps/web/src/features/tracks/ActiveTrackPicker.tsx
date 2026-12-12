import type { TrackDto } from '@frc/shared';
import { ChoiceCard } from '../../components/ui/ChoiceCard.tsx';
import { ChoiceGroup } from '../../components/ui/ChoiceGroup.tsx';
import { useLocalized } from '../../i18n/useLocalized.ts';
import { useTranslation } from '../../i18n/useTranslation.ts';
import { trackAccent } from './trackAccent.ts';

interface ActiveTrackPickerProps {
  /** Only the tracks the user selected. */
  tracks: readonly TrackDto[];
  value: string;
  onChange: (slug: string) => void;
  error?: string | undefined;
  hideLegend?: boolean;
}

export function ActiveTrackPicker({ tracks, value, onChange, error, hideLegend }: ActiveTrackPickerProps) {
  const { t } = useTranslation();
  const localized = useLocalized();
  return (
    <ChoiceGroup legend={t('tracks.activeLabel')} hideLegend={hideLegend ?? false} error={error}>
      {tracks.map((track) => (
        <ChoiceCard
          key={track.slug}
          type="radio"
          name="activeTrack"
          value={track.slug}
          checked={value === track.slug}
          onChange={() => onChange(track.slug)}
          title={localized(track.name)}
          accent={trackAccent(track.slug)}
        />
      ))}
    </ChoiceGroup>
  );
}
