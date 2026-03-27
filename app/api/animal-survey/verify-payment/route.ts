import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { PaymentStatus, SurveyStatus } from '@prisma/client';
import Stripe from 'stripe';

// Initialize Stripe only if API key is available
const stripe = process.env.STRIPE_SECRET_KEY 
  ? new Stripe(process.env.STRIPE_SECRET_KEY, {
      apiVersion: '2025-02-24.acacia',
    })
  : null;

export async function POST(req: Request) {
  try {
    const { sessionId, surveyId } = await req.json();

    if (!sessionId || !surveyId) {
      return new NextResponse('Session ID and Survey ID required', {
        status: 400,
      });
    }

    // Check if Stripe is configured
    if (!stripe) {
      return NextResponse.json({
        success: false,
        message: 'Payment processing not configured',
      }, { status: 503 });
    }

    // Verify the payment session with Stripe
    const session = await stripe.checkout.sessions.retrieve(sessionId);

    if (session.payment_status !== 'paid') {
      return NextResponse.json({
        success: false,
        message: 'Payment not completed',
      });
    }

    // Update survey response with payment status
    const updatedSurvey = await prisma.animalSurvey.update({
      where: {
        survey_id: surveyId,
      },
      data: {
        payment_status: PaymentStatus.PAID,
        session_id: sessionId,
        status: SurveyStatus.IN_PROGRESS,
      },
    });

    return NextResponse.json({
      success: true,
      status: updatedSurvey.status,
      payment_status: updatedSurvey.payment_status,
    });
  } catch (error) {
    console.error('[VERIFY_PAYMENT]', error);
    return new NextResponse('Failed to verify payment', { status: 500 });
  }
}
