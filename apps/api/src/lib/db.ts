import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient, type Prisma } from '../generated/prisma/client.ts';

export function createPrismaClient(databaseUrl: string): PrismaClient {
  return new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }) });
}

/** A Prisma client or an interactive transaction client; services accept either. */
export type Db = PrismaClient | Prisma.TransactionClient;

export type { PrismaClient };
