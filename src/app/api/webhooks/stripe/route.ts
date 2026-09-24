import { NextRequest, NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe';
import { markOrderPaid, markOrderFailed } from '@/lib/services/order-service';
import { logger } from '@/lib/logger';
import type Stripe from 'stripe';

/**
 * Stripe webhook — verifies the signature before trusting the payload,
 * then reconciles order/inventory state based on the payment outcome.
 */
export async function POST(req: NextRequest) {
  const body = await req.text();
  const signature = req.headers.get('stripe-signature');

  if (!signature) {
    return NextResponse.json({ error: 'Missing signature' }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET || '',
    );
  } catch (err) {
    logger.warn({ err }, 'stripe webhook signature verification failed');
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  }

  switch (event.type) {
    case 'payment_intent.succeeded': {
      const intent = event.data.object as Stripe.PaymentIntent;
      await markOrderPaid(intent.id);
      break;
    }
    case 'payment_intent.payment_failed': {
      const intent = event.data.object as Stripe.PaymentIntent;
      await markOrderFailed(intent.id);
      break;
    }
    default:
      logger.info({ type: event.type }, 'unhandled stripe event');
  }

  return NextResponse.json({ received: true });
}
