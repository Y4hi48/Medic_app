import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth/auth';
import { promisify } from 'util';
import { exec } from 'child_process';
import { prisma } from '@/lib/prisma';
import { SurveyStatus } from '@prisma/client';

const execAsync = promisify(exec);

export async function GET(req: Request) {
  try {
    // Check authentication and admin role
    const session = await auth();
    if (!session?.user || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get survey IDs from query parameters
    const { searchParams } = new URL(req.url);
    const surveyIdsParam = searchParams.get('survey_ids');

    if (!surveyIdsParam) {
      return NextResponse.json(
        { error: 'survey_ids parameter is required' },
        { status: 400 }
      );
    }

    const surveyIds = surveyIdsParam.split(',');
    const activeProcesses: Record<string, boolean> = {};
    const updatedSurveys: string[] = [];

    // Check if Python processes are running for each survey ID
    await Promise.all(
      surveyIds.map(async (surveyId) => {
        try {
          // Look for Python processes containing the survey ID
          const { stdout } = await execAsync(
            `ps aux | grep "python3\\|python" | grep "${surveyId}" | grep -v grep`
          );
          const isProcessRunning = stdout.trim().length > 0;
          activeProcesses[surveyId] = isProcessRunning;

          // If no process is running for a survey in IN_TRAITMENT status, update it to FAILED
          if (!isProcessRunning) {
            // First check if the survey is actually in IN_TRAITMENT status
            const survey = await prisma.survey.findUnique({
              where: { survey_id: surveyId },
              select: { status: true },
            });

            if (survey && survey.status === SurveyStatus.IN_TRAITMENT) {
              // Update the survey status to FAILED
              await prisma.survey.update({
                where: { survey_id: surveyId },
                data: { status: SurveyStatus.FAILED },
              });

              updatedSurveys.push(surveyId);
              console.log(
                `Updated survey ${surveyId} status to FAILED (no running process found)`
              );
            }
          }
        } catch {
          // If no process is found, grep returns error code 1
          activeProcesses[surveyId] = false;

          // Check and update survey status
          try {
            const survey = await prisma.survey.findUnique({
              where: { survey_id: surveyId },
              select: { status: true },
            });

            if (survey && survey.status === SurveyStatus.IN_TRAITMENT) {
              // Update the survey status to FAILED
              await prisma.survey.update({
                where: { survey_id: surveyId },
                data: { status: SurveyStatus.FAILED },
              });

              updatedSurveys.push(surveyId);
              console.log(
                `Updated survey ${surveyId} status to FAILED (no running process found)`
              );
            }
          } catch (dbError) {
            console.error(`Failed to update survey ${surveyId}:`, dbError);
          }
        }
      })
    );

    return NextResponse.json({
      activeProcesses,
      updatedSurveys,
    });
  } catch (error) {
    console.error('Error checking processes:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
