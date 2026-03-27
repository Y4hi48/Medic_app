import { SurveyStatus } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';
import winston from 'winston';
import { dashboardEvents } from '@/lib/events/dashboard-events';

// Logger configuration
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  defaultMeta: { service: 'iadiagme_log' },
  transports: [
    new winston.transports.File({
      filename: '../logs/error.log',
      level: 'error',
    }),
    new winston.transports.File({ filename: '../logs/combined.log' }),
  ],
});

logger.add(
  new winston.transports.Console({
    format: winston.format.simple(),
  })
);

interface AnalysisResultMetadata {
  metadata?: {
    server?: string;
  };
}

// Create a separate processing registry for retry treatment
const retryProcessingRegistry = new Set<string>();

export async function POST(req: Request) {
  let survey_id: string | undefined;

  try {
    const data = await req.json();
    survey_id = data.survey_id;
    const serverConfig = data.server; // Extract server config from request

    if (!survey_id) {
      return NextResponse.json(
        { success: false, error: 'Survey ID is required' },
        { status: 400 }
      );
    }

    // Check if this survey is already being retried
    if (retryProcessingRegistry.has(survey_id)) {
      logger.info('Skipping duplicate retry request', {
        survey_id,
        already_processing: true,
      });
      return NextResponse.json({
        success: true,
        message: 'Survey is already being retried',
      });
    }

    // Register this survey as being retried
    retryProcessingRegistry.add(survey_id);
    logger.info('Survey added to retry processing registry', { survey_id });

    // Get the survey data
    const survey = await prisma.survey.findUnique({
      where: { survey_id },
      include: {
        user: {
          select: {
            email: true,
          },
        },
        analysisResult: true,
      },
    });

    if (!survey) {
      return NextResponse.json(
        { success: false, error: 'Survey not found' },
        { status: 404 }
      );
    }

    const serverToUse =
      serverConfig ||
      (survey.analysisResult as AnalysisResultMetadata)?.metadata?.server;

    // Update survey status to IN_TRAITMENT
    const updatedSurveyInProgress = await prisma.survey.update({
      where: { survey_id },
      data: { status: SurveyStatus.IN_TRAITMENT },
    });

    // 🚀 Emit dashboard update event
    dashboardEvents.emitDashboardUpdate({
      type: 'survey_status_changed',
      data: {
        surveyId: survey_id,
        userId: updatedSurveyInProgress.userId,
        oldStatus: 'FAILED', // Previous status
        newStatus: 'IN_TRAITMENT',
        timestamp: new Date(),
      },
    });

    // Call the treatment endpoint (now uses fire-and-forget, so no timeout issues)
    const response = await fetch(
      `${process.env.NEXT_PUBLIC_HOST}/api/survey/traitment`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          survey_id: survey.survey_id,
          email: survey.user.email,
          age: survey.age,
          sexe: survey.sexe,
          poids: survey.poids,
          taille: survey.taille,
          alcool: survey.alcool,
          allergie: survey.allergie,
          fume: survey.fume,
          physique: survey.physique,
          regime: survey.regime,
          antecedents_medicaux: survey.antecedents_medicaux,
          medicament_en_cours: survey.medicament_en_cours,
          symptomes_actuels: survey.symptomes_actuels,
          antecedents_familiaux: survey.antecedents_familiaux,
          nameandfirstname: `${survey.firstname || ''} ${
            survey.lastname || ''
          }`.trim(),
          raison: survey.raison,
          lang: survey.lang,
          unit_poids: survey.unit_poids,
          unit_taille: survey.unit_taille,
          firstname: survey.firstname,
          lastname: survey.lastname,
          skipEmails: true,
          server: serverToUse, // Pass server config to the treatment endpoint
        }),
      }
    );

    if (!response.ok) {
      let errorBody = `HTTP error ${response.status} from /api/survey/traitment`;
      try {
        const textBody = await response.text();
        errorBody = textBody;
        if (
          response.headers.get('content-type')?.includes('application/json')
        ) {
          const errorData = JSON.parse(textBody);
          errorBody = errorData.error || JSON.stringify(errorData);
        }
      } catch (e) {
        logger.warn(
          'Failed to parse error response body from /api/survey/traitment',
          {
            originalError: (e as Error).message,
            responseStatus: response.status,
            survey_id,
          }
        );
      }
      throw new Error(
        `Treatment API call failed: ${errorBody.substring(0, 500)}`
      ); // Log part of the body if it's long
    }

    // Wait for the response data
    let responseData;
    try {
      responseData = await response.json();
    } catch (e) {
      const textBody = await response.text();
      logger.error(
        'Failed to parse successful treatment response as JSON from /api/survey/traitment',
        {
          error: (e as Error).message,
          responseBodyPreview: textBody.substring(0, 200),
          survey_id,
        }
      );
      throw new Error(
        `Treatment API (/api/survey/traitment) returned non-JSON response: ${textBody.substring(
          0,
          100
        )}...`
      );
    }
    logger.info('Treatment response from /api/survey/traitment:', {
      responseData,
      survey_id,
    });

    // Check if the treatment was successful
    if (!responseData.success) {
      throw new Error(
        `Treatment failed: ${responseData.error || 'Unknown error'}`
      );
    }

    // Treatment endpoint now handles completion, status updates, and events in background
    // Just log that retry was initiated successfully
    logger.info('Survey retry initiated successfully', { survey_id });
    return NextResponse.json({ success: true, data: responseData });
  } catch (error) {
    logger.error('Error retrying treatment:', error);

    // Try to update the survey status to FAILED if we have the survey_id
    if (survey_id) {
      try {
        const updatedSurveyFailed = await prisma.survey.update({
          where: {
            survey_id: survey_id,
          },
          data: {
            status: SurveyStatus.FAILED,
          },
        });

        // 🚀 Emit failure event
        dashboardEvents.emitDashboardUpdate({
          type: 'survey_status_changed',
          data: {
            surveyId: survey_id,
            userId: updatedSurveyFailed.userId,
            oldStatus: 'IN_TRAITMENT',
            newStatus: 'FAILED',
            timestamp: new Date(),
          },
        });

        logger.info(`Survey status updated to FAILED: ${survey_id}`);
        // Log activity for survey failure on retry
        if (updatedSurveyFailed) {
          await prisma.activityLog.create({
            data: {
              userId: updatedSurveyFailed.userId,
              type: 'survey_failed',
              surveyId: updatedSurveyFailed.id,
              details: `Survey (ID: ${updatedSurveyFailed.survey_id}) failed processing after retry.`,
            },
          });
        }
      } catch (updateError) {
        logger.error(`Failed to update survey status: ${updateError}`);
      }
    }

    return NextResponse.json(
      { success: false, error: (error as Error).message },
      { status: 500 }
    );
  } finally {
    // Always remove the survey from the retry processing registry when done
    if (survey_id) {
      retryProcessingRegistry.delete(survey_id);
      logger.info('Survey removed from retry processing registry', {
        survey_id,
      });
    }
  }
}
