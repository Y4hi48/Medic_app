import { PrismaClient, UserRole } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Starting to seed users...');

  // Create 100 users
  for (let i = 1; i <= 100; i++) {
    const isAdmin = i <= 5; // First 5 users will be admins
    const role = isAdmin ? UserRole.ADMIN : UserRole.USER;
    const verified = Math.random() > 0.3; // 70% of users will be verified

    const user = await prisma.user.create({
      data: {
        name: `Test User ${i}`,
        email: `testuser${i}@example.com`,
        role: role,
        emailVerified: verified,
        passwordHash: await bcrypt.hash('password123', 10),
        createdAt: new Date(
          Date.now() - Math.floor(Math.random() * 90) * 24 * 60 * 60 * 1000
        ), // Random date within last 90 days
      },
    });

    console.log(`Created user: ${user.email} (${user.role})`);
  }

  console.log('Seeding completed!');
}

main()
  .catch((e) => {
    console.error('Error seeding users:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
