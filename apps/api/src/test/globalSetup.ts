import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { createPrismaClient } from '../lib/db.ts';
import { importContent } from '../modules/content/importContent.ts';
import { resolveContent } from '../modules/content/resolveContent.ts';
import { contentFixture } from './fixtures/content.ts';

const apiRoot = fileURLToPath(new URL('../..', import.meta.url));

/** Creates the test database if needed, applies migrations and imports the fixture content. */
export default async function setup(): Promise<void> {
  const url = process.env['TEST_DATABASE_URL'];
  if (!url) {
    throw new Error('TEST_DATABASE_URL is not set. Add it to apps/api/.env (see .env.example).');
  }

  const databaseName = new URL(url).pathname.slice(1);
  const adminUrl = new URL(url);
  adminUrl.pathname = '/postgres';
  const admin = new pg.Client({ connectionString: adminUrl.toString() });
  await admin.connect();
  try {
    const exists = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [databaseName]);
    if (exists.rowCount === 0) await admin.query(`CREATE DATABASE "${databaseName.replaceAll('"', '""')}"`);
  } finally {
    await admin.end();
  }

  execFileSync('npx', ['prisma', 'migrate', 'deploy'], {
    cwd: apiRoot,
    env: { ...process.env, DATABASE_URL: url },
    stdio: 'pipe',
  });

  const prisma = createPrismaClient(url);
  try {
    await importContent(prisma, resolveContent(contentFixture()));
  } finally {
    await prisma.$disconnect();
  }
}
