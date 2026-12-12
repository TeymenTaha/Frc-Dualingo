import { z } from 'zod';
import { SUPPORTED_LOCALES } from '../i18n/locales.ts';

/**
 * Field schemas shared by the web forms and the API.
 * Error messages are stable codes (see `ValidationCode`), translated by the client.
 */

export const USERNAME_PATTERN = /^[a-z0-9_]{3,20}$/;
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;
export const DISPLAY_NAME_MAX_LENGTH = 50;
export const FRC_TEAM_NUMBER_MAX = 99999;
export const DAILY_GOAL_OPTIONS = [10, 20, 30, 50] as const;

export type DailyGoalXp = (typeof DAILY_GOAL_OPTIONS)[number];

export const VALIDATION_CODES = [
  'EMAIL_INVALID',
  'USERNAME_INVALID',
  'PASSWORD_TOO_SHORT',
  'PASSWORD_TOO_LONG',
  'REQUIRED',
  'DISPLAY_NAME_TOO_LONG',
  'TEAM_NUMBER_INVALID',
  'DAILY_GOAL_INVALID',
  'LOCALE_INVALID',
  'TIMEZONE_INVALID',
  'TRACKS_REQUIRED',
  'TRACKS_DUPLICATE',
  'TRACK_INVALID',
  'ACTIVE_TRACK_NOT_SELECTED',
  'NO_CHANGES',
  'SEARCH_INVALID',
  'SCOPE_INVALID',
  'WEEK_INVALID',
  'NOTIFICATION_TYPE_INVALID',
  'PASSWORD_UNCHANGED',
  'PASSWORD_INCORRECT',
  'ID_INVALID',
  'PAGE_INVALID',
  'ROLE_INVALID',
  'TEAM_NAME_TOO_LONG',
  'REGION_CODE_INVALID',
  'REGION_NAME_TOO_LONG',
  'REGION_PARENT_INVALID',
] as const;

export type ValidationCode = (typeof VALIDATION_CODES)[number];

export const emailSchema = z
  .string({ error: 'REQUIRED' })
  .trim()
  .toLowerCase()
  .max(254, { error: 'EMAIL_INVALID' })
  .pipe(z.email({ error: 'EMAIL_INVALID' }));

export const usernameSchema = z
  .string({ error: 'REQUIRED' })
  .trim()
  .toLowerCase()
  .regex(USERNAME_PATTERN, { error: 'USERNAME_INVALID' });

export const passwordSchema = z
  .string({ error: 'REQUIRED' })
  .min(PASSWORD_MIN_LENGTH, { error: 'PASSWORD_TOO_SHORT' })
  .max(PASSWORD_MAX_LENGTH, { error: 'PASSWORD_TOO_LONG' });

export const displayNameSchema = z
  .string()
  .trim()
  .max(DISPLAY_NAME_MAX_LENGTH, { error: 'DISPLAY_NAME_TOO_LONG' })
  .transform((value) => (value === '' ? null : value))
  .nullable();

export const teamNumberSchema = z
  .number({ error: 'TEAM_NUMBER_INVALID' })
  .int({ error: 'TEAM_NUMBER_INVALID' })
  .min(1, { error: 'TEAM_NUMBER_INVALID' })
  .max(FRC_TEAM_NUMBER_MAX, { error: 'TEAM_NUMBER_INVALID' });

export const dailyGoalSchema = z.union(
  DAILY_GOAL_OPTIONS.map((value) => z.literal(value)),
  { error: 'DAILY_GOAL_INVALID' },
);

export const localeSchema = z.enum(SUPPORTED_LOCALES, { error: 'LOCALE_INVALID' });

export function isValidTimeZone(value: string): boolean {
  try {
    new Intl.DateTimeFormat('en', { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

export const timezoneSchema = z
  .string({ error: 'TIMEZONE_INVALID' })
  .max(64, { error: 'TIMEZONE_INVALID' })
  .refine(isValidTimeZone, { error: 'TIMEZONE_INVALID' });

export const trackSlugSchema = z
  .string({ error: 'TRACK_INVALID' })
  .regex(/^[a-z0-9-]{1,40}$/, { error: 'TRACK_INVALID' });

/** Selected tracks plus the one that is currently active. */
export const trackSelectionSchema = z
  .object({
    trackSlugs: z.array(trackSlugSchema).min(1, { error: 'TRACKS_REQUIRED' }).max(20),
    activeTrackSlug: trackSlugSchema,
  })
  .refine((value) => new Set(value.trackSlugs).size === value.trackSlugs.length, {
    error: 'TRACKS_DUPLICATE',
    path: ['trackSlugs'],
  })
  .refine((value) => value.trackSlugs.includes(value.activeTrackSlug), {
    error: 'ACTIVE_TRACK_NOT_SELECTED',
    path: ['activeTrackSlug'],
  });
