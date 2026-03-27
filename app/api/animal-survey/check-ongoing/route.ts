import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { SurveyStatus, PaymentStatus } from '@prisma/client';

export async function POST(req: Request) {
  try {
    const { email } = await req.json();

    if (!email) {
      return NextResponse.json({ error: 'Email required' }, { status: 400 });
    }

    // Find only paid and non-completed surveys for this email
    const surveys = await prisma.animalSurvey.findMany({
      where: {
        email,
        status: {
          not: {
            in: [SurveyStatus.COMPLETED, SurveyStatus.FAILED],
          },
        },
        payment_status: PaymentStatus.PAID,
      },
      orderBy: [
        {
          status: 'desc', // IN_PROGRESS comes before PENDING
        },
        {
          date_creation: 'desc', // Most recent first
        },
      ],
    });

    return NextResponse.json({ surveys });
  } catch (error) {
    console.error('[SURVEY_CHECK_ONGOING]', error);
    return NextResponse.json({ error: 'Internal Error' }, { status: 500 });
  }
}
