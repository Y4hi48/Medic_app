import { prisma } from '@/lib/prisma';
import { EmailTaskType, EmailTaskStatus } from '@prisma/client';
import { emitEmailStatusChange } from '@/lib/events/survey-event-helpers';

// Helper function to log direct emails to EmailTask table
export async function logDirectEmailToDatabase(
  surveyId: string,
  type: EmailTaskType,
  status: EmailTaskStatus = EmailTaskStatus.SENT
) {
  try {
    await prisma.emailTask.create({
      data: {
        surveyId,
        type,
        status,
        scheduledFor: new Date(), // Direct emails are sent immediately
        ...(status === EmailTaskStatus.SENT && { sentAt: new Date() }),
        attempts: 1,
      },
    });
    console.log(`📝 DB: Direct email ${type} logged as ${status} for survey ${surveyId}`);
    
    // Get userId and emit email status change event
    const survey = await prisma.survey.findUnique({
      where: { survey_id: surveyId },
      select: { userId: true }
    });
    
    if (survey) {
      const emailType = type === EmailTaskType.SURVEY_DOWNLOAD ? 'SURVEY_DOWNLOAD' : 'SURVEY_COMMANDE';
      const oldStatus = status === EmailTaskStatus.SENT ? 'NONE' : 'NONE';
      const newStatus = status === EmailTaskStatus.SENT ? 'SENT' : 'FAILED';
      emitEmailStatusChange(surveyId, survey.userId, emailType, oldStatus, newStatus);
    }
  } catch (dbError) {
    console.error('Failed to log direct email to database:', dbError);
    // Don't throw - database logging shouldn't break email processing
  }
} 