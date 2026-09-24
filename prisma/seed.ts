import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const adminPassword = await bcrypt.hash('Admin123!', 10);
  const customerPassword = await bcrypt.hash('Customer123!', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@shop.dev' },
    update: {},
    create: {
      email: 'admin@shop.dev',
      name: 'Store Admin',
      passwordHash: adminPassword,
      role: 'ADMIN',
    },
  });

  await prisma.user.upsert({
    where: { email: 'customer@shop.dev' },
    update: {},
    create: {
      email: 'customer@shop.dev',
      name: 'Jane Customer',
      passwordHash: customerPassword,
      role: 'CUSTOMER',
    },
  });

  const categories = ['Electronics', 'Apparel', 'Home & Kitchen', 'Books'];
  const categoryRecords = await Promise.all(
    categories.map((name) =>
      prisma.category.upsert({
        where: { slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-') },
        update: {},
        create: { name, slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-') },
      }),
    ),
  );

  const sampleProducts = [
    { name: 'Wireless Headphones', price: 12999, cat: 0, desc: 'Noise-cancelling over-ear wireless headphones with 30h battery life.' },
    { name: 'Mechanical Keyboard', price: 8999, cat: 0, desc: 'Hot-swappable mechanical keyboard with RGB backlight.' },
    { name: 'Classic Denim Jacket', price: 6999, cat: 1, desc: 'Timeless denim jacket, unisex fit.' },
    { name: 'Running Sneakers', price: 8499, cat: 1, desc: 'Lightweight breathable running sneakers.' },
    { name: 'Stainless Steel Cookware Set', price: 15999, cat: 2, desc: '10-piece stainless steel cookware set.' },
    { name: 'Ceramic Coffee Mug Set', price: 2499, cat: 2, desc: 'Set of 4 hand-glazed ceramic mugs.' },
    { name: 'The Pragmatic Engineer', price: 3499, cat: 3, desc: 'A field guide to modern software engineering practice.' },
    { name: 'Atomic Habits', price: 1899, cat: 3, desc: 'A proven framework for building good habits.' },
  ];

  for (let i = 0; i < sampleProducts.length; i++) {
    const p = sampleProducts[i];
    if (!p) continue;

    const category = categoryRecords[p.cat];
    if (!category) continue;

    const slug = p.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const product = await prisma.product.upsert({
      where: { slug },
      update: {
        images: [`https://picsum.photos/seed/product-${i}/800/800`],
      },
      create: {
        name: p.name,
        slug,
        description: p.desc,
        priceCents: p.price,
        images: [`https://picsum.photos/seed/product-${i}/800/800`],
        categoryId: category.id,
        isActive: true,
      },
    });

    await prisma.inventory.upsert({
      where: { productId: product.id },
      update: {},
      create: {
        productId: product.id,
        quantityAvailable: 50 + i * 3,
        lowStockThreshold: 5,
      },
    });
  }
  console.log('Seed complete. Admin:', admin.email);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
