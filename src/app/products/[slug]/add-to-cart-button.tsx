'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useCart } from '@/hooks/useCart';
import { useToast } from '@/app/providers/toast-provider';

interface Props {
  productId: string;
  name: string;
  slug: string;
  image: string | null;
  priceCents: number;
  inStock: boolean;
}

export function AddToCartButton({ productId, name, slug, image, priceCents, inStock }: Props) {
  const [quantity, setQuantity] = useState(1);
  const { addItem } = useCart();
  const { show } = useToast();

  return (
    <div className="flex items-center gap-3">
      <label htmlFor="quantity" className="sr-only">
        Quantity
      </label>
      <input
        id="quantity"
        type="number"
        min={1}
        max={99}
        value={quantity}
        onChange={(e) => setQuantity(Number(e.target.value))}
        className="focus-ring h-11 w-16 rounded-lg border border-gray-300 px-2 text-center dark:border-gray-700 dark:bg-gray-900"
      />
      <Button
        size="lg"
        disabled={!inStock}
        isLoading={addItem.isPending}
        onClick={() =>
          addItem.mutate(
            { productId, quantity, name, slug, image, priceCents },
            {
              onSuccess: () => show(`${name} added to cart`, 'success'),
              onError: () => show('Could not add to cart', 'error'),
            },
          )
        }
      >
        Add to cart
      </Button>
    </div>
  );
}
