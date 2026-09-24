import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { errorResponse } from '@/lib/rbac';
import { cartItemSchema } from '@/lib/validations';
import { getOrCreateCart, addToCart, updateCartItem, removeFromCart } from '@/lib/services/cart-service';
import type { CartItemView } from '@/types';

function toView(cart: Awaited<ReturnType<typeof getOrCreateCart>>): { items: CartItemView[] } {
  return {
    items: cart.items.map((i) => ({
      productId: i.productId,
      name: i.product.name,
      slug: i.product.slug,
      image: i.product.images[0] ?? null,
      priceCents: i.product.priceCents,
      quantity: i.quantity,
    })),
  };
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ items: [] });
    const cart = await getOrCreateCart(session.user.id);
    return NextResponse.json(toView(cart));
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Sign in required' }, { status: 401 });

    const body = await req.json();
    const parsed = cartItemSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
    }

    const cart = await addToCart(session.user.id, parsed.data.productId, parsed.data.quantity);
    return NextResponse.json(toView(cart));
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Sign in required' }, { status: 401 });

    const body = await req.json();
    const parsed = cartItemSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
    }

    const cart = await updateCartItem(session.user.id, parsed.data.productId, parsed.data.quantity);
    return NextResponse.json(toView(cart));
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Sign in required' }, { status: 401 });

    const productId = req.nextUrl.searchParams.get('productId');
    if (!productId) return NextResponse.json({ error: 'productId is required' }, { status: 400 });

    const cart = await removeFromCart(session.user.id, productId);
    return NextResponse.json(toView(cart));
  } catch (error) {
    return errorResponse(error);
  }
}
