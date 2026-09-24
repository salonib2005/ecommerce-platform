import { redirect } from 'next/navigation';

// The cart is presented as a slide-over drawer (see components/cart/cart-drawer.tsx)
// accessible from the header on every page. This route exists only as a stable deep link.
export default function CartPage() {
  redirect('/products');
}
