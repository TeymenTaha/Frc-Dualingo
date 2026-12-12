import { z } from 'zod';
import { emailSchema, localeSchema, passwordSchema, timezoneSchema, usernameSchema } from './fields.ts';

export const registerInputSchema = z.object({
  email: emailSchema,
  username: usernameSchema,
  password: passwordSchema,
  locale: localeSchema,
  timezone: timezoneSchema,
});

export type RegisterInput = z.input<typeof registerInputSchema>;

export const loginInputSchema = z.object({
  email: emailSchema,
  // Length rules are not re-checked at login so policy changes never lock out existing users.
  password: z.string({ error: 'REQUIRED' }).min(1, { error: 'REQUIRED' }).max(1024),
});

export type LoginInput = z.input<typeof loginInputSchema>;
