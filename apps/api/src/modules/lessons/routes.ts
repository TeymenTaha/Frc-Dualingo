import { contentSlugSchema, submitAnswerInputSchema } from '@frc/shared';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import type { PrismaClient } from '../../lib/db.ts';
import { parseInput } from '../../lib/validation.ts';
import { authenticatedUserId, type RequireAuth } from '../../plugins/authentication.ts';
import { startAttempt, submitAnswer } from './lessonService.ts';

const lessonParamsSchema = z.object({ lessonSlug: contentSlugSchema });
const attemptParamsSchema = z.object({ attemptId: z.uuid() });

export function lessonRoutes(prisma: PrismaClient, requireAuth: RequireAuth): FastifyPluginAsync {
  return async (app) => {
    app.addHook('preHandler', requireAuth);

    app.post('/lessons/:lessonSlug/attempts', async (request, reply) => {
      const { lessonSlug } = parseInput(lessonParamsSchema, request.params);
      return reply.code(201).send(await startAttempt(prisma, authenticatedUserId(request), lessonSlug));
    });

    app.post('/attempts/:attemptId/answers', async (request) => {
      const { attemptId } = parseInput(attemptParamsSchema, request.params);
      return submitAnswer(prisma, authenticatedUserId(request), attemptId, parseInput(submitAnswerInputSchema, request.body));
    });
  };
}
