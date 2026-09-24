import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { formatMoney } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';

export default async function AdminOrdersPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user || (session.user.role !== 'ADMIN' && session.user.role !== 'STAFF')) {
    redirect('/');
  }

  const orders = await prisma.order.findMany({
    include: { user: true },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });

  return (
    <div className="container py-8">
      <h1 className="mb-6 text-2xl font-bold">Orders</h1>
      <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-800">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left dark:bg-gray-900">
            <tr>
              <th className="p-3">Order #</th>
              <th className="p-3">Customer</th>
              <th className="p-3">Total</th>
              <th className="p-3">Status</th>
              <th className="p-3">Date</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id} className="border-t border-gray-100 dark:border-gray-800">
                <td className="p-3">
                  <Link href={`/orders/${o.id}`} className="font-medium text-brand-600 hover:underline">
                    {o.orderNumber}
                  </Link>
                </td>
                <td className="p-3">{o.user.email}</td>
                <td className="p-3">{formatMoney(o.totalCents)}</td>
                <td className="p-3">
                  <Badge variant={o.status === 'PAID' ? 'success' : 'default'}>{o.status}</Badge>
                </td>
                <td className="p-3">{new Date(o.createdAt).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
