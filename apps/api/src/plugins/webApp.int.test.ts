import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { buildApp } from '../app.ts';
import { loadEnv } from '../config/env.ts';
import { createPrismaClient } from '../lib/db.ts';

const distDir = mkdtempSync(join(tmpdir(), 'frc-web-dist-'));
mkdirSync(join(distDir, 'assets'));
writeFileSync(join(distDir, 'index.html'), '<!doctype html><div id="root"></div>');
writeFileSync(join(distDir, 'assets', 'index-abc123.js'), 'console.log(1);');
writeFileSync(join(distDir, 'favicon.svg'), '<svg xmlns="http://www.w3.org/2000/svg"/>');
// A content folder with one media file.
mkdirSync(join(distDir, 'content', 'media'), { recursive: true });
writeFileSync(join(distDir, 'content', 'media', 'battery.svg'), '<svg xmlns="http://www.w3.org/2000/svg"/>');

const databaseUrl = process.env['TEST_DATABASE_URL'] ?? '';
const prisma = createPrismaClient(databaseUrl);
const app = buildApp({
  env: loadEnv({
    NODE_ENV: 'test',
    LOG_LEVEL: 'silent',
    DATABASE_URL: databaseUrl,
    WEB_DIST_DIR: distDir,
    CONTENT_DIR: join(distDir, 'content'),
  }),
  prisma,
});
afterAll(async () => {
  await app.close();
  await prisma.$disconnect();
  rmSync(distDir, { recursive: true });
});

describe('serving the web app', () => {
  it('serves hashed assets as immutable and other files with revalidation', async () => {
    const asset = await app.inject({ method: 'GET', url: '/assets/index-abc123.js' });
    expect(asset.statusCode).toBe(200);
    expect(asset.headers['cache-control']).toBe('public, max-age=31536000, immutable');
    expect(asset.headers['x-content-type-options']).toBe('nosniff');

    const favicon = await app.inject({ method: 'GET', url: '/favicon.svg' });
    expect(favicon.headers['cache-control']).toBe('no-cache');
  });

  it('serves content media for a year (URLs are versioned by content hash)', async () => {
    const image = await app.inject({ method: 'GET', url: '/media/battery.svg?v=abc123' });
    expect(image.statusCode).toBe(200);
    expect(image.headers['content-type']).toMatch(/^image\/svg\+xml/);
    expect(image.headers['cache-control']).toBe('public, max-age=31536000, immutable');
    expect(image.headers['content-security-policy']).toContain("script-src 'self'");
    expect((await app.inject({ method: 'GET', url: '/media/missing.svg' })).statusCode).toBe(404);
    expect((await app.inject({ method: 'GET', url: '/media/..%2f..%2fpackage.json' })).statusCode).toBe(404);
  });

  it('answers client-side routes with index.html', async () => {
    for (const url of ['/', '/learn/software', '/admin/users?q=ada']) {
      const page = await app.inject({ method: 'GET', url });
      expect(page.statusCode, url).toBe(200);
      expect(page.headers['content-type']).toMatch(/^text\/html/);
      expect(page.headers['cache-control']).toBe('no-cache');
      expect(page.headers['content-security-policy']).toContain("script-src 'self'");
    }
  });

  it('keeps API and missing-file 404s as real errors', async () => {
    const api = await app.inject({ method: 'GET', url: '/api/nope' });
    expect(api.statusCode).toBe(404);
    expect(api.json().error.code).toBe('NOT_FOUND');
    expect((await app.inject({ method: 'GET', url: '/assets/old-chunk.js' })).statusCode).toBe(404);
    expect((await app.inject({ method: 'POST', url: '/learn' })).statusCode).toBe(404);
  });
});
