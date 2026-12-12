/**
 * Starts the API for the E2E run against its own database (E2E_DATABASE_URL, by default the
 * test database's name plus `_e2e`): migrates it, imports the fixture content, removes the users
 * of earlier runs, then starts the server on E2E_API_PORT with a high registration limit.
 */
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { buildApp } from '../apps/api/src/app.ts';
import { loadEnv } from '../apps/api/src/config/env.ts';
import { createPrismaClient } from '../apps/api/src/lib/db.ts';
import { DEFAULT_AUTH_RATE_LIMITS } from '../apps/api/src/modules/auth/routes.ts';
import setupTestDatabase from '../apps/api/src/test/globalSetup.ts';

const envFile = fileURLToPath(new URL('../apps/api/.env', import.meta.url));
if (existsSync(envFile)) process.loadEnvFile(envFile);

function e2eDatabaseUrl(): string {
  const explicit = process.env['E2E_DATABASE_URL'];
  if (explicit) return explicit;
  const testUrl = process.env['TEST_DATABASE_URL'];
  if (!testUrl) throw new Error('Set E2E_DATABASE_URL or TEST_DATABASE_URL (see apps/api/.env.example).');
  const url = new URL(testUrl);
  url.pathname = `${url.pathname}_e2e`;
  return url.toString();
}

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
const app = buildApp({ env, prisma, authRateLimits: { ...DEFAULT_AUTH_RATE_LIMITS, registerPerHour: 1000 } });
app.addHook('onClose', () => prisma.$disconnect());
await app.listen({ host: env.API_HOST, port: env.API_PORT });

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => void app.close().then(() => process.exit(0)));
}
