import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';
import bcrypt from 'bcryptjs';

// Profile update schema
const ProfileUpdateSchema = z.object({
  name: z.string().min(1).nullable(),
  email: z.string().email(),
});

// Password update schema
const PasswordUpdateSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8),
  confirmPassword: z.string(),
});

// Combined schema that accepts either profile or password update
const UpdateUserSchema = z.union([ProfileUpdateSchema, PasswordUpdateSchema]);

export async function POST(req: Request) {
  try {
    const session = await auth();

    if (!session?.user) {
      return new NextResponse('Unauthorized', { status: 401 });
    }

    const body = await req.json();

    const validatedData = UpdateUserSchema.parse(body);

    // Get current user with all fields
    const currentUser = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        emailVerified: true,
        passwordHash: true,
      },
    });

    if (!currentUser) {
      return new NextResponse('User not found', { status: 404 });
    }

    // Handle profile update
    if ('email' in validatedData) {
      // Check if email is being changed and if it's already taken
      if (validatedData.email !== currentUser.email) {
        const existingUser = await prisma.user.findUnique({
          where: { email: validatedData.email },
        });

        if (existingUser) {
          return new NextResponse('Email already taken', { status: 400 });
        }
      }

      // Update profile
      const updatedUser = await prisma.user.update({
        where: { id: session.user.id },
        data: {
          name: validatedData.name,
          email: validatedData.email,
        },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          emailVerified: true,
        },
      });

      return NextResponse.json(updatedUser);
    }

    // Handle password update
    if ('currentPassword' in validatedData) {
      if (!currentUser.passwordHash) {
        return new NextResponse('Current password not set', { status: 400 });
      }

      const isValidPassword = await bcrypt.compare(
        validatedData.currentPassword,
        currentUser.passwordHash
      );

      if (!isValidPassword) {
        return new NextResponse('Current password is incorrect', {
          status: 400,
        });
      }

      // Hash new password
      const passwordHash = await bcrypt.hash(validatedData.newPassword, 10);

      // Update password
      const updatedUser = await prisma.user.update({
        where: { id: session.user.id },
        data: { passwordHash },
      });

      return NextResponse.json(updatedUser);
    }

    return new NextResponse('Invalid request', { status: 400 });
  } catch (error) {
    console.error('[USER_UPDATE]', error);
    if (error instanceof z.ZodError) {
      return new NextResponse('Invalid request data', { status: 422 });
    }

    return new NextResponse('Internal error', { status: 500 });
  }
}
