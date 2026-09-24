import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { redis } from '@/lib/redis';

/** Liveness/readiness probe for orchestrators (Docker healthcheck, k8s, load balancers). */
export async function GET() {
  const checks: Record<string, 'ok' | 'error'> = { database: 'ok', redis: 'ok' };

  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch {
    checks.database = 'error';
  }

  try {
    await redis.ping();
  } catch {
    checks.redis = 'error';
  }

  const healthy = Object.values(checks).every((s) => s === 'ok');
  return NextResponse.json({ status: healthy ? 'healthy' : 'degraded', checks }, { status: healthy ? 200 : 503 });
}
