export type OnboardingStep = 'tracks' | 'activeTrack' | 'team' | 'goal';

/** The active-track step is only needed when more than one track is selected. */
export function onboardingSteps(selectedTrackCount: number): OnboardingStep[] {
  return selectedTrackCount > 1 ? ['tracks', 'activeTrack', 'team', 'goal'] : ['tracks', 'team', 'goal'];
}
