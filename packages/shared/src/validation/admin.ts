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

const nullableUuid = (code: 'ID_INVALID') => z.uuid({ error: code }).nullable();

/** Team number exact match when the query is digits, otherwise a name search. */
export const adminTeamListQuerySchema = z.object({
  q: z.string().trim().max(80, { error: 'SEARCH_INVALID' }).default(''),
  page: adminUserListQuerySchema.shape.page,
});

export type AdminTeamListQuery = z.input<typeof adminTeamListQuerySchema>;

export const TEAM_NAME_MAX_LENGTH = 80;

export const adminUpdateTeamInputSchema = z.object({
  /** Empty clears the name. */
  name: z
    .string({ error: 'REQUIRED' })
    .trim()
    .max(TEAM_NAME_MAX_LENGTH, { error: 'TEAM_NAME_TOO_LONG' })
    .transform((value) => (value === '' ? null : value)),
  regionId: nullableUuid('ID_INVALID'),
});

export type AdminUpdateTeamInput = z.input<typeof adminUpdateTeamInputSchema>;

/** ISO-like codes: "TR", "TR-34", "US-CA". Stored uppercase. */
export const regionInputSchema = z.object({
  code: z
    .string({ error: 'REQUIRED' })
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9]{2,10}(-[A-Z0-9]{1,10})*$/, { error: 'REGION_CODE_INVALID' })
    .max(30, { error: 'REGION_CODE_INVALID' }),
  name: z.string({ error: 'REQUIRED' }).trim().min(1, { error: 'REQUIRED' }).max(80, { error: 'REGION_NAME_TOO_LONG' }),
  parentId: nullableUuid('ID_INVALID'),
});

export type RegionInput = z.input<typeof regionInputSchema>;

/** Body of `POST /api/admin/content/editor/export`; the lesson itself is checked like a content file. */
export const lessonExportInputSchema = z
  .object({
    track: z.string().max(60).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, { error: 'ID_INVALID' }),
    lesson: z.unknown(),
  })
  .strict();

export type LessonExportInput = z.infer<typeof lessonExportInputSchema>;
