import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const envFile = fileURLToPath(new URL('../apps/api/.env', import.meta.url));
if (existsSync(envFile)) process.loadEnvFile(envFile);

/** The E2E database: E2E_DATABASE_URL, by default the test database's name plus `_e2e`. */
export function e2eDatabaseUrl(): string {
  const explicit = process.env['E2E_DATABASE_URL'];
  if (explicit) return explicit;
  const testUrl = process.env['TEST_DATABASE_URL'];
  if (!testUrl) throw new Error('Set E2E_DATABASE_URL or TEST_DATABASE_URL (see apps/api/.env.example).');
  const url = new URL(testUrl);
  url.pathname = `${url.pathname}_e2e`;
  return url.toString();
}
