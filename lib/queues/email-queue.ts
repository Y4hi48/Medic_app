import { Queue } from 'bullmq';
import { queueConfig, isQueueEnabled } from './config';
import { prisma } from '@/lib/prisma';
import { EmailTaskType, EmailTaskStatus } from '@prisma/client';
import { emitEmailStatusChange } from '@/lib/events/survey-event-helpers';

// Job data interfaces
export interface ReminderEmailJob {
  surveyId: string;
  email: string;
  lang: string;
}

export interface FeedbackEmailJob {
  surveyId: string;
  email: string;
  lang: string;
}

export type EmailJobData = ReminderEmailJob | FeedbackEmailJob;

// Job names
export const EMAIL_JOBS = {
  SEND_REMINDER: 'send-reminder',
  SEND_FEEDBACK: 'send-feedback',
} as const;

// Create the email queue only if Redis is configured
let emailQueue: Queue<EmailJobData> | null = null;

// Only attempt to create queue if Redis is enabled and not in build mode
if (isQueueEnabled) {
  try {
    emailQueue = new Queue<EmailJobData>('email-processing', queueConfig);
    console.log('📧 Email queue initialized successfully');
  } catch (error) {
    console.warn('📧 Email queue disabled - Redis connection failed:', error);
    emailQueue = null;
  }
} else {
  console.log('📧 Email queue disabled - Redis not configured or in build mode');
}

export { emailQueue };

// Queue helper functions
export async function scheduleReminderEmail(
  surveyId: string,
  email: string,
  lang: string,
  delayInMs: number
) {
  const jobId = `reminder-${surveyId}`;
  const scheduledFor = new Date(Date.now() + delayInMs);
  
  try {
    // Add job to BullMQ queue only if available
    let job = null;
    if (emailQueue) {
      job = await emailQueue.add(
        EMAIL_JOBS.SEND_REMINDER,
        { surveyId, email, lang },
        {
          jobId, // Use consistent job ID for easy cancellation
          delay: delayInMs,
        }
      );
      console.log(`📧 BullMQ: Reminder email queued for survey ${surveyId} (Job ID: ${job.id})`);
    } else {
      console.warn(`⚠️ Email queue unavailable - reminder email for survey ${surveyId} not scheduled`);
    }

    // Log to database for audit trail
    try {
      await prisma.emailTask.create({
        data: {
          surveyId,
          type: EmailTaskType.SURVEY_REMINDER,
          status: EmailTaskStatus.PENDING,
          scheduledFor,
        },
      });
      console.log(`📝 DB: Reminder email scheduled for survey ${surveyId}`);
      
      // Get userId and emit email status change event
      const survey = await prisma.survey.findUnique({
        where: { survey_id: surveyId },
        select: { userId: true }
      });
      
      if (survey) {
        emitEmailStatusChange(surveyId, survey.userId, 'SURVEY_REMINDER', 'NONE', 'PENDING');
      }
    } catch (dbError) {
      console.error('Failed to log email scheduling to database:', dbError);
      // Don't fail the job scheduling if database logging fails
    }

    return job;
  } catch (error) {
    console.error(`Failed to schedule reminder email for survey ${surveyId}:`, error);
    throw error;
  }
}

export async function scheduleFeedbackEmail(
  surveyId: string,
  email: string,
  lang: string,
  delayInMs: number
) {
  // Check if feedback email already exists for this survey
  const existingFeedback = await prisma.emailTask.findFirst({
    where: {
      surveyId,
      type: EmailTaskType.SURVEY_FEEDBACK,
      status: {
        in: [EmailTaskStatus.PENDING, EmailTaskStatus.SENT] // Don't schedule if already pending or sent
      }
    }
  });

  if (existingFeedback) {
    console.log(`📝 DB: Feedback email already exists for survey ${surveyId} with status ${existingFeedback.status}`);
    return null; // Don't schedule duplicate
  }

  const jobId = `feedback-${surveyId}`;
  const scheduledFor = new Date(Date.now() + delayInMs);
  
  try {
    // Add job to BullMQ queue only if available
    let job = null;
    if (emailQueue) {
      job = await emailQueue.add(
        EMAIL_JOBS.SEND_FEEDBACK,
        { surveyId, email, lang },
        {
          jobId,
          delay: delayInMs,
        }
      );
      console.log(`📧 BullMQ: Feedback email queued for survey ${surveyId} (Job ID: ${job.id})`);
    } else {
      console.warn(`⚠️ Email queue unavailable - feedback email for survey ${surveyId} not scheduled`);
    }

    // Log to database for audit trail
    try {
      await prisma.emailTask.create({
        data: {
          surveyId,
          type: EmailTaskType.SURVEY_FEEDBACK,
          status: EmailTaskStatus.PENDING,
          scheduledFor,
        },
      });
      console.log(`📝 DB: Feedback email scheduled for survey ${surveyId}`);
      
      // Get userId and emit email status change event
      const survey = await prisma.survey.findUnique({
        where: { survey_id: surveyId },
        select: { userId: true }
      });
      
      if (survey) {
        emitEmailStatusChange(surveyId, survey.userId, 'SURVEY_FEEDBACK', 'NONE', 'PENDING');
      }
    } catch (dbError) {
      console.error('Failed to log email scheduling to database:', dbError);
      // Don't fail the job scheduling if database logging fails
    }

    return job;
  } catch (error) {
    console.error(`Failed to schedule feedback email for survey ${surveyId}:`, error);
    throw error;
  }
}

// Helper function to check if feedback email should be scheduled
export async function shouldScheduleFeedbackEmail(surveyId: string): Promise<boolean> {
  // Check if feedback email already exists for this survey
  const existingFeedback = await prisma.emailTask.findFirst({
    where: {
      surveyId,
      type: EmailTaskType.SURVEY_FEEDBACK,
      status: {
        in: [EmailTaskStatus.PENDING, EmailTaskStatus.SENT] // Don't schedule if already pending or sent
      }
    }
  });

  return !existingFeedback; // Return true if no existing feedback email
}

export async function cancelReminderEmail(surveyId: string) {
  const jobId = `reminder-${surveyId}`;
  
  try {
    // Remove delayed job from BullMQ only if available
    if (emailQueue) {
      const job = await emailQueue.getJob(jobId);
      if (job) {
        await job.remove();
        console.log(`📧 BullMQ: Cancelled reminder email for survey ${surveyId}`);
      }
    } else {
      console.warn(`⚠️ Email queue unavailable - cannot cancel reminder email for survey ${surveyId}`);
    }
    
    // Delete database record (no need to keep cancelled reminders)
    try {
      await prisma.emailTask.deleteMany({
        where: {
          surveyId,
          type: EmailTaskType.SURVEY_REMINDER,
          status: EmailTaskStatus.PENDING,
        },
      });
      console.log(`📝 DB: Reminder email record deleted for survey ${surveyId}`);
    } catch (dbError) {
      console.error('Failed to delete reminder email record from database:', dbError);
    }
  } catch (error) {
    console.error(`Failed to cancel reminder email for survey ${surveyId}:`, error);
    throw error;
  }
}

export async function cancelFeedbackEmail(surveyId: string) {
  const jobId = `feedback-${surveyId}`;
  
  try {
    // Remove delayed job from BullMQ only if available
    if (emailQueue) {
      const job = await emailQueue.getJob(jobId);
      if (job) {
        await job.remove();
        console.log(`📧 BullMQ: Cancelled feedback email for survey ${surveyId}`);
      }
    } else {
      console.warn(`⚠️ Email queue unavailable - cannot cancel feedback email for survey ${surveyId}`);
    }
    
    // Update database record
    try {
      await prisma.emailTask.updateMany({
        where: {
          surveyId,
          type: EmailTaskType.SURVEY_FEEDBACK,
          status: EmailTaskStatus.PENDING,
        },
        data: {
          status: EmailTaskStatus.CANCELLED,
          cancelledAt: new Date(),
        },
      });
      console.log(`📝 DB: Feedback email cancelled for survey ${surveyId}`);
      
      // Get userId and emit email status change event
      const survey = await prisma.survey.findUnique({
        where: { survey_id: surveyId },
        select: { userId: true }
      });
      
      if (survey) {
        emitEmailStatusChange(surveyId, survey.userId, 'SURVEY_FEEDBACK', 'PENDING', 'CANCELLED');
      }
    } catch (dbError) {
      console.error('Failed to log email cancellation to database:', dbError);
    }
  } catch (error) {
    console.error(`Failed to cancel feedback email for survey ${surveyId}:`, error);
    throw error;
  }
}

// Get queue stats for monitoring
export async function getEmailQueueStats() {
  try {
    if (!emailQueue) {
      return {
        waiting: 0,
        active: 0,
        completed: 0,
        failed: 0,
        delayed: 0,
        totalJobs: 0,
        queueEnabled: false,
      };
    }

    const waiting = await emailQueue.getWaiting();
    const active = await emailQueue.getActive();
    const completed = await emailQueue.getCompleted();
    const failed = await emailQueue.getFailed();
    const delayed = await emailQueue.getDelayed();
    
    return {
      waiting: waiting.length,
      active: active.length,
      completed: completed.length,
      failed: failed.length,
      delayed: delayed.length,
      totalJobs: waiting.length + active.length + completed.length + failed.length + delayed.length,
      queueEnabled: true,
    };
  } catch (error) {
    console.error('Failed to get email queue stats:', error);
    return {
      waiting: 0,
      active: 0,
      completed: 0,
      failed: 0,
      delayed: 0,
      totalJobs: 0,
      queueEnabled: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
} 