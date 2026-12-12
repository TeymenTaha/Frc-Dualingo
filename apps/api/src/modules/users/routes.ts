import {
  onboardingInputSchema,
  setActiveTrackInputSchema,
  updateSettingsInputSchema,
  updateTeamInputSchema,
  updateTracksInputSchema,
  usernameSchema,
} from '@frc/shared';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import type { PrismaClient } from '../../lib/db.ts';
import { parseInput } from '../../lib/validation.ts';
import { authenticatedUserId, type RequireAuth } from '../../plugins/authentication.ts';
import {
  completeOnboarding,
  getMe,
  getPublicProfile,
  setActiveTrack,
  updateSettings,
  updateTeam,
  updateTracks,
} from './userService.ts';

const usernameParamsSchema = z.object({ username: usernameSchema });

export function userRoutes(prisma: PrismaClient, requireAuth: RequireAuth): FastifyPluginAsync {
  return async (app) => {
    // Every user route requires a signed-in user.
    app.addHook('preHandler', requireAuth);

    app.get('/me', async (request) => getMe(prisma, authenticatedUserId(request)));

    app.put('/me/onboarding', async (request) =>
      completeOnboarding(prisma, authenticatedUserId(request), parseInput(onboardingInputSchema, request.body)),
    );

    app.put('/me/tracks', async (request) =>
      updateTracks(prisma, authenticatedUserId(request), parseInput(updateTracksInputSchema, request.body)),
    );

    app.put('/me/active-track', async (request) =>
      setActiveTrack(prisma, authenticatedUserId(request), parseInput(setActiveTrackInputSchema, request.body)),
    );

    app.put('/me/team', async (request) =>
      updateTeam(prisma, authenticatedUserId(request), parseInput(updateTeamInputSchema, request.body)),
    );

    app.patch('/me/settings', async (request) =>
      updateSettings(prisma, authenticatedUserId(request), parseInput(updateSettingsInputSchema, request.body)),
    );

    app.get('/users/:username', async (request) => {
      const { username } = parseInput(usernameParamsSchema, request.params);
      return getPublicProfile(prisma, authenticatedUserId(request), username);
    });
  };
}
