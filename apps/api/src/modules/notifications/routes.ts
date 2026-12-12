import type { FastifyPluginAsync } from 'fastify';
import type { PrismaClient } from '../../lib/db.ts';
import { authenticatedUserId, type RequireAuth } from '../../plugins/authentication.ts';
import { listNotifications, markAllNotificationsRead, unreadNotificationCount } from './notificationService.ts';

export function notificationRoutes(prisma: PrismaClient, requireAuth: RequireAuth): FastifyPluginAsync {
  return async (app) => {
    app.addHook('preHandler', requireAuth);

    app.get('/me/notifications', async (request) => listNotifications(prisma, authenticatedUserId(request)));

    app.get('/me/notifications/unread-count', async (request) => ({
      unread: await unreadNotificationCount(prisma, authenticatedUserId(request)),
    }));

    app.post('/me/notifications/read', async (request, reply) => {
      await markAllNotificationsRead(prisma, authenticatedUserId(request));
      return reply.status(204).send();
    });
  };
}
