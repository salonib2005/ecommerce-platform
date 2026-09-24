'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { loadStripe } from '@stripe/stripe-js';
import {
  Elements,
  PaymentElement,
  useElements,
  useStripe,
} from '@stripe/react-stripe-js';
import { checkoutSchema, type CheckoutInput } from '@/lib/validations';
import { apiFetch, ApiClientError } from '@/lib/api-client';
import { useCart } from '@/hooks/useCart';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { formatMoney } from '@/lib/utils';
import { EmptyState } from '@/components/ui/empty-state';

const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || '');

interface CheckoutResponse {
  orderId: string;
  orderNumber: string;
  totalCents: number;
  clientSecret: string;
}

function PaymentStep({ clientSecret, orderId }: { clientSecret: string; orderId: string }) {
  const stripe = useStripe();
  const elements = useElements();
  const router = useRouter();
  const [isPaying, setIsPaying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handlePay = async () => {
    if (!stripe || !elements) return;
    setIsPaying(true);
    setError(null);

    const { error: stripeError } = await stripe.confirmPayment({
      elements,
      confirmParams: { return_url: `${window.location.origin}/orders/${orderId}` },
      redirect: 'if_required',
    });

    if (stripeError) {
      setError(stripeError.message ?? 'Payment failed');
      setIsPaying(false);
      return;
    }

    router.push(`/orders/${orderId}`);
  };

  return (
    <div className="flex flex-col gap-4">
      <PaymentElement />
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
      <Button onClick={handlePay} isLoading={isPaying} disabled={!stripe} className="w-full">
        Pay now
      </Button>
    </div>
  );
}

export default function CheckoutPage() {
  const { items } = useCart();
  const [checkoutData, setCheckoutData] = useState<CheckoutResponse | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CheckoutInput>({ resolver: zodResolver(checkoutSchema) });

  const subtotal = items.reduce((sum, i) => sum + i.priceCents * i.quantity, 0);

  const onSubmit = async (data: CheckoutInput) => {
    setServerError(null);
    try {
      const result = await apiFetch<CheckoutResponse>('/api/checkout', {
        method: 'POST',
        body: JSON.stringify(data),
      });
      setCheckoutData(result);
    } catch (err) {
      setServerError(err instanceof ApiClientError ? err.message : 'Checkout failed');
    }
  };

  if (items.length === 0 && !checkoutData) {
    return (
      <div className="container py-16">
        <EmptyState title="Your cart is empty" description="Add products before checking out." />
      </div>
    );
  }

  return (
    <div className="container grid gap-8 py-8 md:grid-cols-3">
      <div className="md:col-span-2">
        <Card>
          <CardHeader>
            <h1 className="text-xl font-semibold">
              {checkoutData ? 'Payment details' : 'Shipping address'}
            </h1>
          </CardHeader>
          <CardContent>
            {!checkoutData ? (
              <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <Input
                    label="Address line 1"
                    error={errors.shippingAddress?.line1?.message}
                    {...register('shippingAddress.line1')}
                  />
                </div>
                <div className="col-span-2">
                  <Input label="Address line 2 (optional)" {...register('shippingAddress.line2')} />
                </div>
                <Input
                  label="City"
                  error={errors.shippingAddress?.city?.message}
                  {...register('shippingAddress.city')}
                />
                <Input
                  label="State"
                  error={errors.shippingAddress?.state?.message}
                  {...register('shippingAddress.state')}
                />
                <Input
                  label="Postal code"
                  error={errors.shippingAddress?.postal?.message}
                  {...register('shippingAddress.postal')}
                />
                <Input
                  label="Country (2-letter code)"
                  maxLength={2}
                  error={errors.shippingAddress?.country?.message}
                  {...register('shippingAddress.country')}
                />
                {serverError && (
                  <p role="alert" className="col-span-2 text-sm text-red-600">
                    {serverError}
                  </p>
                )}
                <Button type="submit" isLoading={isSubmitting} className="col-span-2">
                  Continue to payment
                </Button>
              </form>
            ) : (
              <Elements
                stripe={stripePromise}
                options={{ clientSecret: checkoutData.clientSecret, appearance: { theme: 'stripe' } }}
              >
                <PaymentStep clientSecret={checkoutData.clientSecret} orderId={checkoutData.orderId} />
              </Elements>
            )}
          </CardContent>
        </Card>
      </div>

      <div>
        <Card>
          <CardHeader>
            <h2 className="font-semibold">Order summary</h2>
          </CardHeader>
          <CardContent className="flex flex-col gap-2 text-sm">
            {items.map((item) => (
              <div key={item.productId} className="flex justify-between">
                <span>
                  {item.name} × {item.quantity}
                </span>
                <span>{formatMoney(item.priceCents * item.quantity)}</span>
              </div>
            ))}
            <div className="mt-2 flex justify-between border-t border-gray-200 pt-2 font-semibold dark:border-gray-800">
              <span>Subtotal</span>
              <span>{formatMoney(checkoutData?.totalCents ?? subtotal)}</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
