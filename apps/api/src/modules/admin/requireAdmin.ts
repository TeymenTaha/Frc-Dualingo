import type { FastifyRequest } from 'fastify';
import type { Db } from '../../lib/db.ts';
import { AppError } from '../../lib/errors.ts';
import { authenticatedUserId } from '../../plugins/authentication.ts';

/**
 * preHandler for admin routes; runs after `requireAuth`. The role is read from the database on
 * every request, so a demoted admin loses access immediately.
 */
export function createRequireAdmin(db: Db) {
  return async (request: FastifyRequest): Promise<void> => {
    const user = await db.user.findUnique({ where: { id: authenticatedUserId(request) }, select: { role: true } });
    if (user?.role !== 'ADMIN') throw new AppError('FORBIDDEN', 'Admin role required');
  };
}
