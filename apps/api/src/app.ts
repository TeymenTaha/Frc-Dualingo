import cookie from '@fastify/cookie';
import Fastify, { type FastifyInstance } from 'fastify';
import type { Env } from './config/env.ts';
import type { PrismaClient } from './lib/db.ts';
import { authRoutes, DEFAULT_AUTH_RATE_LIMITS, type AuthRateLimits } from './modules/auth/routes.ts';
import { adminRoutes } from './modules/admin/routes.ts';
import { healthRoutes } from './modules/health/routes.ts';
import { learnRoutes } from './modules/learning/routes.ts';
import { conceptRoutes } from './modules/concepts/routes.ts';
import { gamificationRoutes } from './modules/gamification/routes.ts';
import { notificationRoutes } from './modules/notifications/routes.ts';
import { socialRoutes } from './modules/social/routes.ts';
import { lessonRoutes } from './modules/lessons/routes.ts';
import { trackRoutes } from './modules/tracks/routes.ts';
import { userRoutes } from './modules/users/routes.ts';
import { createRequireAuth, registerAuthentication } from './plugins/authentication.ts';
import { registerErrorHandling } from './plugins/errorHandler.ts';
import { registerOriginCheck } from './plugins/originCheck.ts';

export interface AppDependencies {
  env: Env;
  prisma: PrismaClient;
  /** Overridable so tests can create many accounts from one IP. */
  authRateLimits?: AuthRateLimits;
}

/** Builds the Fastify application without starting it, so tests can use `app.inject`. */
export function buildApp({ env, prisma, authRateLimits = DEFAULT_AUTH_RATE_LIMITS }: AppDependencies): FastifyInstance {
  const app = Fastify({
    logger: { level: env.LOG_LEVEL },
    // Locally the API sits behind the Vite dev proxy; in production set TRUST_PROXY to the load balancer.
    trustProxy: env.TRUST_PROXY,
    bodyLimit: 64 * 1024,
  });

  const secureCookies = env.NODE_ENV === 'production';
  const session = { ttlDays: env.SESSION_TTL_DAYS };
  const requireAuth = createRequireAuth(prisma, { ...session, secureCookies });

  registerErrorHandling(app);
  registerOriginCheck(app, env.WEB_ORIGIN);
  registerAuthentication(app);
  app.register(cookie);

  app.register(
    async (api) => {
      api.register(healthRoutes);
      api.register(authRoutes({ prisma, session, secureCookies, rateLimits: authRateLimits, requireAuth }));
      api.register(trackRoutes(prisma));
      api.register(userRoutes(prisma, requireAuth));
      api.register(learnRoutes(prisma, requireAuth));
      api.register(lessonRoutes(prisma, requireAuth));
      api.register(conceptRoutes(prisma, requireAuth));
      api.register(gamificationRoutes(prisma, requireAuth));
      api.register(socialRoutes(prisma, requireAuth));
      api.register(notificationRoutes(prisma, requireAuth));
      api.register(adminRoutes(prisma, requireAuth));
    },
    { prefix: '/api' },
  );

  return app;
}
