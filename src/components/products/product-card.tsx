'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ShoppingCart } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { formatMoney } from '@/lib/utils';
import { useCart } from '@/hooks/useCart';
import { useToast } from '@/app/providers/toast-provider';
import type { ProductWithRelations } from '@/types';

export function ProductCard({ product }: { product: ProductWithRelations }) {
  const { addItem } = useCart();
  const { show } = useToast();
  const inStock = (product.inventory?.quantityAvailable ?? 0) > 0;

  const handleAdd = () => {
    addItem.mutate(
      {
        productId: product.id,
        quantity: 1,
        name: product.name,
        slug: product.slug,
        image: product.images[0] ?? null,
        priceCents: product.priceCents,
      },
      {
        onSuccess: () => show(`${product.name} added to cart`, 'success'),
        onError: () => show('Could not add to cart', 'error'),
      },
    );
  };

  return (
    <Card className="group flex flex-col overflow-hidden">
      <Link href={`/products/${product.slug}`} className="focus-ring block">
        <div className="relative aspect-square w-full overflow-hidden bg-gray-100 dark:bg-gray-800">
          {product.images[0] ? (
            <Image
              src={product.images[0]}
              alt={product.name}
              fill
              sizes="(max-width: 768px) 50vw, 25vw"
              className="object-cover transition-transform group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-gray-400">No image</div>
          )}
          {!inStock && (
            <Badge variant="danger" className="absolute left-2 top-2">
              Out of stock
            </Badge>
          )}
        </div>
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-4">
        {product.category && (
          <span className="text-xs uppercase tracking-wide text-gray-500">{product.category.name}</span>
        )}
        <Link href={`/products/${product.slug}`} className="focus-ring rounded">
          <h3 className="line-clamp-2 font-medium text-gray-900 dark:text-gray-100">{product.name}</h3>
        </Link>
        <div className="mt-auto flex items-center justify-between pt-2">
          <span className="text-lg font-semibold">{formatMoney(product.priceCents)}</span>
          <Button
            size="sm"
            onClick={handleAdd}
            isLoading={addItem.isPending}
            disabled={!inStock}
            aria-label={`Add ${product.name} to cart`}
          >
            <ShoppingCart className="h-4 w-4" aria-hidden="true" />
            Add
          </Button>
        </div>
      </div>
    </Card>
  );
}
