import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { PaymentStatus, SurveyStatus } from "@prisma/client";
import { emitSurveyStatusChange, emitPaymentUpdated } from '@/lib/events/survey-event-helpers';

export async function POST(req: Request) {
  try {
    const { survey_id, session_id } = await req.json();

    if (!survey_id) {
      return new NextResponse("Survey ID required", { status: 400 });
    }

    // Update survey response with payment status
    const updatedSurvey = await prisma.survey.update({
      where: {
        survey_id: survey_id, // Now we can use survey_id directly since it's unique
      },
      data: {
        payment_status: PaymentStatus.PAID,
        session_id: session_id,
        status: SurveyStatus.IN_PROGRESS,
      },
    });

    // 🚀 Emit events for payment and status change
    emitPaymentUpdated(survey_id, updatedSurvey.userId, 'PAID');
    emitSurveyStatusChange(survey_id, updatedSurvey.userId, 'PENDING', 'IN_PROGRESS');

    return NextResponse.json({
      success: true,
      status: updatedSurvey.status,
      payment_status: updatedSurvey.payment_status,
    });
  } catch (error) {
    console.error("[UPDATE_PAYMENT_STATUS]", error);
    return new NextResponse("Failed to update payment status", { status: 500 });
  }
}
