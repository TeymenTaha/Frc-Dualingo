import cookie from '@fastify/cookie';
import Fastify, { type FastifyInstance } from 'fastify';
import type { Env } from './config/env.ts';
import type { PrismaClient } from './lib/db.ts';
import { createMailer, type Mailer } from './lib/mailer.ts';
import { authRoutes, DEFAULT_AUTH_RATE_LIMITS, type AuthRateLimits } from './modules/auth/routes.ts';
import { adminRoutes } from './modules/admin/routes.ts';
import { healthRoutes } from './modules/health/routes.ts';
import { learnRoutes } from './modules/learning/routes.ts';
import { conceptRoutes } from './modules/concepts/routes.ts';
import { gamificationRoutes } from './modules/gamification/routes.ts';
import { notificationRoutes } from './modules/notifications/routes.ts';
import { socialRoutes } from './modules/social/routes.ts';
import { lessonRoutes } from './modules/lessons/routes.ts';
import { practiceRoutes } from './modules/practice/routes.ts';
import { trackRoutes } from './modules/tracks/routes.ts';
import { userRoutes } from './modules/users/routes.ts';
import { createRequireAuth, registerAuthentication } from './plugins/authentication.ts';
import { registerErrorHandling } from './plugins/errorHandler.ts';
import { registerOriginCheck } from './plugins/originCheck.ts';
import {
  DEFAULT_REQUEST_RATE_LIMITS,
  registerRequestRateLimit,
  type RequestRateLimits,
} from './plugins/requestRateLimit.ts';
import { registerSecurityHeaders } from './plugins/securityHeaders.ts';
import { registerMedia, registerWebApp } from './plugins/webApp.ts';
import { DEFAULT_CONTENT_DIR } from './modules/content/contentDir.ts';

export interface AppDependencies {
  env: Env;
  prisma: PrismaClient;
  /** Overridable so tests can create many accounts from one IP. */
  authRateLimits?: AuthRateLimits;
  /** Overridable so E2E runs (many users from one IP) are not throttled. */
  requestRateLimits?: RequestRateLimits;
  /** Overridable so tests can read sent e-mails; by default from the SMTP settings (see createMailer). */
  mailer?: Mailer | null;
}

/** Builds the Fastify application without starting it, so tests can use `app.inject`. */
export function buildApp({
  env,
  prisma,
  authRateLimits = DEFAULT_AUTH_RATE_LIMITS,
  requestRateLimits = DEFAULT_REQUEST_RATE_LIMITS,
  mailer,
}: AppDependencies): FastifyInstance {
  const app = Fastify({
    logger: { level: env.LOG_LEVEL },
    // Locally the API sits behind the Vite dev proxy; in production set TRUST_PROXY to the load balancer.
    trustProxy: env.TRUST_PROXY,
    bodyLimit: 64 * 1024,
  });

  const secureCookies = env.NODE_ENV === 'production';
  const session = { ttlDays: env.SESSION_TTL_DAYS };
  const requireAuth = createRequireAuth(prisma, { ...session, secureCookies });
  const contentDir = env.CONTENT_DIR ?? DEFAULT_CONTENT_DIR;
  const appMailer = mailer === undefined ? createMailer(env, app.log) : mailer;

  registerErrorHandling(app, { webApp: env.WEB_DIST_DIR !== undefined });
  registerSecurityHeaders(app, { hsts: secureCookies });
  registerOriginCheck(app, env.WEB_ORIGIN);
  registerAuthentication(app);
  app.register(cookie);

  app.register(
    async (api) => {
      registerRequestRateLimit(api, requestRateLimits);
      api.register(healthRoutes(prisma));
      api.register(
        authRoutes({
          prisma,
          session,
          secureCookies,
          rateLimits: authRateLimits,
          requireAuth,
          mailer: appMailer,
          webOrigin: env.WEB_ORIGIN,
        }),
      );
      api.register(trackRoutes(prisma));
      api.register(userRoutes(prisma, requireAuth));
      api.register(learnRoutes(prisma, requireAuth));
      api.register(lessonRoutes(prisma, requireAuth));
      api.register(practiceRoutes(prisma, requireAuth));
      api.register(conceptRoutes(prisma, requireAuth));
      api.register(gamificationRoutes(prisma, requireAuth));
      api.register(socialRoutes(prisma, requireAuth));
      api.register(notificationRoutes(prisma, requireAuth));
      api.register(adminRoutes(prisma, requireAuth, contentDir));
    },
    { prefix: '/api' },
  );

  registerMedia(app, contentDir);
  if (env.WEB_DIST_DIR) registerWebApp(app, env.WEB_DIST_DIR);

  return app;
}
