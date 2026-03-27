import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth/auth';
import { prisma } from '@/lib/prisma';

type UserConsentData = {
  chatbotConsent: boolean | null;
  chatbotConsentAt: Date | null;
};

export async function GET() {
  try {
    const session = await auth();
    
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Use a more targeted query to only get the consent fields
    const user: UserConsentData | null = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { 
        chatbotConsent: true,
        chatbotConsentAt: true 
      }
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    return NextResponse.json({
      chatbotConsent: user.chatbotConsent,
      chatbotConsentAt: user.chatbotConsentAt
    });

  } catch (error) {
    console.error('Error fetching user consent:', error);
    
    // Check if error is related to missing schema columns
    if (error && typeof error === 'object' && 'message' in error) {
      const errorMessage = (error as Error).message;
      if (errorMessage.includes('chatbotConsent') || errorMessage.includes('chatbotConsentAt')) {
        return NextResponse.json({ 
          error: 'Database schema outdated', 
          details: 'Please run database migration to add chatbot consent columns',
          migration: 'Run: npx tsx scripts/check-database-schema.ts'
        }, { status: 500 });
      }
    }
    
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { chatbotConsent } = await request.json();

    // Convert string values to boolean
    let consentValue: boolean;
    if (chatbotConsent === 'agreed' || chatbotConsent === true) {
      consentValue = true;
    } else if (chatbotConsent === 'refused' || chatbotConsent === false) {
      consentValue = false;
    } else {
      return NextResponse.json({ error: 'Invalid consent value' }, { status: 400 });
    }

    const user: UserConsentData = await prisma.user.update({
      where: { email: session.user.email },
      data: {
        chatbotConsent: consentValue,
        chatbotConsentAt: new Date()
      },
      select: {
        chatbotConsent: true,
        chatbotConsentAt: true
      }
    });

    return NextResponse.json({
      chatbotConsent: user.chatbotConsent,
      chatbotConsentAt: user.chatbotConsentAt
    });

  } catch (error) {
    console.error('Error updating user consent:', error);
    
    // Check if error is related to missing schema columns
    if (error && typeof error === 'object' && 'message' in error) {
      const errorMessage = (error as Error).message;
      if (errorMessage.includes('chatbotConsent') || errorMessage.includes('chatbotConsentAt')) {
        return NextResponse.json({ 
          error: 'Database schema outdated', 
          details: 'Please run database migration to add chatbot consent columns',
          migration: 'Run: npx tsx scripts/check-database-schema.ts'
        }, { status: 500 });
      }
    }
    
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
