import {
  adminTeamListQuerySchema,
  adminUserListQuerySchema,
  idParamSchema,
  lessonExportInputSchema,
  regionInputSchema,
  slugParamSchema,
  updateRoleInputSchema,
  adminUpdateTeamInputSchema,
} from '@frc/shared';
import type { FastifyPluginAsync } from 'fastify';
import type { PrismaClient } from '../../lib/db.ts';
import { parseInput } from '../../lib/validation.ts';
import { authenticatedUserId, type RequireAuth } from '../../plugins/authentication.ts';
import {
  getUserDetail,
  listUsers,
  revokeUserSessions,
  setUserRole,
  suspendUser,
  unsuspendUser,
} from './adminUserService.ts';
import { listAuditEntries } from './auditLog.ts';
import { getContentOverview, getLessonReview } from './contentStatsService.ts';
import { getOverview } from './overviewService.ts';
import { exportLesson, getEditorContext, getLessonSource } from './lessonEditorService.ts';
import { createRequireAdmin } from './requireAdmin.ts';
import { createRegion, deleteRegion, listRegions, listTeams, updateRegion, updateTeam } from './teamAdminService.ts';

const AUDIT_PAGE = 100;

/** Everything under /admin requires a signed-in user with the admin role. */
export function adminRoutes(prisma: PrismaClient, requireAuth: RequireAuth, contentDir: string): FastifyPluginAsync {
  return async (app) => {
    app.addHook('preHandler', requireAuth);
    app.addHook('preHandler', createRequireAdmin(prisma));

    app.get('/admin/users', async (request) => listUsers(prisma, parseInput(adminUserListQuerySchema, request.query)));

    app.get('/admin/users/:id', async (request) => getUserDetail(prisma, parseInput(idParamSchema, request.params).id));

    app.put('/admin/users/:id/role', async (request) => {
      const { id } = parseInput(idParamSchema, request.params);
      const { role } = parseInput(updateRoleInputSchema, request.body);
      return setUserRole(prisma, authenticatedUserId(request), id, role);
    });

    app.post('/admin/users/:id/suspension', async (request) =>
      suspendUser(prisma, authenticatedUserId(request), parseInput(idParamSchema, request.params).id),
    );

    app.delete('/admin/users/:id/suspension', async (request) =>
      unsuspendUser(prisma, authenticatedUserId(request), parseInput(idParamSchema, request.params).id),
    );

    app.post('/admin/users/:id/sessions/revoke', async (request) =>
      revokeUserSessions(prisma, authenticatedUserId(request), parseInput(idParamSchema, request.params).id),
    );

    app.get('/admin/overview', async () => getOverview(prisma));

    app.get('/admin/content', async () => getContentOverview(prisma));

    app.get('/admin/content/lessons/:slug', async (request) =>
      getLessonReview(prisma, parseInput(slugParamSchema, request.params).slug),
    );

    app.get('/admin/content/editor', async () => getEditorContext(prisma, contentDir));

    app.get('/admin/content/editor/lessons/:slug', async (request) =>
      getLessonSource(prisma, contentDir, parseInput(slugParamSchema, request.params).slug),
    );

    app.post('/admin/content/editor/export', async (request) =>
      exportLesson(prisma, contentDir, parseInput(lessonExportInputSchema, request.body)),
    );

    app.get('/admin/teams', async (request) => listTeams(prisma, parseInput(adminTeamListQuerySchema, request.query)));

    app.put('/admin/teams/:id', async (request) => {
      const { id } = parseInput(idParamSchema, request.params);
      return updateTeam(prisma, authenticatedUserId(request), id, parseInput(adminUpdateTeamInputSchema, request.body));
    });

    app.get('/admin/regions', async () => listRegions(prisma));

    app.post('/admin/regions', async (request, reply) => {
      const region = await createRegion(
        prisma,
        authenticatedUserId(request),
        parseInput(regionInputSchema, request.body),
      );
      return reply.status(201).send(region);
    });

    app.put('/admin/regions/:id', async (request) => {
      const { id } = parseInput(idParamSchema, request.params);
      return updateRegion(prisma, authenticatedUserId(request), id, parseInput(regionInputSchema, request.body));
    });

    app.delete('/admin/regions/:id', async (request, reply) => {
      await deleteRegion(prisma, authenticatedUserId(request), parseInput(idParamSchema, request.params).id);
      return reply.status(204).send();
    });

    app.get('/admin/audit', async () => ({ entries: await listAuditEntries(prisma, { limit: AUDIT_PAGE }) }));
  };
}
