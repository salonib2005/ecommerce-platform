import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { prisma } from '@/lib/db';
import { ProductCard } from '@/components/products/product-card';

export default async function HomePage() {
  const featured = await prisma.product.findMany({
    where: { isActive: true },
    take: 4,
    orderBy: { createdAt: 'desc' },
    include: { category: true, inventory: true },
  });

  return (
    <div>
      <section className="border-b border-gray-200 bg-gradient-to-b from-brand-50 to-white py-20 dark:border-gray-800 dark:from-gray-900 dark:to-gray-950">
        <div className="container flex flex-col items-center gap-6 text-center">
          <h1 className="max-w-2xl text-4xl font-bold tracking-tight sm:text-5xl">
            Everything you need, delivered fast.
          </h1>
          <p className="max-w-xl text-gray-600 dark:text-gray-400">
            A production-grade storefront built with Next.js, PostgreSQL, Redis and Stripe.
          </p>
          <Link href="/products">
            <Button size="lg">Shop all products</Button>
          </Link>
        </div>
      </section>

      <section className="container py-12">
        <h2 className="mb-6 text-2xl font-semibold">Featured products</h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {featured.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>
    </div>
  );
}
