import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireAuth, errorResponse } from '@/lib/rbac';

/** GET /api/admin/products — all products including inactive ones, for the admin dashboard. */
export async function GET() {
  try {
    await requireAuth('STAFF');
    const products = await prisma.product.findMany({
      include: { category: true, inventory: true },
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json({ products });
  } catch (error) {
    return errorResponse(error);
  }
}
