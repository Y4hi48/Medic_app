import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(req: Request) {
  try {
    const { survey_id } = await req.json();

    if (!survey_id) {
      return NextResponse.json({ exists: false }, { status: 400 });
    }

    const survey = await prisma.animalSurvey.findUnique({
      where: { survey_id },
      select: {
        id: true,
        payment_status: true,
        status: true,
        email: true,
        firstname: true,
        lastname: true,
      },
    });

    if (!survey) {
      return NextResponse.json({ exists: false }, { status: 200 });
    }

    return NextResponse.json(
      {
        exists: true,
        survey: {
          id: survey.id,
          payment_status: survey.payment_status,
          status: survey.status,
          email: survey.email,
          firstname: survey.firstname,
          lastname: survey.lastname,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error checking survey status:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
