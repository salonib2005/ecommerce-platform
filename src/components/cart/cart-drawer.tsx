'use client';

import Link from 'next/link';
import Image from 'next/image';
import { X, Minus, Plus, Trash2 } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useCartStore } from '@/store/cart-store';
import { useCart } from '@/hooks/useCart';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { formatMoney } from '@/lib/utils';

export function CartDrawer() {
  const { isDrawerOpen, closeDrawer, totalCents } = useCartStore();
  const { items, updateQuantity, removeItem } = useCart();
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isDrawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => e.key === 'Escape' && closeDrawer();
    document.addEventListener('keydown', onKeyDown);
    panelRef.current?.focus();
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isDrawerOpen, closeDrawer]);

  if (!isDrawerOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/40" onClick={closeDrawer} aria-hidden="true" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Shopping cart"
        tabIndex={-1}
        className="focus-ring relative flex h-full w-full max-w-md animate-slide-in flex-col bg-white p-6 shadow-xl dark:bg-gray-900"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Your Cart</h2>
          <button
            onClick={closeDrawer}
            aria-label="Close cart"
            className="focus-ring rounded-md p-1 hover:bg-gray-100 dark:hover:bg-gray-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {items.length === 0 ? (
          <EmptyState title="Your cart is empty" description="Add some products to get started." />
        ) : (
          <div className="flex-1 space-y-4 overflow-y-auto">
            {items.map((item) => (
              <div key={item.productId} className="flex gap-3">
                <div className="relative h-16 w-16 flex-shrink-0 overflow-hidden rounded-lg bg-gray-100 dark:bg-gray-800">
                  {item.image && <Image src={item.image} alt={item.name} fill className="object-cover" />}
                </div>
                <div className="flex flex-1 flex-col">
                  <span className="text-sm font-medium">{item.name}</span>
                  <span className="text-sm text-gray-500">{formatMoney(item.priceCents)}</span>
                  <div className="mt-1 flex items-center gap-2">
                    <button
                      aria-label={`Decrease quantity of ${item.name}`}
                      className="focus-ring rounded border p-1 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800"
                      onClick={() =>
                        updateQuantity.mutate({ productId: item.productId, quantity: item.quantity - 1 })
                      }
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span aria-live="polite" className="w-6 text-center text-sm">
                      {item.quantity}
                    </span>
                    <button
                      aria-label={`Increase quantity of ${item.name}`}
                      className="focus-ring rounded border p-1 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800"
                      onClick={() =>
                        updateQuantity.mutate({ productId: item.productId, quantity: item.quantity + 1 })
                      }
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                    <button
                      aria-label={`Remove ${item.name} from cart`}
                      className="focus-ring ml-auto rounded p-1 text-red-500 hover:bg-red-50 dark:hover:bg-red-950"
                      onClick={() => removeItem.mutate(item.productId)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {items.length > 0 && (
          <div className="mt-4 border-t border-gray-200 pt-4 dark:border-gray-800">
            <div className="mb-3 flex items-center justify-between font-semibold">
              <span>Subtotal</span>
              <span>{formatMoney(totalCents())}</span>
            </div>
            <Link href="/checkout" onClick={closeDrawer}>
              <Button className="w-full">Checkout</Button>
            </Link>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
