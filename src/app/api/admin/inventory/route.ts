import { NextResponse } from 'next/server';
import { requireAuth, errorResponse } from '@/lib/rbac';
import { getLowStockProducts } from '@/lib/services/inventory-service';

/** GET /api/admin/inventory — low-stock alert feed for staff/admin. */
export async function GET() {
  try {
    await requireAuth('STAFF');
    const lowStock = await getLowStockProducts();
    return NextResponse.json({ lowStock });
  } catch (error) {
    return errorResponse(error);
  }
}
