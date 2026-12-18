import type { FastifyInstance, LightMyRequestResponse } from 'fastify';
import { buildApp } from '../app.ts';
import { loadEnv } from '../config/env.ts';
import { createPrismaClient, type PrismaClient } from '../lib/db.ts';
import type { MailMessage } from '../lib/mailer.ts';
import { SESSION_COOKIE } from '../modules/auth/cookies.ts';
import { DEFAULT_AUTH_RATE_LIMITS } from '../modules/auth/routes.ts';

export interface TestContext {
  app: FastifyInstance;
  prisma: PrismaClient;
  /** E-mails the app sent, oldest first; cleared by `reset`. */
  sentMail: MailMessage[];
  /** Removes all user-generated rows; content (tracks, paths, lessons) is kept. */
  reset: () => Promise<void>;
  close: () => Promise<void>;
}

/** `contentDir` points the app at another content folder (default: the repository's content/). */
export function createTestContext(options: { contentDir?: string } = {}): TestContext {
  const databaseUrl = process.env['TEST_DATABASE_URL'];
  if (!databaseUrl) throw new Error('TEST_DATABASE_URL is not set');
  const env = loadEnv({
    NODE_ENV: 'test',
    LOG_LEVEL: 'silent',
    DATABASE_URL: databaseUrl,
    ...(options.contentDir ? { CONTENT_DIR: options.contentDir } : {}),
  });
  const prisma = createPrismaClient(databaseUrl);
  // Registration is limited per IP and every test request comes from the same address;
  // the login limit keeps its production value so its test exercises the real setting.
  const sentMail: MailMessage[] = [];
  const app = buildApp({
    env,
    prisma,
    authRateLimits: { ...DEFAULT_AUTH_RATE_LIMITS, registerPerHour: 1000 },
    mailer: { send: async (message) => void sentMail.push(message) },
  });

  return {
    app,
    prisma,
    sentMail,
    reset: async () => {
      sentMail.length = 0;
      await prisma.$executeRawUnsafe(
        'TRUNCATE TABLE admin_audit_entries, password_reset_tokens, notifications, practice_answers, practice_sessions, exercise_reviews, friendships, user_achievements, user_daily_activity, user_concepts, xp_transactions, user_stats, exercise_answers, lesson_attempts, lesson_completions, sessions, user_tracks, users, teams, regions CASCADE',
      );
    },
    close: async () => {
      await app.close();
      await prisma.$disconnect();
    },
  };
}

/** Extracts the session cookie from a response as a `cookie` request header value. */
export function sessionCookieFrom(response: LightMyRequestResponse): string {
  const cookie = response.cookies.find((entry) => entry.name === SESSION_COOKIE);
  if (!cookie) throw new Error('Response did not set a session cookie');
  return `${SESSION_COOKIE}=${cookie.value}`;
}

export const VALID_REGISTRATION = {
  email: 'ada@example.com',
  username: 'ada',
  password: 'correct horse battery',
  locale: 'tr',
  timezone: 'Europe/Istanbul',
} as const;

/** Registers a user and returns its session cookie header. */
export async function registerUser(
  app: FastifyInstance,
  overrides: Partial<Record<keyof typeof VALID_REGISTRATION, string>> = {},
): Promise<string> {
  const response = await app.inject({
    method: 'POST',
    url: '/api/auth/register',
    payload: { ...VALID_REGISTRATION, ...overrides },
  });
  if (response.statusCode !== 201) throw new Error(`Registration failed: ${response.body}`);
  return sessionCookieFrom(response);
}
