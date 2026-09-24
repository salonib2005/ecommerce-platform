import { describe, it, expect, beforeAll } from 'vitest';
import { prisma } from '@/lib/db';
import { listProducts } from '@/lib/services/product-service';

describe('listProducts', () => {
  beforeAll(async () => {
    const category = await prisma.category.upsert({
      where: { slug: 'integration-electronics' },
      update: {},
      create: { name: 'Integration Electronics', slug: 'integration-electronics' },
    });

    await prisma.product.createMany({
      data: [
        { name: 'IT Product A', slug: `it-product-a-${Date.now()}`, description: 'd', priceCents: 500, images: [], categoryId: category.id },
        { name: 'IT Product B', slug: `it-product-b-${Date.now()}`, description: 'd', priceCents: 1500, images: [], categoryId: category.id },
      ],
      skipDuplicates: true,
    });
  });

  it('filters by category slug', async () => {
    const result = await listProducts({ category: 'integration-electronics', sort: 'newest', limit: 10 });
    expect(result.items.length).toBeGreaterThanOrEqual(2);
    expect(result.items.every((p) => p.category?.slug === 'integration-electronics')).toBe(true);
  });

  it('filters by price range', async () => {
    const result = await listProducts({
      category: 'integration-electronics',
      minPrice: 1000,
      sort: 'newest',
      limit: 10,
    });
    expect(result.items.every((p) => p.priceCents >= 1000)).toBe(true);
  });

  it('sorts by price ascending', async () => {
    const result = await listProducts({
      category: 'integration-electronics',
      sort: 'price_asc',
      limit: 10,
    });
    const prices = result.items.map((p) => p.priceCents);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
  });

  it('paginates using a cursor', async () => {
    const first = await listProducts({ sort: 'newest', limit: 1 });
    expect(first.items).toHaveLength(1);
    expect(first.nextCursor).toBeTruthy();

    const second = await listProducts({ sort: 'newest', limit: 1, cursor: first.nextCursor! });
    expect(second.items[0]?.id).not.toBe(first.items[0]?.id);
  });
});
