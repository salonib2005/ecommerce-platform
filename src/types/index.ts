export type { Product, Category, Inventory, Order, OrderItem, Role } from '@prisma/client';

export interface CartItemView {
  productId: string;
  name: string;
  slug: string;
  image: string | null;
  priceCents: number;
  quantity: number;
}

export interface PaginatedResult<T> {
  items: T[];
  nextCursor: string | null;
}

export interface ProductWithRelations {
  id: string;
  name: string;
  slug: string;
  description: string;
  priceCents: number;
  images: string[];
  category: { id: string; name: string; slug: string } | null;
  inventory: { quantityAvailable: number } | null;
}
