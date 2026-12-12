import { z } from 'zod';

export const USER_ROLES = ['user', 'admin'] as const;
export type UserRole = (typeof USER_ROLES)[number];

/** Every change an admin can make is recorded under one of these actions. */
export const ADMIN_ACTIONS = [
  'role_changed',
  'user_suspended',
  'user_unsuspended',
  'sessions_revoked',
  'team_updated',
  'region_created',
  'region_updated',
  'region_deleted',
] as const;
export type AdminActionName = (typeof ADMIN_ACTIONS)[number];

export const ADMIN_PAGE_SIZE = 25;

export const idParamSchema = z.object({ id: z.uuid({ error: 'ID_INVALID' }) });

/** Search by username or e-mail prefix; empty lists everyone, newest first. */
export const adminUserListQuerySchema = z.object({
  q: z
    .string()
    .trim()
    .toLowerCase()
    .max(254, { error: 'SEARCH_INVALID' })
    .regex(/^[a-z0-9_@.+-]*$/, { error: 'SEARCH_INVALID' })
    .default(''),
  page: z.coerce
    .number({ error: 'PAGE_INVALID' })
    .int({ error: 'PAGE_INVALID' })
    .min(1, { error: 'PAGE_INVALID' })
    .max(10_000, { error: 'PAGE_INVALID' })
    .default(1),
});

export type AdminUserListQuery = z.input<typeof adminUserListQuerySchema>;

export const updateRoleInputSchema = z.object({ role: z.enum(USER_ROLES, { error: 'ROLE_INVALID' }) });

export type UpdateRoleInput = z.input<typeof updateRoleInputSchema>;

/** A content slug in a URL (same shape as `contentSlugSchema`, with a validation code). */
export const slugParamSchema = z.object({
  slug: z
    .string()
    .max(60, { error: 'ID_INVALID' })
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, { error: 'ID_INVALID' }),
});
