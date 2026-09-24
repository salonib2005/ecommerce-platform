import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireAuth, errorResponse } from '@/lib/rbac';
import { invalidate } from '@/lib/redis';
import { createProductSchema } from '@/lib/validations';

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const product = await prisma.product.findUnique({
      where: { id: params.id },
      include: { category: true, inventory: true },
    });
    if (!product) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    return NextResponse.json({ product });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    await requireAuth('STAFF');
    const body = await req.json();
    const parsed = createProductSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
    }

    const { quantityAvailable, ...productFields } = parsed.data;
    const product = await prisma.product.update({
      where: { id: params.id },
      data: {
        ...productFields,
        ...(quantityAvailable !== undefined
          ? { inventory: { update: { quantityAvailable } } }
          : {}),
      },
      include: { inventory: true },
    });

    await invalidate('products:list:*');
    await invalidate(`products:slug:${product.slug}`);
    return NextResponse.json({ product });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    await requireAuth('ADMIN');
    await prisma.product.update({ where: { id: params.id }, data: { isActive: false } });
    await invalidate('products:list:*');
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    return errorResponse(error);
  }
}
