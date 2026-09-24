import { notFound } from 'next/navigation';
import Image from 'next/image';
import type { Metadata } from 'next';
import { getProductBySlug } from '@/lib/services/product-service';
import { formatMoney } from '@/lib/utils';
import { AddToCartButton } from './add-to-cart-button';
import { Badge } from '@/components/ui/badge';

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const product = await getProductBySlug(params.slug);
  if (!product) return {};
  return { title: product.name, description: product.description };
}

export default async function ProductDetailPage({ params }: { params: { slug: string } }) {
  const product = await getProductBySlug(params.slug);
  if (!product) notFound();

  const inStock = (product.inventory?.quantityAvailable ?? 0) > 0;

  return (
    <div className="container grid gap-8 py-8 md:grid-cols-2">
      <div className="relative aspect-square overflow-hidden rounded-xl bg-gray-100 dark:bg-gray-800">
        {product.images[0] && (
          <Image src={product.images[0]} alt={product.name} fill className="object-cover" priority />
        )}
      </div>

      <div className="flex flex-col gap-4">
        {product.category && (
          <span className="text-sm uppercase tracking-wide text-gray-500">{product.category.name}</span>
        )}
        <h1 className="text-3xl font-bold">{product.name}</h1>
        <p className="text-2xl font-semibold text-brand-600">{formatMoney(product.priceCents)}</p>

        <Badge variant={inStock ? 'success' : 'danger'} className="w-fit">
          {inStock ? `${product.inventory?.quantityAvailable} in stock` : 'Out of stock'}
        </Badge>

        <p className="leading-relaxed text-gray-600 dark:text-gray-400">{product.description}</p>

        <AddToCartButton
          productId={product.id}
          name={product.name}
          slug={product.slug}
          image={product.images[0] ?? null}
          priceCents={product.priceCents}
          inStock={inStock}
        />
      </div>
    </div>
  );
}
