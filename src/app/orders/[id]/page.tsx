import { getServerSession } from 'next-auth';
import { redirect, notFound } from 'next/navigation';
import { authOptions } from '@/lib/auth';
import { getOrderById } from '@/lib/services/order-service';
import { ApiError } from '@/lib/rbac';
import { formatMoney } from '@/lib/utils';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export default async function OrderDetailPage({ params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect(`/login?callbackUrl=/orders/${params.id}`);

  let order;
  try {
    order = await getOrderById(params.id, session.user.id, session.user.role === 'ADMIN');
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) notFound();
    throw err;
  }

  const address = order.shippingAddress as {
    line1: string;
    line2?: string;
    city: string;
    state: string;
    postal: string;
    country: string;
  };

  return (
    <div className="container max-w-2xl py-8">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Order {order.orderNumber}</h1>
        <Badge variant={order.status === 'PAID' ? 'success' : 'default'}>{order.status}</Badge>
      </div>

      <Card className="mb-4">
        <CardHeader>
          <h2 className="font-semibold">Items</h2>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          {order.items.map((item) => (
            <div key={item.id} className="flex justify-between text-sm">
              <span>
                {item.product.name} × {item.quantity}
              </span>
              <span>{formatMoney(item.unitPriceCents * item.quantity)}</span>
            </div>
          ))}
          <div className="mt-2 flex justify-between border-t border-gray-200 pt-2 text-sm dark:border-gray-800">
            <span>Subtotal</span>
            <span>{formatMoney(order.subtotalCents)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span>Tax</span>
            <span>{formatMoney(order.taxCents)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span>Shipping</span>
            <span>{formatMoney(order.shippingCents)}</span>
          </div>
          <div className="flex justify-between font-semibold">
            <span>Total</span>
            <span>{formatMoney(order.totalCents)}</span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="font-semibold">Shipping address</h2>
        </CardHeader>
        <CardContent className="text-sm text-gray-600 dark:text-gray-400">
          <p>{address.line1}</p>
          {address.line2 && <p>{address.line2}</p>}
          <p>
            {address.city}, {address.state} {address.postal}
          </p>
          <p>{address.country}</p>
        </CardContent>
      </Card>
    </div>
  );
}
