import { prisma } from '@/lib/prisma';

export async function verifyToken(token: string) {
  try {
    // Find token in database
    const verificationToken = await prisma.verificationToken.findUnique({
      where: { token },
      include: { user: true },
    });

    // Check if token exists and is not expired
    if (!verificationToken || verificationToken.expires < new Date()) {
      return false;
    }

    return {
      email: verificationToken.user.email,
      userId: verificationToken.userId,
    };
  } catch (error) {
    console.error('Error verifying token:', error);
    return false;
  }
}
