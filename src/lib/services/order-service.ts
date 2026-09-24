import { prisma } from '@/lib/db';
import { ApiError } from '@/lib/rbac';
import { stripe } from '@/lib/stripe';
import { generateOrderNumber } from '@/lib/utils';
import { reserveStock, releaseStock, commitStock } from '@/lib/services/inventory-service';
import type { AddressInput } from '@/lib/validations';

const TAX_RATE = 0.08;
const FLAT_SHIPPING_CENTS = 500;
const FREE_SHIPPING_THRESHOLD_CENTS = 7500;

/**
 * Creates an Order in PENDING state, reserves inventory, and creates a Stripe
 * PaymentIntent — all inside a single DB transaction so a failed reservation
 * never leaves an orphaned order.
 */
export async function createOrderFromCart(userId: string, shippingAddress: AddressInput) {
  const cart = await prisma.cart.findUnique({
    where: { userId },
    include: { items: { include: { product: true } } },
  });

  if (!cart || cart.items.length === 0) {
    throw new ApiError(400, 'Cart is empty');
  }

  const subtotalCents = cart.items.reduce(
    (sum, item) => sum + item.product.priceCents * item.quantity,
    0,
  );
  const taxCents = Math.round(subtotalCents * TAX_RATE);
  const shippingCents = subtotalCents >= FREE_SHIPPING_THRESHOLD_CENTS ? 0 : FLAT_SHIPPING_CENTS;
  const totalCents = subtotalCents + taxCents + shippingCents;

  const order = await prisma.$transaction(async (tx) => {
    await reserveStock(
      tx,
      cart.items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
    );

    const created = await tx.order.create({
      data: {
        orderNumber: generateOrderNumber(),
        userId,
        status: 'PENDING',
        paymentStatus: 'UNPAID',
        subtotalCents,
        taxCents,
        shippingCents,
        totalCents,
        shippingAddress: shippingAddress as unknown as object,
        items: {
          create: cart.items.map((i) => ({
            productId: i.productId,
            quantity: i.quantity,
            unitPriceCents: i.product.priceCents,
          })),
        },
      },
      include: { items: true },
    });

    return created;
  });

  try {
    const paymentIntent = await stripe.paymentIntents.create({
      amount: totalCents,
      currency: 'usd',
      metadata: { orderId: order.id, orderNumber: order.orderNumber },
      automatic_payment_methods: { enabled: true },
    });

    await prisma.order.update({
      where: { id: order.id },
      data: { stripePaymentIntentId: paymentIntent.id },
    });

    return { order, clientSecret: paymentIntent.client_secret };
  } catch (err) {
    // Stripe failed — release the reservation and mark the order cancelled.
    await prisma.$transaction(async (tx) => {
      await releaseStock(
        tx,
        order.items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
      );
      await tx.order.update({ where: { id: order.id }, data: { status: 'CANCELLED' } });
    });
    throw new ApiError(502, 'Payment provider error, please try again');
  }
}

/** Called from the Stripe webhook once payment succeeds. */
export async function markOrderPaid(paymentIntentId: string) {
  const order = await prisma.order.findUnique({
    where: { stripePaymentIntentId: paymentIntentId },
    include: { items: true },
  });
  if (!order) return;

  await prisma.$transaction(async (tx) => {
    await commitStock(
      tx,
      order.items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
    );
    await tx.order.update({
      where: { id: order.id },
      data: { status: 'PAID', paymentStatus: 'PAID' },
    });
    await tx.cart.deleteMany({ where: { userId: order.userId } });
  });
}

/** Called from the Stripe webhook if payment fails. */
export async function markOrderFailed(paymentIntentId: string) {
  const order = await prisma.order.findUnique({
    where: { stripePaymentIntentId: paymentIntentId },
    include: { items: true },
  });
  if (!order) return;

  await prisma.$transaction(async (tx) => {
    await releaseStock(
      tx,
      order.items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
    );
    await tx.order.update({
      where: { id: order.id },
      data: { status: 'CANCELLED', paymentStatus: 'FAILED' },
    });
  });
}

export async function listOrdersForUser(userId: string) {
  return prisma.order.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    include: { items: { include: { product: true } } },
  });
}

export async function getOrderById(orderId: string, userId: string, isAdmin: boolean) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: { include: { product: true } }, user: true },
  });
  if (!order) throw new ApiError(404, 'Order not found');
  if (!isAdmin && order.userId !== userId) throw new ApiError(403, 'Forbidden');
  return order;
}
