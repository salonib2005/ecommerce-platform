import { beforeAll, afterAll } from 'vitest';
import { prisma } from '@/lib/db';
import { redis } from '@/lib/redis';

beforeAll(async () => {
  // Assumes docker-compose test services are running (see README: `npm run test:integration`).
  await prisma.$connect();
});

afterAll(async () => {
  await prisma.$disconnect();
  redis.disconnect();
});
