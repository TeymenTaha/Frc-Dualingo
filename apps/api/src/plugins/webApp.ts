import { extname, resolve } from 'node:path';
import fastifyStatic from '@fastify/static';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { MEDIA_URL_PREFIX } from '../modules/content/media.ts';

/**
 * Serves the built web app (apps/web/dist) from the API's origin in production, so the session
 * cookie stays same-origin. Hashed files under /assets/ are cached for a year; everything else
 * (index.html, favicon) is revalidated on each visit so a release shows up at once.
 */
export function registerWebApp(app: FastifyInstance, distDir: string): void {
  app.register(fastifyStatic, {
    // Relative paths are taken from the working directory.
    root: resolve(distDir),
    // Only real files get routes; other paths fall through to the SPA fallback below.
    wildcard: false,
    index: false,
    setHeaders: (reply, path) => {
      const immutable = path.includes('/assets/');
      reply.header('cache-control', immutable ? 'public, max-age=31536000, immutable' : 'no-cache');
    },
  });
}

/**
 * Serves `content/media/` under /media/. Lessons link to files with a `?v=<content hash>`
 * query, so a changed file gets a new URL and every version can be cached for a year.
 */
export function registerMedia(app: FastifyInstance, contentDir: string): void {
  app.register(fastifyStatic, {
    root: resolve(contentDir, 'media'),
    prefix: MEDIA_URL_PREFIX,
    wildcard: false,
    index: false,
    // Only the web app's plugin instance decorates `reply.sendFile`.
    decorateReply: false,
    setHeaders: (reply) => {
      reply.header('cache-control', 'public, max-age=31536000, immutable');
    },
  });
}

/**
 * Client-side routes (/learn/software, /admin/users, ...) get index.html. API paths and missing
 * files (anything with an extension, such as an old /assets chunk) stay real 404s.
 */
export function isWebAppRoute(request: FastifyRequest): boolean {
  if (request.method !== 'GET' && request.method !== 'HEAD') return false;
  const path = request.url.split('?')[0] ?? '';
  return !path.startsWith('/api/') && path !== '/api' && !path.startsWith(MEDIA_URL_PREFIX) && extname(path) === '';
}

export function sendWebApp(reply: FastifyReply) {
  return reply.header('cache-control', 'no-cache').sendFile('index.html');
}
