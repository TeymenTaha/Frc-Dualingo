import { z } from 'zod';

/** Notification types as the API names them; each can be muted in settings. */
export const NOTIFICATION_TYPES = [
  'friend_request',
  'friend_accepted',
  'achievement',
  'streak_at_risk',
  'weekly_result',
] as const;

export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export const mutedNotificationsSchema = z
  .array(z.enum(NOTIFICATION_TYPES, { error: 'NOTIFICATION_TYPE_INVALID' }), { error: 'REQUIRED' })
  .max(NOTIFICATION_TYPES.length, { error: 'NOTIFICATION_TYPE_INVALID' })
  .transform((types) => [...new Set(types)]);
