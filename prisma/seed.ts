import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim();
}

async function main(): Promise<void> {
  console.log('🌱 Seeding database...');

  // ── Admin User ─────────────────────────────────────────────────────────────
  const hashedPassword = await bcrypt.hash('admin123', 10);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@restaurant.com' },
    update: {},
    create: {
      fullName: 'Admin User',
      email: 'admin@restaurant.com',
      password: hashedPassword,
      role: 'ADMIN',
    },
  });
  console.log('✅ Admin user created:', admin.email);

  // ── Categories ─────────────────────────────────────────────────────────────
  const starters = await prisma.category.upsert({
    where: { slug: slugify('Starters') },
    update: {},
    create: { name: 'Starters', slug: slugify('Starters'), description: 'Appetizers and starters' },
  });

  const mains = await prisma.category.upsert({
    where: { slug: slugify('Main Course') },
    update: {},
    create: { name: 'Main Course', slug: slugify('Main Course'), description: 'Main dishes' },
  });

  const drinks = await prisma.category.upsert({
    where: { slug: slugify('Drinks') },
    update: {},
    create: { name: 'Drinks', slug: slugify('Drinks'), description: 'Beverages and drinks' },
  });

  const desserts = await prisma.category.upsert({
    where: { slug: slugify('Desserts') },
    update: {},
    create: { name: 'Desserts', slug: slugify('Desserts'), description: 'Sweets and desserts' },
  });
  console.log('✅ Categories created');

  // ── Menu Items ─────────────────────────────────────────────────────────────
  const menuItems = [
    { name: 'Garlic Bread', description: 'Crispy garlic bread with herbs', price: 4.99, categoryId: starters.id },
    { name: 'Soup of the Day', description: 'Chef\'s daily soup selection', price: 5.99, categoryId: starters.id },
    { name: 'Grilled Chicken', description: 'Juicy grilled chicken with vegetables', price: 14.99, categoryId: mains.id },
    { name: 'Beef Burger', description: 'Classic beef burger with fries', price: 12.99, categoryId: mains.id },
    { name: 'Margherita Pizza', description: 'Classic tomato and mozzarella pizza', price: 11.99, categoryId: mains.id },
    { name: 'Pasta Carbonara', description: 'Creamy pasta with bacon and egg', price: 13.99, categoryId: mains.id },
    { name: 'Soft Drink', description: 'Choice of Coke, Sprite, or Fanta', price: 2.49, categoryId: drinks.id },
    { name: 'Fresh Juice', description: 'Freshly squeezed orange or apple juice', price: 3.99, categoryId: drinks.id },
    { name: 'Chocolate Cake', description: 'Rich chocolate lava cake with ice cream', price: 6.99, categoryId: desserts.id },
    { name: 'Cheesecake', description: 'Classic New York style cheesecake', price: 5.99, categoryId: desserts.id },
  ];

  for (const item of menuItems) {
    await prisma.menuItem.create({
      data: {
        name: item.name,
        slug: slugify(item.name),
        description: item.description,
        price: item.price,
        categoryId: item.categoryId,
      },
    });
  }
  console.log('✅ Menu items created');

  console.log('\n🎉 Seeding complete!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });