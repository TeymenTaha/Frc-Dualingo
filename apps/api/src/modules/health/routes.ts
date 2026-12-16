import type { FastifyPluginAsync } from 'fastify';
import type { PrismaClient } from '../../lib/db.ts';

/**
 * Readiness probe for the container health check and external uptime monitors: healthy only when
 * the database answers, so a monitor also notices a database outage.
 */
export function healthRoutes(prisma: PrismaClient): FastifyPluginAsync {
  return async (app) => {
    app.get('/health', async (request, reply) => {
      try {
        await prisma.$queryRaw`SELECT 1`;
        return { status: 'ok' as const };
      } catch (error) {
        request.log.error({ err: error }, 'health check: database unreachable');
        return reply.status(503).send({ status: 'unavailable' as const });
      }
    });
  };
}
