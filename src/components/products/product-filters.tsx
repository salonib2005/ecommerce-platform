'use client';

import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import type { ProductFilters as Filters } from '@/hooks/useProducts';

interface Props {
  filters: Filters;
  categories: { slug: string; name: string }[];
  onChange: (filters: Filters) => void;
}

export function ProductFilters({ filters, categories, onChange }: Props) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:gap-3">
      <div className="relative flex-1">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
          aria-hidden="true"
        />
        <Input
          label="Search products"
          placeholder="Search by name or description..."
          className="pl-9"
          defaultValue={filters.q}
          onChange={(e) => onChange({ ...filters, q: e.target.value || undefined })}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="category-filter" className="text-sm font-medium text-gray-700 dark:text-gray-300">
          Category
        </label>
        <select
          id="category-filter"
          className="focus-ring h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm dark:border-gray-700 dark:bg-gray-900"
          value={filters.category ?? ''}
          onChange={(e) => onChange({ ...filters, category: e.target.value || undefined })}
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="sort-filter" className="text-sm font-medium text-gray-700 dark:text-gray-300">
          Sort by
        </label>
        <select
          id="sort-filter"
          className="focus-ring h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm dark:border-gray-700 dark:bg-gray-900"
          value={filters.sort ?? 'newest'}
          onChange={(e) => onChange({ ...filters, sort: e.target.value as Filters['sort'] })}
        >
          <option value="newest">Newest</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
        </select>
      </div>
    </div>
  );
}
