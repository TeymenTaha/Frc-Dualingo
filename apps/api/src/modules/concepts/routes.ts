import { contentSlugSchema } from '@frc/shared';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import type { PrismaClient } from '../../lib/db.ts';
import { parseInput } from '../../lib/validation.ts';
import { authenticatedUserId, type RequireAuth } from '../../plugins/authentication.ts';
import { getConcept, listMyConcepts, setConceptLearned } from './conceptService.ts';

const conceptParamsSchema = z.object({ conceptSlug: contentSlugSchema });

export function conceptRoutes(prisma: PrismaClient, requireAuth: RequireAuth): FastifyPluginAsync {
  return async (app) => {
    app.addHook('preHandler', requireAuth);

    app.get('/concepts/:conceptSlug', async (request) => {
      const { conceptSlug } = parseInput(conceptParamsSchema, request.params);
      return getConcept(prisma, authenticatedUserId(request), conceptSlug);
    });

    app.get('/me/concepts', async (request) => listMyConcepts(prisma, authenticatedUserId(request)));

    app.put('/me/concepts/:conceptSlug', async (request) => {
      const { conceptSlug } = parseInput(conceptParamsSchema, request.params);
      return setConceptLearned(prisma, authenticatedUserId(request), conceptSlug, true);
    });

    app.delete('/me/concepts/:conceptSlug', async (request) => {
      const { conceptSlug } = parseInput(conceptParamsSchema, request.params);
      return setConceptLearned(prisma, authenticatedUserId(request), conceptSlug, false);
    });
  };
}
