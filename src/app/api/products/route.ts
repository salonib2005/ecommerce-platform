import { NextRequest, NextResponse } from 'next/server';
import { productQuerySchema, createProductSchema } from '@/lib/validations';
import { listProducts, createProduct } from '@/lib/services/product-service';
import { requireAuth, errorResponse } from '@/lib/rbac';

/**
 * GET /api/products — public, cursor-paginated, filterable, cached in Redis.
 * Query params: q, category, minPrice, maxPrice, sort, cursor, limit
 */
export async function GET(req: NextRequest) {
  try {
    const params = Object.fromEntries(req.nextUrl.searchParams);
    const parsed = productQuerySchema.safeParse(params);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid query parameters' }, { status: 400 });
    }
    const result = await listProducts(parsed.data);
    return NextResponse.json(result);
  } catch (error) {
    return errorResponse(error);
  }
}

/** POST /api/products — ADMIN/STAFF only. */
export async function POST(req: NextRequest) {
  try {
    await requireAuth('STAFF');
    const body = await req.json();
    const parsed = createProductSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
    }
    const product = await createProduct(parsed.data);
    return NextResponse.json({ product }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
