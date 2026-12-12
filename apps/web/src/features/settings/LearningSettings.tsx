import { updateTracksInputSchema, type DailyGoalXp } from '@frc/shared';
import { useState } from 'react';
import { LoadError } from '../../components/ui/LoadError.tsx';
import { Spinner } from '../../components/ui/Spinner.tsx';
import { useErrorMessage } from '../../i18n/useErrorMessage.ts';
import { useTranslation } from '../../i18n/useTranslation.ts';
import { validateForm } from '../../lib/formValidation.ts';
import { useCurrentUser } from '../auth/useCurrentUser.ts';
import { useFormErrors } from '../auth/useFormErrors.ts';
import { DailyGoalPicker } from '../profile/DailyGoalPicker.tsx';
import { useUpdateSettings, useUpdateTracks } from '../profile/profileApi.ts';
import { ActiveTrackPicker } from '../tracks/ActiveTrackPicker.tsx';
import { reconcileActiveTrack } from '../tracks/trackSelection.ts';
import { TrackPicker } from '../tracks/TrackPicker.tsx';
import { useTracks } from '../tracks/tracksApi.ts';
import { SettingsForm } from './SettingsForm.tsx';

export function LearningSettings() {
  const me = useCurrentUser();
  const { t } = useTranslation();
  const { fieldMessage } = useErrorMessage();
  const tracks = useTracks();
  const updateTracks = useUpdateTracks();
  const { fieldErrors, setFieldErrors, clearFieldErrors, clearFieldError, applyApiError } = useFormErrors();
  const [selected, setSelected] = useState(me.tracks.map((track) => track.slug));
  const [active, setActive] = useState(me.activeTrackSlug ?? '');
  const activeTrack = reconcileActiveTrack(selected, active);

  function save() {
    const { data, errors } = validateForm(updateTracksInputSchema, { trackSlugs: selected, activeTrackSlug: activeTrack });
    if (errors) return setFieldErrors(errors);
    clearFieldErrors();
    updateTracks.mutate(data, { onError: (error) => applyApiError(error, ['trackSlugs', 'activeTrackSlug']) });
  }

  return (
    <SettingsForm
      title={t('settings.learning.title')}
      onSubmit={save}
      isPending={updateTracks.isPending}
      isSuccess={updateTracks.isSuccess}
      error={Object.keys(fieldErrors).length > 0 ? null : updateTracks.error}
    >
      {tracks.isPending && <Spinner label={t('common.loading')} />}
      {tracks.isError && <LoadError error={tracks.error} onRetry={() => void tracks.refetch()} />}
      {tracks.data && (
        <>
          <TrackPicker
            tracks={tracks.data}
            selected={selected}
            onChange={(next) => {
              setSelected(next);
              clearFieldError('trackSlugs');
            }}
            error={fieldMessage(fieldErrors['trackSlugs'])}
          />
          {selected.length > 1 && (
            <ActiveTrackPicker
              tracks={tracks.data.filter((track) => selected.includes(track.slug))}
              value={activeTrack}
              onChange={(slug) => {
                setActive(slug);
                clearFieldError('activeTrackSlug');
              }}
              error={fieldMessage(fieldErrors['activeTrackSlug'])}
            />
          )}
        </>
      )}
    </SettingsForm>
  );
}

export function DailyGoalSettings() {
  const me = useCurrentUser();
  const { t } = useTranslation();
  const update = useUpdateSettings();
  const [dailyGoal, setDailyGoal] = useState<DailyGoalXp>(me.dailyGoalXp);

  return (
    <SettingsForm
      title={t('dailyGoal.label')}
      onSubmit={() => update.mutate({ dailyGoalXp: dailyGoal })}
      isPending={update.isPending}
      isSuccess={update.isSuccess}
      error={update.error}
    >
      <DailyGoalPicker value={dailyGoal} onChange={setDailyGoal} hideLegend />
    </SettingsForm>
  );
}
