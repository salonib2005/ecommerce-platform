import { prisma } from '@/lib/db';
import { ApiError } from '@/lib/rbac';
import type { Prisma, PrismaClient } from '@prisma/client';

type Tx = Prisma.TransactionClient | PrismaClient;

/**
 * Atomically reserves stock for an order. Uses a conditional update
 * (quantityAvailable - reserved >= qty) so concurrent checkouts can't oversell.
 */
export async function reserveStock(
  tx: Tx,
  items: { productId: string; quantity: number }[],
) {
  for (const item of items) {
    const result = await tx.inventory.updateMany({
      where: {
        productId: item.productId,
        quantityAvailable: { gte: item.quantity },
      },
      data: {
        quantityAvailable: { decrement: item.quantity },
        quantityReserved: { increment: item.quantity },
      },
    });

    if (result.count === 0) {
      throw new ApiError(409, `Insufficient stock for product ${item.productId}`);
    }
  }
}

/** Releases previously reserved stock (order cancelled / payment failed). */
export async function releaseStock(
  tx: Tx,
  items: { productId: string; quantity: number }[],
) {
  for (const item of items) {
    await tx.inventory.updateMany({
      where: { productId: item.productId },
      data: {
        quantityAvailable: { increment: item.quantity },
        quantityReserved: { decrement: item.quantity },
      },
    });
  }
}

/** Confirms a sale: removes reserved units permanently after successful payment. */
export async function commitStock(
  tx: Tx,
  items: { productId: string; quantity: number }[],
) {
  for (const item of items) {
    await tx.inventory.updateMany({
      where: { productId: item.productId },
      data: { quantityReserved: { decrement: item.quantity } },
    });
  }
}

/** Comparing two columns (quantityAvailable <= lowStockThreshold) needs raw SQL in Prisma. */
export async function getLowStockProducts() {
  return prisma.$queryRaw<Array<{ id: string; productId: string; quantityAvailable: number; lowStockThreshold: number }>>`
    SELECT i.id, i."productId", i."quantityAvailable", i."lowStockThreshold"
    FROM "Inventory" i
    WHERE i."quantityAvailable" <= i."lowStockThreshold"
    ORDER BY i."quantityAvailable" ASC
  `;
}
