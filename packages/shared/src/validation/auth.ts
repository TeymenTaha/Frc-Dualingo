import { z } from 'zod';
import { emailSchema, localeSchema, passwordSchema, timezoneSchema, usernameSchema } from './fields.ts';

/**
 * An existing password being confirmed (login, password change, account deletion). Length rules
 * are not re-checked so policy changes never lock out existing users.
 */
const currentPasswordSchema = z.string({ error: 'REQUIRED' }).min(1, { error: 'REQUIRED' }).max(1024);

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
  password: currentPasswordSchema,
});

export type LoginInput = z.input<typeof loginInputSchema>;

export const changePasswordInputSchema = z
  .object({ currentPassword: currentPasswordSchema, newPassword: passwordSchema })
  .refine((input) => input.newPassword !== input.currentPassword, {
    error: 'PASSWORD_UNCHANGED',
    path: ['newPassword'],
  });

export type ChangePasswordInput = z.input<typeof changePasswordInputSchema>;

export const deleteAccountInputSchema = z.object({ password: currentPasswordSchema });

export type DeleteAccountInput = z.input<typeof deleteAccountInputSchema>;

export const requestPasswordResetInputSchema = z.object({ email: emailSchema });

export type RequestPasswordResetInput = z.input<typeof requestPasswordResetInputSchema>;

/** The token from the e-mailed link: 32 random bytes, base64url-encoded. */
export const PASSWORD_RESET_TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

export const confirmPasswordResetInputSchema = z.object({
  // A malformed token is reported like an unknown one (RESET_TOKEN_INVALID) by the server.
  token: z.string({ error: 'REQUIRED' }).max(128),
  newPassword: passwordSchema,
});

export type ConfirmPasswordResetInput = z.input<typeof confirmPasswordResetInputSchema>;
