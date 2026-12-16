/**
 * Starts the API for the E2E run against its own database (E2E_DATABASE_URL, by default the
 * test database's name plus `_e2e`): migrates it, imports the fixture content, removes the users
 * of earlier runs, then starts the server on E2E_API_PORT with a high registration limit.
 */
import pg from 'pg';
import { buildApp } from '../apps/api/src/app.ts';
import { loadEnv } from '../apps/api/src/config/env.ts';
import { createPrismaClient } from '../apps/api/src/lib/db.ts';
import { DEFAULT_AUTH_RATE_LIMITS } from '../apps/api/src/modules/auth/routes.ts';
import setupTestDatabase from '../apps/api/src/test/globalSetup.ts';
import { e2eDatabaseUrl } from './database.ts';

const databaseUrl = e2eDatabaseUrl();
process.env['TEST_DATABASE_URL'] = databaseUrl;
await setupTestDatabase();

const client = new pg.Client({ connectionString: databaseUrl });
await client.connect();
try {
  // Every user-owned table cascades from users; teams and regions are created by E2E users only.
  await client.query('TRUNCATE users, teams, regions CASCADE');
} finally {
  await client.end();
}

const env = loadEnv({
  ...process.env,
  NODE_ENV: 'test',
  DATABASE_URL: databaseUrl,
  API_PORT: process.env['E2E_API_PORT'] ?? '3100',
  WEB_ORIGIN: process.env['E2E_WEB_ORIGIN'] ?? 'http://localhost:5174',
  LOG_LEVEL: 'warn',
});
const prisma = createPrismaClient(databaseUrl);
// Every test registers fresh users from one address; lift only that limit.
const app = buildApp({
  env,
  prisma,
  authRateLimits: { ...DEFAULT_AUTH_RATE_LIMITS, registerPerHour: 1000 },
  // All browsers of the run share one IP.
  requestRateLimits: { perIpPerMinute: 100_000, perSessionPerMinute: 100_000 },
});
app.addHook('onClose', () => prisma.$disconnect());
await app.listen({ host: env.API_HOST, port: env.API_PORT });

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => void app.close().then(() => process.exit(0)));
}
