import { friendRequestInputSchema, leaderboardQuerySchema, usernameSchema, userSearchQuerySchema } from '@frc/shared';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import type { PrismaClient } from '../../lib/db.ts';
import { parseInput } from '../../lib/validation.ts';
import { authenticatedUserId, type RequireAuth } from '../../plugins/authentication.ts';
import { acceptFriendRequest, listFriends, removeFriendship, searchUsers, sendFriendRequest } from './friendService.ts';
import { getLeaderboard } from './leaderboardService.ts';

const usernameParamsSchema = z.object({ username: usernameSchema });

export function socialRoutes(prisma: PrismaClient, requireAuth: RequireAuth): FastifyPluginAsync {
  return async (app) => {
    app.addHook('preHandler', requireAuth);

    app.get('/me/friends', async (request) => listFriends(prisma, authenticatedUserId(request)));

    app.post('/me/friends/requests', async (request) => {
      const { username } = parseInput(friendRequestInputSchema, request.body);
      return sendFriendRequest(prisma, authenticatedUserId(request), username);
    });

    app.post('/me/friends/requests/:username/accept', async (request) => {
      const { username } = parseInput(usernameParamsSchema, request.params);
      return acceptFriendRequest(prisma, authenticatedUserId(request), username);
    });

    app.delete('/me/friends/:username', async (request, reply) => {
      const { username } = parseInput(usernameParamsSchema, request.params);
      await removeFriendship(prisma, authenticatedUserId(request), username);
      return reply.status(204).send();
    });

    app.get('/users', async (request) => {
      const { q } = parseInput(userSearchQuerySchema, request.query);
      return searchUsers(prisma, authenticatedUserId(request), q);
    });

    app.get('/leaderboards', async (request) => {
      const { scope, week } = parseInput(leaderboardQuerySchema, request.query);
      return getLeaderboard(prisma, authenticatedUserId(request), scope, week);
    });
  };
}
