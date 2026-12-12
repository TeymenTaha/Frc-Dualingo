import { z } from 'zod';
import { mutedNotificationsSchema } from './notifications.ts';
import {
  dailyGoalSchema,
  displayNameSchema,
  localeSchema,
  teamNumberSchema,
  timezoneSchema,
  trackSelectionSchema,
  trackSlugSchema,
} from './fields.ts';

export const onboardingInputSchema = trackSelectionSchema.and(
  z.object({
    teamNumber: teamNumberSchema.nullable(),
    dailyGoalXp: dailyGoalSchema,
  }),
);

export type OnboardingInput = z.input<typeof onboardingInputSchema>;

export const updateTracksInputSchema = trackSelectionSchema;

export type UpdateTracksInput = z.input<typeof updateTracksInputSchema>;

export const updateTeamInputSchema = z.object({
  teamNumber: teamNumberSchema.nullable(),
});

export type UpdateTeamInput = z.input<typeof updateTeamInputSchema>;

export const updateSettingsInputSchema = z
  .object({
    displayName: displayNameSchema,
    locale: localeSchema,
    timezone: timezoneSchema,
    dailyGoalXp: dailyGoalSchema,
    showOnLeaderboards: z.boolean({ error: 'REQUIRED' }),
    mutedNotifications: mutedNotificationsSchema,
  })
  .partial()
  .refine((value) => Object.keys(value).length > 0, { error: 'NO_CHANGES' });

export type UpdateSettingsInput = z.input<typeof updateSettingsInputSchema>;

export const setActiveTrackInputSchema = z.object({ trackSlug: trackSlugSchema });

export type SetActiveTrackInput = z.input<typeof setActiveTrackInputSchema>;
