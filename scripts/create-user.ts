import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const email = process.argv[2];
  const password = process.argv[3];
  const name = process.argv[4] || null;

  if (!email || !password) {
    console.error('Usage: pnpm create-user <email> <password> [name]');
    process.exit(1);
  }

  try {
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      console.error(`User already exists: ${email}`);
      process.exit(1);
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        email,
        name,
        passwordHash,
        role: 'USER',
        emailVerified: true,
        Profile: {
          create: {
            created_at: new Date(),
            updated_at: new Date(),
          },
        },
      },
      select: {
        id: true,
        email: true,
        role: true,
      },
    });

    console.log('User created successfully:', user);
  } catch (error) {
    console.error('Error creating user:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();