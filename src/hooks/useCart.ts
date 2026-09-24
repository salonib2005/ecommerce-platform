'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import { useCartStore } from '@/store/cart-store';
import type { CartItemView } from '@/types';

interface CartResponse {
  items: CartItemView[];
}

/** Server state (React Query) for the cart, mirrored into the Zustand store for optimistic UI. */
export function useCart() {
  const queryClient = useQueryClient();
  const { items, optimisticAdd, optimisticUpdateQty, optimisticRemove, setItems } =
    useCartStore();

  const query = useQuery({
    queryKey: ['cart'],
    queryFn: async () => {
      const data = await apiFetch<CartResponse>('/api/cart');
      setItems(data.items);
      return data;
    },
  });

  const addItem = useMutation({
    mutationFn: (item: { productId: string; quantity: number; name: string; slug: string; image: string | null; priceCents: number }) =>
      apiFetch<CartResponse>('/api/cart', {
        method: 'POST',
        body: JSON.stringify({ productId: item.productId, quantity: item.quantity }),
      }),
    onMutate: async (item) => {
      optimisticAdd({
        productId: item.productId,
        quantity: item.quantity,
        name: item.name,
        slug: item.slug,
        image: item.image,
        priceCents: item.priceCents,
      });
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['cart'] }),
  });

  const updateQuantity = useMutation({
    mutationFn: ({ productId, quantity }: { productId: string; quantity: number }) =>
      apiFetch<CartResponse>(`/api/cart`, {
        method: 'PATCH',
        body: JSON.stringify({ productId, quantity }),
      }),
    onMutate: async ({ productId, quantity }) => {
      optimisticUpdateQty(productId, quantity);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['cart'] }),
  });

  const removeItem = useMutation({
    mutationFn: (productId: string) =>
      apiFetch<CartResponse>(`/api/cart?productId=${productId}`, { method: 'DELETE' }),
    onMutate: async (productId) => {
      optimisticRemove(productId);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['cart'] }),
  });

  return {
    items,
    isLoading: query.isLoading,
    isError: query.isError,
    addItem,
    updateQuantity,
    removeItem,
  };
}
