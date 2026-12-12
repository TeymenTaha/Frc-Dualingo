import { loadEnv } from '../src/config/env.ts';
import { createPrismaClient } from '../src/lib/db.ts';
import { seedTracks } from '../src/modules/tracks/trackSeed.ts';

const prisma = createPrismaClient(loadEnv().DATABASE_URL);
try {
  await seedTracks(prisma);
  console.log('Seeded tracks.');
} finally {
  await prisma.$disconnect();
}
