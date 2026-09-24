import { prisma } from '@/lib/db';
import { ApiError } from '@/lib/rbac';

export async function getOrCreateCart(userId: string) {
  const cart = await prisma.cart.findUnique({
    where: { userId },
    include: { items: { include: { product: true } } },
  });
  if (cart) return cart;

  return prisma.cart.create({
    data: { userId },
    include: { items: { include: { product: true } } },
  });
}

export async function addToCart(userId: string, productId: string, quantity: number) {
  const product = await prisma.product.findUnique({
    where: { id: productId },
    include: { inventory: true },
  });
  if (!product || !product.isActive) throw new ApiError(404, 'Product not found');

  const available = product.inventory?.quantityAvailable ?? 0;
  if (available < quantity) throw new ApiError(409, 'Not enough stock available');

  const cart = await getOrCreateCart(userId);

  await prisma.cartItem.upsert({
    where: { cartId_productId: { cartId: cart.id, productId } },
    update: { quantity: { increment: quantity } },
    create: { cartId: cart.id, productId, quantity },
  });

  return getOrCreateCart(userId);
}

export async function updateCartItem(userId: string, productId: string, quantity: number) {
  const cart = await getOrCreateCart(userId);

  if (quantity <= 0) {
    await prisma.cartItem.deleteMany({ where: { cartId: cart.id, productId } });
  } else {
    await prisma.cartItem.updateMany({
      where: { cartId: cart.id, productId },
      data: { quantity },
    });
  }

  return getOrCreateCart(userId);
}

export async function removeFromCart(userId: string, productId: string) {
  const cart = await getOrCreateCart(userId);
  await prisma.cartItem.deleteMany({ where: { cartId: cart.id, productId } });
  return getOrCreateCart(userId);
}
