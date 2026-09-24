import { describe, it, expect, beforeEach } from 'vitest';
import { prisma } from '@/lib/db';
import { reserveStock, releaseStock, commitStock } from '@/lib/services/inventory-service';

/**
 * Integration tests run against a real Postgres instance (see docker-compose).
 * They verify the conditional-update reservation logic actually prevents overselling
 * under concurrent access — something a mocked unit test can't demonstrate.
 */
describe('inventory reservation', () => {
  let productId: string;

  beforeEach(async () => {
    const category = await prisma.category.create({ data: { name: 'Test Cat', slug: `test-cat-${Date.now()}` } });
    const product = await prisma.product.create({
      data: {
        name: 'Test Product',
        slug: `test-product-${Date.now()}`,
        description: 'test',
        priceCents: 1000,
        images: [],
        categoryId: category.id,
        inventory: { create: { quantityAvailable: 10 } },
      },
    });
    productId = product.id;
  });

  it('reserves stock and decrements availability', async () => {
    await prisma.$transaction((tx) => reserveStock(tx, [{ productId, quantity: 3 }]));
    const inv = await prisma.inventory.findUnique({ where: { productId } });
    expect(inv?.quantityAvailable).toBe(7);
    expect(inv?.quantityReserved).toBe(3);
  });

  it('rejects reservation when requested quantity exceeds availability', async () => {
    await expect(
      prisma.$transaction((tx) => reserveStock(tx, [{ productId, quantity: 999 }])),
    ).rejects.toThrow(/Insufficient stock/);
  });

  it('prevents overselling under concurrent reservation attempts', async () => {
    // Two concurrent requests for 6 units each against a stock of 10 — only one should succeed.
    const results = await Promise.allSettled([
      prisma.$transaction((tx) => reserveStock(tx, [{ productId, quantity: 6 }])),
      prisma.$transaction((tx) => reserveStock(tx, [{ productId, quantity: 6 }])),
    ]);

    const succeeded = results.filter((r) => r.status === 'fulfilled');
    expect(succeeded).toHaveLength(1);
  });

  it('release restores availability after a cancelled reservation', async () => {
    await prisma.$transaction((tx) => reserveStock(tx, [{ productId, quantity: 4 }]));
    await prisma.$transaction((tx) => releaseStock(tx, [{ productId, quantity: 4 }]));
    const inv = await prisma.inventory.findUnique({ where: { productId } });
    expect(inv?.quantityAvailable).toBe(10);
    expect(inv?.quantityReserved).toBe(0);
  });

  it('commit clears the reserved count after a successful sale', async () => {
    await prisma.$transaction((tx) => reserveStock(tx, [{ productId, quantity: 2 }]));
    await prisma.$transaction((tx) => commitStock(tx, [{ productId, quantity: 2 }]));
    const inv = await prisma.inventory.findUnique({ where: { productId } });
    expect(inv?.quantityAvailable).toBe(8);
    expect(inv?.quantityReserved).toBe(0);
  });
});
