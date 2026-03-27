import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { PaymentStatus, SurveyStatus } from '@prisma/client';
import Stripe from 'stripe';
import { emitSurveyStatusChange, emitPaymentUpdated } from '@/lib/events/survey-event-helpers';
import { cancelReminderEmail, scheduleFeedbackEmail } from '@/lib/queues/email-queue';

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
    const updatedSurvey = await prisma.survey.update({
      where: {
        survey_id: surveyId,
      },
      data: {
        payment_status: PaymentStatus.PAID,
        date_payment: new Date(),
        session_id: sessionId,
        status: SurveyStatus.IN_PROGRESS,
      },
    });

    // 📧 Cancel the pending reminder email in BullMQ queue
    try {
      await cancelReminderEmail(updatedSurvey.survey_id);
      console.log(`📧 Cancelled reminder email for survey: ${updatedSurvey.survey_id}`);
    } catch (queueError) {
      console.error('Failed to cancel reminder email:', queueError);
      // Don't fail the payment verification if email cancellation fails
    }

    // If the survey is already completed, schedule the feedback email.
    // This can happen if the user completes the survey then pays.
    if (updatedSurvey.status === SurveyStatus.COMPLETED) {
      const twentyFourHoursDelay = 24 * 60 * 60 * 1000; // Production: 24 hours
      // const oneMinuteDelay = 1 * 60 * 1000; // Development: 1 minute
      
      try {
        await scheduleFeedbackEmail(
          updatedSurvey.survey_id,
          updatedSurvey.email || '',
          updatedSurvey.lang,
          twentyFourHoursDelay
        );
        console.log(`📧 Feedback email scheduled for survey: ${updatedSurvey.survey_id}`);
      } catch (queueError) {
        console.error('Failed to schedule feedback email:', queueError);
        // Don't fail the payment verification if email scheduling fails
      }
    }

    // 🚀 Emit events for payment and status change
    emitPaymentUpdated(surveyId, updatedSurvey.userId, 'PAID');
    emitSurveyStatusChange(surveyId, updatedSurvey.userId, 'PENDING', 'IN_PROGRESS');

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
