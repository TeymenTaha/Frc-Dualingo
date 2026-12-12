import { onboardingInputSchema, teamNumberSchema, type DailyGoalXp } from '@frc/shared';
import { useState, type FormEvent } from 'react';
import { BrandMark } from '../../components/layout/BrandMark.tsx';
import { LanguageSwitch } from '../../components/layout/LanguageSwitch.tsx';
import { Alert } from '../../components/ui/Alert.tsx';
import { Button } from '../../components/ui/Button.tsx';
import { LoadError } from '../../components/ui/LoadError.tsx';
import { Spinner } from '../../components/ui/Spinner.tsx';
import { useErrorMessage } from '../../i18n/useErrorMessage.ts';
import { useTranslation } from '../../i18n/useTranslation.ts';
import { ApiError } from '../../lib/apiClient.ts';
import { validateForm } from '../../lib/formValidation.ts';
import { useCurrentUser } from '../auth/useCurrentUser.ts';
import { useFormErrors } from '../auth/useFormErrors.ts';
import { DailyGoalPicker } from '../profile/DailyGoalPicker.tsx';
import { useCompleteOnboarding, useUpdateSettings } from '../profile/profileApi.ts';
import { parseTeamNumberInput } from '../profile/teamNumber.ts';
import { TeamNumberField } from '../profile/TeamNumberField.tsx';
import { ActiveTrackPicker } from '../tracks/ActiveTrackPicker.tsx';
import { reconcileActiveTrack } from '../tracks/trackSelection.ts';
import { TrackPicker } from '../tracks/TrackPicker.tsx';
import { useTracks } from '../tracks/tracksApi.ts';
import { onboardingSteps, type OnboardingStep } from './onboardingSteps.ts';
import styles from './OnboardingPage.module.css';

const STEP_TEXT = {
  tracks: { title: 'onboarding.tracks.title', description: 'onboarding.tracks.description' },
  activeTrack: { title: 'onboarding.activeTrack.title', description: 'onboarding.activeTrack.description' },
  team: { title: 'onboarding.team.title', description: 'onboarding.team.description' },
  goal: { title: 'onboarding.goal.title', description: 'onboarding.goal.description' },
} as const;

/** Field → step that owns it, used to jump back to the step that holds a server-side error. */
const FIELD_STEP: Record<string, OnboardingStep> = {
  trackSlugs: 'tracks',
  activeTrackSlug: 'activeTrack',
  teamNumber: 'team',
  dailyGoalXp: 'goal',
};

export function OnboardingPage() {
  const me = useCurrentUser();
  const { t } = useTranslation();
  const { errorMessage, fieldMessage } = useErrorMessage();
  const tracks = useTracks();
  const completeOnboarding = useCompleteOnboarding();
  const updateSettings = useUpdateSettings();
  const { fieldErrors, setFieldErrors, clearFieldErrors, clearFieldError } = useFormErrors();
  const [formError, setFormError] = useState<unknown>(null);

  const [selected, setSelected] = useState<string[]>(me.tracks.map((track) => track.slug));
  const [active, setActive] = useState(me.activeTrackSlug ?? '');
  const [teamText, setTeamText] = useState(me.team ? String(me.team.frcNumber) : '');
  const [dailyGoal, setDailyGoal] = useState<DailyGoalXp>(me.dailyGoalXp);
  const [stepIndex, setStepIndex] = useState(0);

  if (tracks.isPending) return <Spinner label={t('common.loading')} />;
  if (tracks.isError) return <LoadError error={tracks.error} onRetry={() => void tracks.refetch()} />;

  const steps = onboardingSteps(selected.length);
  const step = steps[Math.min(stepIndex, steps.length - 1)] ?? 'tracks';
  const isLast = stepIndex >= steps.length - 1;
  const activeTrack = reconcileActiveTrack(selected, active);

  function validateStep(): boolean {
    if (step === 'tracks' && selected.length === 0) {
      setFieldErrors({ trackSlugs: 'TRACKS_REQUIRED' });
      return false;
    }
    if (step === 'team') {
      const result = teamNumberSchema.nullable().safeParse(parseTeamNumberInput(teamText));
      if (!result.success) {
        setFieldErrors({ teamNumber: 'TEAM_NUMBER_INVALID' });
        return false;
      }
    }
    clearFieldErrors();
    return true;
  }

  function goToField(field: string) {
    const target = FIELD_STEP[field];
    const index = target ? steps.indexOf(target) : -1;
    if (index >= 0) setStepIndex(index);
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setFormError(null);
    if (!validateStep()) return;
    if (!isLast) {
      setStepIndex(stepIndex + 1);
      return;
    }
    const { data, errors } = validateForm(onboardingInputSchema, {
      trackSlugs: selected,
      activeTrackSlug: activeTrack,
      teamNumber: parseTeamNumberInput(teamText),
      dailyGoalXp: dailyGoal,
    });
    if (errors) {
      setFieldErrors(errors);
      goToField(Object.keys(errors)[0] ?? '');
      return;
    }
    // Success updates the cached user; RequireAuth then leaves onboarding for the dashboard.
    completeOnboarding.mutate(data, {
      onError: (error) => {
        const fields = error instanceof ApiError ? Object.keys(error.fields) : [];
        if (error instanceof ApiError && fields.length > 0) {
          setFieldErrors(error.fields);
          goToField(fields[0] ?? '');
        } else {
          setFormError(error);
        }
      },
    });
  }

  const text = STEP_TEXT[step];
  const progress = ((stepIndex + 1) / steps.length) * 100;

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <BrandMark />
        <LanguageSwitch onChange={(locale) => updateSettings.mutate({ locale })} />
      </header>
      <div
        className={styles.progress}
        role="progressbar"
        aria-label={t('onboarding.title')}
        aria-valuemin={1}
        aria-valuemax={steps.length}
        aria-valuenow={stepIndex + 1}
        aria-valuetext={t('onboarding.stepOf', { current: stepIndex + 1, total: steps.length })}
      >
        <div className={styles.progressFill} style={{ width: `${progress}%` }} />
      </div>
      <main className={styles.main}>
        <form className={styles.form} onSubmit={handleSubmit} noValidate>
          <div className={styles.heading}>
            <p className={styles.step}>{t('onboarding.stepOf', { current: stepIndex + 1, total: steps.length })}</p>
            <h1 className={styles.title}>{t(text.title)}</h1>
            <p className={styles.description}>{t(text.description)}</p>
          </div>

          {formError !== null && <Alert tone="error">{errorMessage(formError)}</Alert>}

          {step === 'tracks' && (
            <TrackPicker
              tracks={tracks.data}
              selected={selected}
              onChange={(next) => {
                setSelected(next);
                clearFieldError('trackSlugs');
              }}
              error={fieldMessage(fieldErrors['trackSlugs'])}
              hideLegend
            />
          )}
          {step === 'activeTrack' && (
            <ActiveTrackPicker
              tracks={tracks.data.filter((track) => selected.includes(track.slug))}
              value={activeTrack}
              onChange={(slug) => {
                setActive(slug);
                clearFieldError('activeTrackSlug');
              }}
              error={fieldMessage(fieldErrors['activeTrackSlug'])}
              hideLegend
            />
          )}
          {step === 'team' && (
            <div className={styles.narrow}>
              <TeamNumberField
                value={teamText}
                onChange={(text) => {
                  setTeamText(text);
                  clearFieldError('teamNumber');
                }}
                error={fieldMessage(fieldErrors['teamNumber'])}
              />
            </div>
          )}
          {step === 'goal' && <DailyGoalPicker value={dailyGoal} onChange={setDailyGoal} hideLegend />}

          <div className={styles.actions}>
            {stepIndex > 0 && (
              <Button variant="ghost" onClick={() => setStepIndex(stepIndex - 1)} disabled={completeOnboarding.isPending}>
                {t('common.back')}
              </Button>
            )}
            <Button type="submit" loading={completeOnboarding.isPending} className={styles.primaryAction}>
              {isLast
                ? completeOnboarding.isPending
                  ? t('onboarding.finishing')
                  : t('onboarding.finish')
                : t('common.next')}
            </Button>
          </div>
        </form>
      </main>
    </div>
  );
}
