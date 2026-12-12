import type { AchievementListDto } from '@frc/shared';
import type { FastifyPluginAsync } from 'fastify';
import type { PrismaClient } from '../../lib/db.ts';
import { authenticatedUserId, type RequireAuth } from '../../plugins/authentication.ts';
import { getDashboard } from './dashboardService.ts';
import { listAchievements } from './gamificationService.ts';

export function gamificationRoutes(prisma: PrismaClient, requireAuth: RequireAuth): FastifyPluginAsync {
  return async (app) => {
    app.addHook('preHandler', requireAuth);

    app.get('/me/dashboard', async (request) => getDashboard(prisma, authenticatedUserId(request)));

    app.get(
      '/me/achievements',
      async (request): Promise<AchievementListDto> => ({ achievements: await listAchievements(prisma, authenticatedUserId(request)) }),
    );
  };
}
