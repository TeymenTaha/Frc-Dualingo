import type { FastifyPluginAsync } from 'fastify';
import type { Db } from '../../lib/db.ts';
import { listTracks } from './trackService.ts';

export function trackRoutes(db: Db): FastifyPluginAsync {
  return async (app) => {
    app.get('/tracks', async () => listTracks(db));
  };
}
