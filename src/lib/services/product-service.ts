import { prisma } from '@/lib/db';
import { cached, invalidate } from '@/lib/redis';
import type { ProductQuery, CreateProductInput } from '@/lib/validations';
import type { Prisma } from '@prisma/client';

/** Cursor-paginated product listing with search/filter/sort — cached for 60s per query shape. */
export async function listProducts(query: ProductQuery) {
  const cacheKey = `products:list:${JSON.stringify(query)}`;

  return cached(cacheKey, 60, async () => {
    const where: Prisma.ProductWhereInput = { isActive: true };

    if (query.q) {
      where.OR = [
        { name: { contains: query.q, mode: 'insensitive' } },
        { description: { contains: query.q, mode: 'insensitive' } },
      ];
    }
    if (query.category) {
      where.category = { slug: query.category };
    }
    if (query.minPrice !== undefined || query.maxPrice !== undefined) {
      where.priceCents = {
        ...(query.minPrice !== undefined ? { gte: query.minPrice } : {}),
        ...(query.maxPrice !== undefined ? { lte: query.maxPrice } : {}),
      };
    }

    const orderBy: Prisma.ProductOrderByWithRelationInput =
      query.sort === 'price_asc'
        ? { priceCents: 'asc' }
        : query.sort === 'price_desc'
          ? { priceCents: 'desc' }
          : { createdAt: 'desc' };

    const items = await prisma.product.findMany({
      where,
      orderBy,
      take: query.limit + 1,
      ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
      include: { category: true, inventory: true },
    });

    const hasMore = items.length > query.limit;
    const page = hasMore ? items.slice(0, -1) : items;

    return {
      items: page,
      nextCursor: hasMore ? page[page.length - 1].id : null,
    };
  });
}

export async function getProductBySlug(slug: string) {
  return cached(`products:slug:${slug}`, 120, () =>
    prisma.product.findUnique({
      where: { slug, isActive: true },
      include: { category: true, inventory: true, reviews: { include: { user: true } } },
    }),
  );
}

export async function createProduct(input: CreateProductInput) {
  const slug = input.name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-');

  const product = await prisma.product.create({
    data: {
      name: input.name,
      slug,
      description: input.description,
      priceCents: input.priceCents,
      images: input.images,
      categoryId: input.categoryId,
      inventory: { create: { quantityAvailable: input.quantityAvailable } },
    },
    include: { inventory: true },
  });

  await invalidate('products:list:*');
  return product;
}
