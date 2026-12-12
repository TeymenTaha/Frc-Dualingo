import { describe, expect, it } from 'vitest';
import { registerInputSchema } from './auth.ts';
import { onboardingInputSchema, updateSettingsInputSchema } from './user.ts';

function issueCodes(result: { success: boolean; error?: { issues: { message: string }[] } }) {
  return result.error?.issues.map((issue) => issue.message) ?? [];
}

describe('registerInputSchema', () => {
  const valid = {
    email: '  Ada@Example.com ',
    username: 'Ada_1234',
    password: 'correct horse',
    locale: 'tr',
    timezone: 'Europe/Istanbul',
  };

  it('normalizes email and username to lowercase', () => {
    const parsed = registerInputSchema.parse(valid);
    expect(parsed.email).toBe('ada@example.com');
    expect(parsed.username).toBe('ada_1234');
  });

  it('returns stable error codes', () => {
    const result = registerInputSchema.safeParse({
      ...valid,
      email: 'nope',
      username: 'a b',
      password: 'short',
      timezone: 'Mars/Base',
    });
    expect(issueCodes(result).sort()).toEqual(
      ['EMAIL_INVALID', 'PASSWORD_TOO_SHORT', 'TIMEZONE_INVALID', 'USERNAME_INVALID'].sort(),
    );
  });
});

describe('onboardingInputSchema', () => {
  const valid = {
    trackSlugs: ['software', 'electronics'],
    activeTrackSlug: 'software',
    teamNumber: 6232,
    dailyGoalXp: 20,
  };

  it('accepts a valid selection', () => {
    expect(onboardingInputSchema.safeParse(valid).success).toBe(true);
    expect(onboardingInputSchema.safeParse({ ...valid, teamNumber: null }).success).toBe(true);
  });

  it('requires the active track to be selected', () => {
    const result = onboardingInputSchema.safeParse({ ...valid, activeTrackSlug: 'pr' });
    expect(issueCodes(result)).toEqual(['ACTIVE_TRACK_NOT_SELECTED']);
  });

  it('rejects duplicates, empty selections, bad goals and bad team numbers', () => {
    expect(issueCodes(onboardingInputSchema.safeParse({ ...valid, trackSlugs: ['software', 'software'] }))).toContain(
      'TRACKS_DUPLICATE',
    );
    expect(issueCodes(onboardingInputSchema.safeParse({ ...valid, trackSlugs: [] }))).toContain('TRACKS_REQUIRED');
    expect(issueCodes(onboardingInputSchema.safeParse({ ...valid, dailyGoalXp: 15 }))).toContain('DAILY_GOAL_INVALID');
    expect(issueCodes(onboardingInputSchema.safeParse({ ...valid, teamNumber: 0 }))).toContain('TEAM_NUMBER_INVALID');
    expect(issueCodes(onboardingInputSchema.safeParse({ ...valid, teamNumber: 1.5 }))).toContain('TEAM_NUMBER_INVALID');
  });
});

describe('updateSettingsInputSchema', () => {
  it('rejects an empty update', () => {
    expect(issueCodes(updateSettingsInputSchema.safeParse({}))).toEqual(['NO_CHANGES']);
  });

  it('turns an empty display name into null', () => {
    expect(updateSettingsInputSchema.parse({ displayName: '   ' })).toEqual({ displayName: null });
  });
});
