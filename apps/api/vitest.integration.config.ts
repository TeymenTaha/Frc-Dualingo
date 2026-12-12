import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineProject } from 'vitest/config';

const envFile = fileURLToPath(new URL('.env', import.meta.url));
if (existsSync(envFile)) process.loadEnvFile(envFile);

/** Integration tests run against a real PostgreSQL database (TEST_DATABASE_URL). */
export default defineProject({
  test: {
    name: 'api-integration',
    environment: 'node',
    include: ['src/**/*.int.test.ts'],
    globalSetup: ['src/test/globalSetup.ts'],
    // Files share one database, so they must not run concurrently.
    fileParallelism: false,
    env: { TEST_DATABASE_URL: process.env['TEST_DATABASE_URL'] ?? '' },
  },
});
