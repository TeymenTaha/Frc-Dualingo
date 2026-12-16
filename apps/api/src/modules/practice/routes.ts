import {
  idParamSchema,
  practiceSummaryQuerySchema,
  startPracticeInputSchema,
  submitPracticeAnswerInputSchema,
} from '@frc/shared';
import type { FastifyPluginAsync } from 'fastify';
import type { PrismaClient } from '../../lib/db.ts';
import { parseInput } from '../../lib/validation.ts';
import { authenticatedUserId, type RequireAuth } from '../../plugins/authentication.ts';
import { getPracticeSummary, startPractice, submitPracticeAnswer } from './practiceService.ts';

export function practiceRoutes(prisma: PrismaClient, requireAuth: RequireAuth): FastifyPluginAsync {
  return async (app) => {
    app.addHook('onRequest', requireAuth);

    app.get('/me/practice', async (request) => {
      const { track } = parseInput(practiceSummaryQuerySchema, request.query);
      return getPracticeSummary(prisma, authenticatedUserId(request), track);
    });

    app.post('/practice/sessions', async (request, reply) => {
      const session = await startPractice(
        prisma,
        authenticatedUserId(request),
        parseInput(startPracticeInputSchema, request.body),
      );
      return reply.status(201).send(session);
    });

    app.post('/practice/sessions/:id/answers', async (request) => {
      const { id } = parseInput(idParamSchema, request.params);
      return submitPracticeAnswer(
        prisma,
        authenticatedUserId(request),
        id,
        parseInput(submitPracticeAnswerInputSchema, request.body),
      );
    });
  };
}
