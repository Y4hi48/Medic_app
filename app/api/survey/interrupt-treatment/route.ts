import { SurveyStatus } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';
import { promisify } from 'util';
import { exec } from 'child_process';
import { auth } from '@/lib/auth/auth';
import { emitSurveyStatusChange } from '@/lib/events/survey-event-helpers';

const execAsync = promisify(exec);

export async function POST(req: Request) {
  try {
    // Verify user is authenticated and is an admin
    const session = await auth();
    if (!session?.user || session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { survey_id } = await req.json();

    if (!survey_id) {
      return NextResponse.json(
        { success: false, error: 'Survey ID is required' },
        { status: 400 }
      );
    }

    // Get the survey data
    const survey = await prisma.survey.findUnique({
      where: { survey_id },
      select: { status: true },
    });

    if (!survey) {
      return NextResponse.json(
        { success: false, error: 'Survey not found' },
        { status: 404 }
      );
    }

    // Only proceed if survey is in treatment
    if (survey.status !== SurveyStatus.IN_TRAITMENT) {
      return NextResponse.json(
        { success: false, error: 'Survey is not currently in treatment' },
        { status: 400 }
      );
    }

    // Find and kill Python processes containing the survey ID
    try {
      // First find the process IDs
      const { stdout } = await execAsync(
        `ps aux | grep "python3\\|python" | grep "${survey_id}" | grep -v grep | awk '{print $2}'`
      );

      const processIds = stdout.trim().split('\n').filter(Boolean);

      if (processIds.length > 0) {
        // Kill all found processes
        await execAsync(`kill -9 ${processIds.join(' ')}`);
        console.log(
          `Killed Python processes for survey ${survey_id}: ${processIds.join(
            ', '
          )}`
        );
      } else {
        console.log(`No running processes found for survey ${survey_id}`);
      }
    } catch {
      // If grep doesn't find anything, it exits with code 1
      console.log(`No active processes found for survey ${survey_id}`);
    }

    // Update survey status to FAILED
    const interruptedSurvey = await prisma.survey.update({
      where: { survey_id },
      data: { status: SurveyStatus.FAILED },
    });

    // 🚀 Emit survey interruption event
    emitSurveyStatusChange(
      survey_id,
      interruptedSurvey.userId,
      'IN_TRAITMENT',
      'FAILED'
    );

    return NextResponse.json({
      success: true,
      message: 'Treatment process interrupted successfully',
    });
  } catch (error) {
    console.error('Error interrupting treatment:', error);
    return NextResponse.json(
      { success: false, error: (error as Error).message },
      { status: 500 }
    );
  }
}
