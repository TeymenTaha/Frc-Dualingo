import { buildApp } from './app.ts';
import { loadEnv } from './config/env.ts';
import { createPrismaClient } from './lib/db.ts';

const env = loadEnv();
const prisma = createPrismaClient(env.DATABASE_URL);
const app = buildApp({ env, prisma });
app.addHook('onClose', () => prisma.$disconnect());

try {
  await app.listen({ host: env.API_HOST, port: env.API_PORT });
} catch (error) {
  app.log.error(error);
  process.exit(1);
}

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    void app.close().then(() => process.exit(0));
  });
}
