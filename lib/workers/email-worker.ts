import { Worker, Job } from 'bullmq';
import { redisConnection } from '../queues/config';
import { EmailJobData, EMAIL_JOBS, ReminderEmailJob, FeedbackEmailJob } from '../queues/email-queue';
import { prisma } from '@/lib/prisma';
import { EmailTaskType, EmailTaskStatus } from '@prisma/client';
import sgMail from '@sendgrid/mail';
import { emitEmailStatusChange } from '@/lib/events/survey-event-helpers';

sgMail.setApiKey(process.env.SENDGRID_API_KEY || '');

// Email template helpers (moved from cron job)
async function getTemplateId(
  templateType: 'feedback' | 'reminder',
  lang: string
): Promise<string> {
  const baseLanguage = lang.split('-')[0].toLowerCase();
  const key = `email_template_${templateType}`;

  const config = await prisma.configValue.findUnique({
    where: {
      key_language: {
        key: key,
        language: baseLanguage,
      },
    },
  });

  if (config && config.value) {
    return config.value;
  }

  throw new Error(
    `Template not found in database for key: ${key} and language: ${baseLanguage}`
  );
}

async function sendEmail(
  toEmail: string,
  templateId: string,
  subject: string
): Promise<void> {
  const msg: sgMail.MailDataRequired = {
    to: toEmail,
    from: process.env.SENDGRID_EMAIL_FROM || 'AI DiagMe <noreply@aidiagme.com>',
    subject,
    templateId,
  };

  // Only add BCC in production environment and if the variable is set
  // if (process.env.NODE_ENV === 'production') {
  //   const bccEmail = process.env.NEXT_PUBLIC_BCC_EMAIL;
  //   if (bccEmail) {
  //     msg.bcc = [{ email: bccEmail }];
  //   }
  // }

  await sgMail.send(msg);
}

// Database logging functions
async function logEmailToDatabase(
  surveyId: string, 
  type: EmailTaskType, 
  status: EmailTaskStatus,
  error?: string
) {
  try {
    // Try to update existing record first
    const updated = await prisma.emailTask.updateMany({
      where: {
        surveyId,
        type,
        status: EmailTaskStatus.PENDING,
      },
      data: {
        status,
        ...(status === EmailTaskStatus.SENT && { sentAt: new Date() }),
        ...(status === EmailTaskStatus.CANCELLED && { cancelledAt: new Date() }),
        ...(status === EmailTaskStatus.FAILED && { error, attempts: 3 }),
      },
    });

    // If no existing record, create new one
    if (updated.count === 0) {
      await prisma.emailTask.create({
        data: {
          surveyId,
          type,
          status,
          scheduledFor: new Date(),
          ...(status === EmailTaskStatus.SENT && { sentAt: new Date() }),
          ...(status === EmailTaskStatus.CANCELLED && { cancelledAt: new Date() }),
          ...(status === EmailTaskStatus.FAILED && { error, attempts: 3 }),
        },
      });
    }

    console.log(`📝 DB Log: ${type} ${status} for survey ${surveyId}`);
  } catch (dbError) {
    console.error('Failed to log to EmailTask table:', dbError);
    // Don't throw - database logging shouldn't break email processing
  }
}

// Job processors
async function processReminderEmail(job: Job<ReminderEmailJob>) {
  const { surveyId, email, lang } = job.data;
  
  console.log(`Processing reminder email for survey: ${surveyId}`);
  
  // Double-check survey payment status
  const survey = await prisma.survey.findUnique({
    where: { survey_id: surveyId },
    select: { payment_status: true, survey_id: true, userId: true }
  });
  
  if (!survey) {
    throw new Error(`Survey ${surveyId} not found`);
  }
  
  if (survey.payment_status !== 'UNPAID') {
    console.log(`Skipping reminder for survey ${surveyId} - already paid`);
    await logEmailToDatabase(surveyId, EmailTaskType.SURVEY_REMINDER, EmailTaskStatus.CANCELLED);
    // Emit email status change event
    emitEmailStatusChange(surveyId, survey.userId, 'SURVEY_REMINDER', 'PENDING', 'CANCELLED');
    return { skipped: true, reason: 'already_paid' };
  }
  
  const templateId = await getTemplateId('reminder', lang);
  const subject = 'Vous avez oublié quelque chose!';
  
  await sendEmail(email, templateId, subject);
  await logEmailToDatabase(surveyId, EmailTaskType.SURVEY_REMINDER, EmailTaskStatus.SENT);
  
  // Emit email status change event
  emitEmailStatusChange(surveyId, survey.userId, 'SURVEY_REMINDER', 'PENDING', 'SENT');
  
  console.log(`Reminder email sent successfully for survey: ${surveyId}`);
  return { sent: true, surveyId, email };
}

async function processFeedbackEmail(job: Job<FeedbackEmailJob>) {
  const { surveyId, email, lang } = job.data;
  
  console.log(`Processing feedback email for survey: ${surveyId}`);
  
  // Get survey info including userId for event emission
  const survey = await prisma.survey.findUnique({
    where: { survey_id: surveyId },
    select: { userId: true }
  });
  
  if (!survey) {
    throw new Error(`Survey ${surveyId} not found`);
  }
  
  const templateId = await getTemplateId('feedback', lang);
  const subject = 'Votre avis compte!';
  
  await sendEmail(email, templateId, subject);
  await logEmailToDatabase(surveyId, EmailTaskType.SURVEY_FEEDBACK, EmailTaskStatus.SENT);
  
  // Emit email status change event
  emitEmailStatusChange(surveyId, survey.userId, 'SURVEY_FEEDBACK', 'PENDING', 'SENT');
  
  console.log(`Feedback email sent successfully for survey: ${surveyId}`);
  return { sent: true, surveyId, email };
}

// Main job processor
async function processEmailJob(job: Job<EmailJobData>) {
  try {
    switch (job.name) {
      case EMAIL_JOBS.SEND_REMINDER:
        return await processReminderEmail(job as Job<ReminderEmailJob>);
      
      case EMAIL_JOBS.SEND_FEEDBACK:
        return await processFeedbackEmail(job as Job<FeedbackEmailJob>);
        
      default:
        throw new Error(`Unknown job type: ${job.name}`);
    }
  } catch (error) {
    console.error(`Error processing email job ${job.id}:`, error);
    
    // Log failure to database
    const { surveyId } = job.data;
    const type = job.name === EMAIL_JOBS.SEND_REMINDER 
      ? EmailTaskType.SURVEY_REMINDER 
      : EmailTaskType.SURVEY_FEEDBACK;
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    
    await logEmailToDatabase(surveyId, type, EmailTaskStatus.FAILED, errorMessage);
    
    // Get userId and emit email status change event for failure
    try {
      const survey = await prisma.survey.findUnique({
        where: { survey_id: surveyId },
        select: { userId: true }
      });
      
      if (survey) {
        const emailType = type === EmailTaskType.SURVEY_REMINDER ? 'SURVEY_REMINDER' : 'SURVEY_FEEDBACK';
        emitEmailStatusChange(surveyId, survey.userId, emailType, 'PENDING', 'FAILED');
      }
    } catch (eventError) {
      console.error('Failed to emit email status change event:', eventError);
      // Don't throw - event emission failure shouldn't break the error handling
    }
    
    throw error; // Re-throw to trigger retry mechanism
  }
}

// Create and export the worker
export const emailWorker = new Worker<EmailJobData>(
  'email-processing',
  processEmailJob,
  {
    connection: redisConnection,
    concurrency: 5, // Process up to 5 emails simultaneously
    limiter: {
      max: 10,      // Max 10 emails
      duration: 1000, // Per second (respects SendGrid limits)
    },
  }
);

// Worker event handlers for monitoring
emailWorker.on('completed', (job, returnvalue) => {
  console.log(`✅ Email job ${job.id} completed:`, returnvalue);
});

emailWorker.on('failed', (job, err) => {
  console.error(`❌ Email job ${job?.id} failed:`, err.message);
});

emailWorker.on('stalled', (jobId) => {
  console.warn(`⚠️ Email job ${jobId} stalled`);
});

// Graceful shutdown handler
async function gracefulShutdown(signal: string) {
  console.log(`📧 Received ${signal}, shutting down email worker...`);
  await emailWorker.close();
  process.exit(0);
}

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM')); 