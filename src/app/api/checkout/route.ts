import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { errorResponse } from '@/lib/rbac';
import { checkoutSchema } from '@/lib/validations';
import { createOrderFromCart } from '@/lib/services/order-service';
import { rateLimit } from '@/lib/redis';

/** POST /api/checkout — creates an Order + Stripe PaymentIntent from the user's cart. */
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Sign in required' }, { status: 401 });

    const { allowed } = await rateLimit(`checkout:${session.user.id}`, 10, 60);
    if (!allowed) {
      return NextResponse.json({ error: 'Too many checkout attempts' }, { status: 429 });
    }

    const body = await req.json();
    const parsed = checkoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
    }

    const { order, clientSecret } = await createOrderFromCart(
      session.user.id,
      parsed.data.shippingAddress,
    );

    return NextResponse.json({
      orderId: order.id,
      orderNumber: order.orderNumber,
      totalCents: order.totalCents,
      clientSecret,
    });
  } catch (error) {
    return errorResponse(error);
  }
}
