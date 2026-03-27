import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

// Chatbot consent update schema
const ChatbotConsentSchema = z.object({
  consent: z.boolean(),
});

export async function POST(req: Request) {
  try {
    const session = await auth();

    if (!session?.user) {
      return new NextResponse('Unauthorized', { status: 401 });
    }

    const body = await req.json();
    const validatedData = ChatbotConsentSchema.parse(body);

    // Update user's chatbot consent
    const updatedUser = await prisma.user.update({
      where: { id: session.user.id },
      data: {
        chatbotConsent: validatedData.consent,
        chatbotConsentAt: new Date(),
      },
      select: {
        id: true,
        chatbotConsent: true,
        chatbotConsentAt: true,
      },
    });

    return NextResponse.json({
      success: true,
      data: updatedUser,
    });

  } catch (error) {
    console.error('Error updating chatbot consent:', error);
    
    if (error instanceof z.ZodError) {
      return new NextResponse('Invalid request data', { status: 400 });
    }

    return new NextResponse('Internal server error', { status: 500 });
  }
}

export async function GET() {
  try {
    const session = await auth();

    if (!session?.user) {
      return new NextResponse('Unauthorized', { status: 401 });
    }

    // Get user's current chatbot consent status
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        chatbotConsent: true,
        chatbotConsentAt: true,
      },
    });

    if (!user) {
      return new NextResponse('User not found', { status: 404 });
    }

    return NextResponse.json({
      success: true,
      data: user,
    });

  } catch (error) {
    console.error('Error getting chatbot consent:', error);
    return new NextResponse('Internal server error', { status: 500 });
  }
}
