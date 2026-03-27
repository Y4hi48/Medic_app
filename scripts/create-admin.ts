import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const email = process.argv[2];
  const password = process.argv[3];

  if (!email || !password) {
    console.error('Usage: pnpm create-admin <email> <password>');
    process.exit(1);
  }

  try {
    const hashedPassword = await bcrypt.hash(password, 10);

    // Try to find existing user first
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      // Update existing user to admin
      const updatedUser = await prisma.user.update({
        where: { email },
        data: {
          role: 'ADMIN' as const,
          emailVerified: true,
        },
      });
      await prisma.profile.upsert({
        where: { userId: updatedUser.id },
        update: { updated_at: new Date() },
        create: {
          userId: updatedUser.id,
          created_at: new Date(),
          updated_at: new Date(),
        },
      });
      console.log(`User ${email} promoted to admin`);
    } else {
      // Create new admin user
      await prisma.user.create({
        data: {
          email,
          passwordHash: hashedPassword,
          role: 'ADMIN' as const,
          emailVerified: true,
          Profile: {
            create: {
              created_at: new Date(),
              updated_at: new Date(),
            },
          },
        },
      });
      console.log(`Admin user ${email} created successfully`);
    }
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();
