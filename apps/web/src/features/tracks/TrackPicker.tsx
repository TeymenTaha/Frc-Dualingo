import type { TrackDto } from '@frc/shared';
import { ChoiceCard } from '../../components/ui/ChoiceCard.tsx';
import { ChoiceGroup } from '../../components/ui/ChoiceGroup.tsx';
import { useLocalized } from '../../i18n/useLocalized.ts';
import { useTranslation } from '../../i18n/useTranslation.ts';
import { trackAccent } from './trackAccent.ts';

interface TrackPickerProps {
  tracks: readonly TrackDto[];
  selected: readonly string[];
  onChange: (selected: string[]) => void;
  error?: string | undefined;
  hideLegend?: boolean;
}

/** Multi-select of learning tracks; keeps the selection in the tracks' display order. */
export function TrackPicker({ tracks, selected, onChange, error, hideLegend }: TrackPickerProps) {
  const { t } = useTranslation();
  const localized = useLocalized();

  function toggle(slug: string, checked: boolean) {
    const next = new Set(selected);
    if (checked) next.add(slug);
    else next.delete(slug);
    onChange(tracks.map((track) => track.slug).filter((trackSlug) => next.has(trackSlug)));
  }

  return (
    <ChoiceGroup legend={t('tracks.selectLabel')} hideLegend={hideLegend ?? false} error={error}>
      {tracks.map((track) => (
        <ChoiceCard
          key={track.slug}
          type="checkbox"
          name="tracks"
          value={track.slug}
          checked={selected.includes(track.slug)}
          onChange={(checked) => toggle(track.slug, checked)}
          title={localized(track.name)}
          description={localized(track.description)}
          accent={trackAccent(track.slug)}
        />
      ))}
    </ChoiceGroup>
  );
}
