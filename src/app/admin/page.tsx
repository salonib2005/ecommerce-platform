import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { getLowStockProducts } from '@/lib/services/inventory-service';

export default async function AdminDashboard() {
  const session = await getServerSession(authOptions);
  if (!session?.user || (session.user.role !== 'ADMIN' && session.user.role !== 'STAFF')) {
    redirect('/');
  }

  const [productCount, orderCount, revenue, lowStock] = await Promise.all([
    prisma.product.count({ where: { isActive: true } }),
    prisma.order.count(),
    prisma.order.aggregate({ _sum: { totalCents: true }, where: { paymentStatus: 'PAID' } }),
    getLowStockProducts(),
  ]);

  const stats = [
    { label: 'Active products', value: productCount },
    { label: 'Total orders', value: orderCount },
    { label: 'Revenue', value: `$${((revenue._sum.totalCents ?? 0) / 100).toFixed(2)}` },
    { label: 'Low stock items', value: lowStock.length },
  ];

  return (
    <div className="container py-8">
      <h1 className="mb-6 text-2xl font-bold">Admin Dashboard</h1>

      <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label}>
            <CardContent className="p-4">
              <p className="text-sm text-gray-500">{s.label}</p>
              <p className="text-2xl font-bold">{s.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mb-8 flex gap-4">
        <Link href="/admin/products" className="font-medium text-brand-600 hover:underline">
          Manage products →
        </Link>
        <Link href="/admin/orders" className="font-medium text-brand-600 hover:underline">
          Manage orders →
        </Link>
      </div>

      {lowStock.length > 0 && (
        <Card>
          <CardHeader>
            <h2 className="font-semibold text-amber-700">Low stock alerts</h2>
          </CardHeader>
          <CardContent className="flex flex-col gap-2 text-sm">
            {lowStock.map((i) => (
              <div key={i.id} className="flex justify-between">
                <span>Product {i.productId}</span>
                <span className="font-medium text-amber-700">{i.quantityAvailable} left</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
