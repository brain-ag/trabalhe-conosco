import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';

export type PersistenceClient = PrismaClient;

export function createPersistenceClient(databaseUrl: string): PersistenceClient {
  const adapter = new PrismaPg({ connectionString: databaseUrl });
  return new PrismaClient({ adapter });
}

export async function disconnectPersistenceClient(
  client: PersistenceClient
): Promise<void> {
  await client.$disconnect();
}
