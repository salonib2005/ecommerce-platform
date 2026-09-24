'use client';

import { useState } from 'react';
import { InfiniteProductList } from '@/components/products/infinite-product-list';
import { ProductFilters } from '@/components/products/product-filters';
import { useDebounce } from '@/hooks/useDebounce';
import type { ProductFilters as Filters } from '@/hooks/useProducts';

const CATEGORIES = [
  { slug: 'electronics', name: 'Electronics' },
  { slug: 'apparel', name: 'Apparel' },
  { slug: 'home-kitchen', name: 'Home & Kitchen' },
  { slug: 'books', name: 'Books' },
];

export default function ProductsPage() {
  const [filters, setFilters] = useState<Filters>({ sort: 'newest' });
  const debouncedFilters = useDebounce(filters, 300);

  return (
    <div className="container py-8">
      <h1 className="mb-6 text-2xl font-bold">All Products</h1>
      <div className="mb-8">
        <ProductFilters filters={filters} categories={CATEGORIES} onChange={setFilters} />
      </div>
      <InfiniteProductList filters={debouncedFilters} />
    </div>
  );
}
