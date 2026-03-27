import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth/auth';
import fs from 'fs';
import path from 'path';
import sgMail from '@sendgrid/mail';
import winston from 'winston';
// import { getLegacyLocaleMap, ValidLocale } from '@/lib/lang/i18n';
import { scheduleFeedbackEmail, shouldScheduleFeedbackEmail } from '@/lib/queues/email-queue';
import { PaymentStatus, EmailTaskType, EmailTaskStatus } from '@prisma/client';
import { emitEmailStatusChange } from '@/lib/events/survey-event-helpers';
sgMail.setApiKey(process.env.SENDGRID_API_KEY as string);

// Helper function to convert simplified language to full locale
// function getFullLocaleFromLang(lang: string): ValidLocale {
//   const legacyLocaleMap = getLegacyLocaleMap();
//   return legacyLocaleMap[lang] || 'en-us'; // fallback to en-us
// }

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

// Function to get email configuration from database
async function getEmailConfig(key: string, lang: string) {
  // Normalize language code to base language (e.g., 'fr-fr' -> 'fr')
  const baseLanguage = lang.split('-')[0].toLowerCase();

  const configValue = await prisma.configValue.findUnique({
    where: { key_language: { key, language: baseLanguage } },
  });

  if (!configValue) {
    throw new Error(
      `Email config not found for key: ${key} and lang: ${baseLanguage}`
    );
  }

  return { subject: configValue.description, templateId: configValue.value };
}

// Helper function to log direct emails to EmailTask table
async function logDirectEmailToDatabase(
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

// Add the escapeForSendGrid function (around line 60, after getEmailConfig)
// function escapeForSendGrid(str: string): string {
//   if (!str) return '';
//   return str
//     .replace(/&/g, '&amp;')
//     .replace(/'/g, '&#39;')
//     .replace(/"/g, '&quot;')
//     .replace(/</g, '&lt;')
//     .replace(/>/g, '&gt;');
// }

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
      include: {
        user: {
          select: {
            email: true,
          },
        },
      },
    });

    if (!survey) {
      return NextResponse.json(
        { success: false, error: 'Survey not found' },
        { status: 404 }
      );
    }

    // Check if the PDF exists
    const pdfPath = path.join(
      process.cwd(),
      `uploads/patientAnalysis/${survey_id}/result/${survey_id}.pdf`
    );

    if (!fs.existsSync(pdfPath)) {
      return NextResponse.json(
        {
          success: false,
          error:
            'PDF file not found. Survey might not be completely processed.',
        },
        { status: 404 }
      );
    }

    // Normalize language code
    const lang = (survey.lang || 'fr').split('-')[0].toLowerCase();

    // Get email configuration
    // const { subject, templateId } = await getEmailConfig(
    //   'email_template_download_create_account',
    //   lang
    // );
    const { subject, templateId } = await getEmailConfig(
      'email_template_download',
      lang
    );

    // Read PDF file and encode to base64
    const pdfContent = fs.readFileSync(pdfPath).toString('base64');

    // Create email message - handle empty BCC properly
    const personalizations: { to: { email: string }[]; bcc?: { email: string }[] } = {
      to: [{ email: survey.user.email }],
    };

    // Only add BCC if the email is valid and not empty
    if (process.env.NEXT_PUBLIC_BCC_EMAIL && process.env.NEXT_PUBLIC_BCC_EMAIL.trim() !== '') {
      personalizations.bcc = [{ email: process.env.NEXT_PUBLIC_BCC_EMAIL.trim() }];
    }

    const msg = {
      personalizations: [personalizations],
      from:
        process.env.SENDGRID_EMAIL_FROM || 'AI DiagMe <noreply@aidiagme.com>',
      subject: subject ?? 'Ai diagme : Blood interpretation',
      templateId: templateId,
      dynamicTemplateData: {
        // url_download: `${process.env.NEXT_PUBLIC_HOST}/${getFullLocaleFromLang(lang)}/signup?email=${encodeURIComponent(survey.user.email)}&name=${encodeURIComponent(escapeForSendGrid((survey.firstname || '') + ' ' + (survey.lastname || '')).trim() || survey.user.email.split('@')[0])}`,
        url_download: `${process.env.NEXT_PUBLIC_HOST}/api/pdf/download-file?uuid=${survey_id}`,
      },
      attachments: [
        {
          content: pdfContent,
          filename: `${survey_id}.pdf`,
          type: 'application/pdf',
          disposition: 'attachment',
        },
      ],
    };

    // Send email
    try {
      await sgMail.send(msg);
      // Log to EmailTask table
      await logDirectEmailToDatabase(survey_id, EmailTaskType.SURVEY_DOWNLOAD);
    } catch (emailError) {
      logger.error('Error sending email:', emailError);
      // Log failed email to database
      await logDirectEmailToDatabase(survey_id, EmailTaskType.SURVEY_DOWNLOAD, EmailTaskStatus.FAILED);
      throw emailError; // Re-throw to be caught by outer catch
    }

    logger.info('Email sent manually by admin', {
      survey_id,
      admin: session.user.email,
      user_email: survey.user.email,
      bcc: process.env.NEXT_PUBLIC_BCC_EMAIL,
    });

    // Check if we should schedule feedback email after manual send
    if (survey.payment_status === PaymentStatus.PAID) {
      const shouldSchedule = await shouldScheduleFeedbackEmail(survey_id);
      if (shouldSchedule) {
        const twentyFourHoursDelay = 24 * 60 * 60 * 1000; // 24 hours
        try {
          await scheduleFeedbackEmail(
            survey_id,
            survey.user.email,
            lang,
            twentyFourHoursDelay
          );
          logger.info(`📧 Feedback email scheduled after manual send for survey: ${survey_id}`);
        } catch (queueError) {
          logger.error('Failed to schedule feedback email after manual send:', queueError);
          // Don't fail the email send if feedback scheduling fails
        }
      } else {
        logger.info(`📧 Feedback email not scheduled for survey ${survey_id} - already exists`);
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Email sent successfully',
    });
  } catch (error) {
    logger.error('Error sending email:', error);
    return NextResponse.json(
      { success: false, error: (error as Error).message },
      { status: 500 }
    );
  }
}
