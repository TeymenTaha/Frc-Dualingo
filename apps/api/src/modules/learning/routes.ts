import { contentSlugSchema } from '@frc/shared';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import type { PrismaClient } from '../../lib/db.ts';
import { parseInput } from '../../lib/validation.ts';
import { authenticatedUserId, type RequireAuth } from '../../plugins/authentication.ts';
import { getLearnTrack, getPathDetail } from './learnService.ts';

const trackParamsSchema = z.object({ trackSlug: contentSlugSchema });
const pathParamsSchema = z.object({ pathSlug: contentSlugSchema });

export function learnRoutes(prisma: PrismaClient, requireAuth: RequireAuth): FastifyPluginAsync {
  return async (app) => {
    app.addHook('preHandler', requireAuth);

    app.get('/learn/tracks/:trackSlug', async (request) => {
      const { trackSlug } = parseInput(trackParamsSchema, request.params);
      return getLearnTrack(prisma, authenticatedUserId(request), trackSlug);
    });

    app.get('/learn/paths/:pathSlug', async (request) => {
      const { pathSlug } = parseInput(pathParamsSchema, request.params);
      return getPathDetail(prisma, authenticatedUserId(request), pathSlug);
    });
  };
}
