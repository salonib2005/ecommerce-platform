'use client';

import Link from 'next/link';
import { useSession, signOut } from 'next-auth/react';
import { ShoppingCart, User, LogOut, LayoutDashboard } from 'lucide-react';
import { useCartStore } from '@/store/cart-store';
import { useCart } from '@/hooks/useCart';
import { CartDrawer } from '@/components/cart/cart-drawer';
import { Button } from '@/components/ui/button';

export function Header() {
  const { data: session } = useSession();
  const { openDrawer } = useCartStore();
  const { items } = useCart();
  const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <header className="sticky top-0 z-40 border-b border-gray-200 bg-white/80 backdrop-blur dark:border-gray-800 dark:bg-gray-950/80">
      <div className="container flex h-16 items-center justify-between">
        <Link href="/" className="focus-ring rounded text-xl font-bold">
          Shop
        </Link>

        <nav className="hidden gap-6 text-sm font-medium sm:flex" aria-label="Main navigation">
          <Link href="/products" className="focus-ring rounded hover:text-brand-600">
            Products
          </Link>
          {session?.user && (
            <Link href="/orders" className="focus-ring rounded hover:text-brand-600">
              My Orders
            </Link>
          )}
          {(session?.user?.role === 'ADMIN' || session?.user?.role === 'STAFF') && (
            <Link href="/admin" className="focus-ring flex items-center gap-1 rounded hover:text-brand-600">
              <LayoutDashboard className="h-4 w-4" /> Admin
            </Link>
          )}
        </nav>

        <div className="flex items-center gap-2">
          <button
            onClick={openDrawer}
            aria-label={`Open cart, ${itemCount} items`}
            className="focus-ring relative rounded-lg p-2 hover:bg-gray-100 dark:hover:bg-gray-800"
          >
            <ShoppingCart className="h-5 w-5" />
            {itemCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-brand-600 text-xs text-white">
                {itemCount}
              </span>
            )}
          </button>

          {session?.user ? (
            <Button variant="ghost" size="sm" onClick={() => signOut()}>
              <LogOut className="h-4 w-4" /> Sign out
            </Button>
          ) : (
            <Link href="/login">
              <Button variant="ghost" size="sm">
                <User className="h-4 w-4" /> Sign in
              </Button>
            </Link>
          )}
        </div>
      </div>
      <CartDrawer />
    </header>
  );
}
