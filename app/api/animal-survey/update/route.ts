import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(req: Request) {
  try {
    const { survey_id, step, data } = await req.json();

    if (!survey_id || !step || !data) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Get the current survey
    const survey = await prisma.animalSurvey.findUnique({
      where: { survey_id },
    });

    if (!survey) {
      return NextResponse.json({ error: 'Survey not found' }, { status: 404 });
    }

    // Update the survey with the step data
    const updatedSurvey = await prisma.animalSurvey.update({
      where: { survey_id },
      data: {
        ...data,
        status: 'IN_PROGRESS',
      },
    });

    return NextResponse.json({ success: true, survey: updatedSurvey });
  } catch (error) {
    console.error('Error updating survey:', error);
    return NextResponse.json(
      { error: 'Failed to update survey' },
      { status: 500 }
    );
  }
}
