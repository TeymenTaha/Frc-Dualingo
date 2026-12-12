import { existsSync } from 'node:fs';
import { defineConfig } from 'prisma/config';

// Prisma does not load .env on its own; use Node's built-in loader.
if (existsSync('.env')) process.loadEnvFile('.env');

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'node --env-file-if-exists=.env src/scripts/content.ts import',
  },
  datasource: {
    // Not required for `prisma generate`; migrate/seed commands fail clearly without it.
    url: process.env['DATABASE_URL'] ?? '',
  },
});
