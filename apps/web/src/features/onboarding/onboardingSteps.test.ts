import { describe, expect, it } from 'vitest';
import { onboardingSteps } from './onboardingSteps.ts';

describe('onboardingSteps', () => {
  it('skips the active track step for a single track', () => {
    expect(onboardingSteps(1)).toEqual(['tracks', 'team', 'goal']);
  });

  it('asks for the active track when several are selected', () => {
    expect(onboardingSteps(3)).toEqual(['tracks', 'activeTrack', 'team', 'goal']);
  });
});
