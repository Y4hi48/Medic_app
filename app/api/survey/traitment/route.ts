import { SurveyStatus, Survey, PaymentStatus, EmailTaskType, EmailTaskStatus } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { scheduleFeedbackEmail } from '@/lib/queues/email-queue';
import { exec } from 'child_process';
import { promisify } from 'util';
import fs from 'fs';
import path from 'path';
import sgMail from '@sendgrid/mail';
import winston from 'winston';
import {
  emitSurveyStatusChange
} from '@/lib/events/survey-event-helpers';
// import { getLegacyLocaleMap, ValidLocale } from '@/lib/lang/i18n';
import { logDirectEmailToDatabase } from '@/lib/email-utils';

const execAsync = promisify(exec);

sgMail.setApiKey(process.env.SENDGRID_API_KEY as string);

// Add the processing registry at the top level, outside of the POST function
// This will track which survey_ids are currently being processed
export const processingRegistry = new Set<string>();

// Helper function to convert simplified language to full locale
// function getFullLocaleFromLang(lang: string): ValidLocale {
//   const legacyLocaleMap = getLegacyLocaleMap();
//   return legacyLocaleMap[lang] || 'en-us'; // fallback to en-us
// }

// Function to get email subject and templateId from database
async function getEmailConfig(key: string, lang: string) {
  // Normalize language code to base language (e.g., 'fr-fr' -> 'fr')
  const baseLanguage = lang.split('-')[0].toLowerCase();

  const configValue = await prisma.configValue.findUnique({
    where: { key_language: { key, language: baseLanguage } },
  });

  if (!configValue) {
    throw new Error(
      `⚠ Email config not found for key: ${key} and lang: ${baseLanguage}`
    );
  }

  return { subject: configValue.description, templateId: configValue.value };
}



/**
 * Function to escape special characters in a string for safe shell usage.
 * @param {string} str - The string to escape.
 * @returns {string} - The escaped string.
 */
function escapeShellSpecialChars(str: string) {
  if (!str) return '';
  return str.replace(/(["'$`\\])/g, '\\$1');
}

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

// Verifie si les clés d'environnement
function validateEnv() {
  if (!process.env.SENDGRID_API_KEY)
    throw new Error('SENDGRID_API_KEY is not defined');
}

async function executePythonScript(script: string, args: string[] = []) {
  // Use the Python environment configured in .env with fallback to venv
  const pythonCommand = process.env.PYTHON_PATH || path.join(process.cwd(), 'venv', 'Scripts', 'python.exe');
  const scriptPath = path.join(process.cwd(), 'python', script);

  // Build command for cross-platform compatibility
  const command = `"${pythonCommand}" "${scriptPath}" ${args
    .map((arg) => `"${arg}"`)
    .join(' ')}`;

  // Add debug logging with truncation to avoid logging the entire prompt
  logger.info(`Current working directory: ${process.cwd()}`);
  logger.info(`Python command: ${pythonCommand}`);
  logger.info(`Script path: ${scriptPath}`);

  // Don't log the full command as it contains the prompt
  logger.info(`Executing script: ${script}`);

  // Only log the number of arguments and first few arguments (excluding prompt content)
  const loggableArgs = args
    .slice(0, 5)
    .map((arg) => (arg.length > 50 ? arg.substring(0, 50) + '...' : arg));
  logger.info(
    `Arguments count: ${args.length}, Sample args: ${JSON.stringify(
      loggableArgs
    )}...`
  );

  try {
    const { stdout, stderr } = await execAsync(command, {
      shell: '/bin/bash', // Explicitly use bash shell
    });

    // Log stdout for debugging - truncate if too long
    const truncatedStdout =
      stdout.length > 500 ? stdout.substring(0, 500) + '...' : stdout;
    logger.info(`stdout from ${script}: ${truncatedStdout}`);

    // Vérifier si stderr contient un message spécifique
    if (stderr && !stderr.includes('Ignoring this field and proceeding')) {
      logger.error(`stderr from ${script}: ${stderr}`);
    }

    return stdout;
  } catch (error) {
    const err = error as Error; // Assert the error type

    // Enhanced error logging
    logger.error(`Error executing ${script}:`);
    logger.error(`Error message: ${err.message}`);
    logger.error(`Error stack: ${err.stack}`);

    // Vérifier si l'erreur contient un message spécifique
    if (!err.message.includes('Ignoring this field and proceeding')) {
      logger.error(`Error executing ${script}: ${err.message}`);
    }

    throw err; // Rethrow the error for further handling
  }
}

interface SurveyData {
  survey_id: string;
  email?: string;
  age?: string;
  sexe?: string;
  poids?: string;
  taille?: string;
  alcool?: string;
  allergie?: string;
  fume?: string;
  physique?: string;
  regime?: string;
  antecedents_medicaux?: string;
  medicament_en_cours?: string;
  symptomes_actuels?: string;
  antecedents_familiaux?: string;
  filepassword?: string;
  nameandfirstname?: string;
  raison?: string;
  lang?: string;
  unit_poids?: string;
  unit_taille?: string;
  lastname?: string;
  firstname?: string;
  skipEmails?: boolean;
  server?: string;
}

async function handleFileProcessing(
  jsonData: SurveyData,
  generatedUuid: string,
  lang: string,
  server?: string
) {
  const normalizedLang = lang.split('-')[0].toLowerCase();

  // Check if OpenRouter is enabled first
  const openRouterConfig = await prisma.openRouterConfig.findFirst({
    where: { isEnabled: true },
    include: {
      modelRankings: {
        where: { isActive: true },
        orderBy: { rank: 'asc' },
      },
    },
  });

  let scriptName: string;
  let providerInfo: string;

  if (openRouterConfig && openRouterConfig.modelRankings.length > 0) {
    // Use OpenRouter
    scriptName = 'openrouterPDFSurvey.py';
    providerInfo = `OpenRouter with ${openRouterConfig.modelRankings.length} fallback models`;
    logger.info(
      `Using OpenRouter with ${openRouterConfig.modelRankings.length} configured models`
    );
  } else {
    // Fallback to traditional AI providers
    const activeConfig = await prisma.aIProviderConfig.findFirst({
      where: { isActive: true },
    });

    if (!activeConfig) {
      throw new Error(
        'No active AI model configuration found and OpenRouter is not enabled'
      );
    }

    scriptName =
      activeConfig.providerName === 'Google'
        ? 'geminiPDFSurvey.py'
        : 'claudePDFSurvey.py';
    providerInfo = `${activeConfig.providerName} - ${activeConfig.modelName}`;
    logger.info(
      `Using traditional provider: ${activeConfig.providerName} with model ${activeConfig.modelName}`
    );
  }

  // Validate and format arguments to match CLI format
  logger.info('Processing survey with data:', {
    uuid: generatedUuid,
    originalLang: lang,
    normalizedLang,
    age: jsonData.age,
    sexe: jsonData.sexe,
    poids: jsonData.poids,
    taille: jsonData.taille,
    unit_poids: jsonData.unit_poids,
    unit_taille: jsonData.unit_taille,
    provider: providerInfo,
  });

  const formattedTaille =
    jsonData.unit_taille === 'feet'
      ? `${String(jsonData.taille || '').replace('.', '′')}″`
      : `${jsonData.taille || ''} ${jsonData.unit_taille || ''}`.trim();

  const nameandfirstname = `${jsonData.firstname || ''} ${
    jsonData.lastname || ''
  }`.trim();

  const args = [
    generatedUuid,
    `${jsonData.age || ''}`,
    jsonData.sexe || '',
    `${jsonData.poids || ''} ${jsonData.unit_poids || ''}`.trim(),
    formattedTaille,
    jsonData.alcool || '',
    jsonData.allergie || '',
    jsonData.fume || '',
    jsonData.physique || '',
    jsonData.regime || '',
    jsonData.antecedents_medicaux || '',
    jsonData.medicament_en_cours || '',
    jsonData.symptomes_actuels || '',
    jsonData.antecedents_familiaux || '',
    jsonData.filepassword || '',
    nameandfirstname || '',
    jsonData.raison || '',
    normalizedLang,
  ];

  // Only log the UUID, not the actual content
  logger.info(
    `Executing Python script for survey '${generatedUuid}' with '${providerInfo}'`
  );

  const escapedArgs = args.map(escapeShellSpecialChars);

  // Add server argument if it exists
  const finalArgs = [...escapedArgs];
  if (server) {
    finalArgs.push('--server', server);
  }

  // Step 1: Generate JSON analysis with the appropriate script
  await executePythonScript(scriptName, finalArgs);

  // Step 2: Generate HTML from JSON
  const pythonHtmlArgs = [generatedUuid];
  if (server) {
    pythonHtmlArgs.push('--server', server);
  }
  await executePythonScript('generateHTMLSurvey.py', pythonHtmlArgs);

  // Step 3: Generate PDF from HTML
  await executePythonScript('generatePDFWeasy.py', [generatedUuid]);
}

// Function to process survey data and generate results
async function processAndStoreSurvey(
  generatedUuid: string,
  jsonData: SurveyData
) {
  const { email, lang = 'fr', skipEmails = false, server } = jsonData;

  // Create a copy to avoid mutating the original object passed to other functions.
  const dataToStore = { ...jsonData };
  delete dataToStore.server; // Ensure server config is not stored in the database.

  const survey = await prisma.survey.update({
    where: { survey_id: generatedUuid },
    data: {
      email,
      lang,
      json_data: JSON.stringify(dataToStore), // Store all other data in the JSON field as a string
    },
  });

  return { survey, skipEmails, email, lang, server };
}

// Background processing function that handles AI processing, email sending, and completion
async function processInBackground(
  generatedUuid: string,
  jsonData: SurveyData,
  survey: Survey,
  skipEmails: boolean,
  email: string | undefined,
  lang: string,
  server?: string
) {
  try {
    logger.info(`Starting background processing for survey: ${generatedUuid}`);
    
    // Handle the AI processing
    await handleFileProcessing(jsonData, generatedUuid, lang, server);

    // Handle email sending
    if (!skipEmails) {
      if (!email) {
        logger.warn('Skipping result email: jsonData.email is missing', {
          survey_id: survey.survey_id,
        });
      } else {
        const lang = (jsonData.lang || 'fr').split('-')[0].toLowerCase();
        // const { subject: subjectDownload, templateId: templateIdDownload } =
        //   await getEmailConfig('email_template_download_create_account', lang);
        const { subject: subjectDownload, templateId: templateIdDownload } =
          await getEmailConfig('email_template_download', lang);
        const pdfPath = path.join(
          process.cwd(),
          `uploads/patientAnalysis/${generatedUuid}/result/${generatedUuid}.pdf`
        );
        const pdfContent = fs.readFileSync(pdfPath).toString('base64');

        // Create personalizations object - handle empty BCC properly
        const personalizations: { to: { email: string }[]; bcc?: { email: string }[] } = {
          to: [{ email: jsonData.email as string }],
        };

        // Only add BCC if the email is valid and not empty
        if (process.env.NEXT_PUBLIC_BCC_EMAIL && process.env.NEXT_PUBLIC_BCC_EMAIL.trim() !== '') {
          personalizations.bcc = [{ email: process.env.NEXT_PUBLIC_BCC_EMAIL.trim() }];
        }

        const msgSendFile = {
          personalizations: [personalizations],
          from:
            process.env.SENDGRID_EMAIL_FROM ||
            'AI DiagMe <noreply@aidiagme.com>',
          subject: subjectDownload ?? 'Ai diagme : Blood interpretation',
          templateId: templateIdDownload,
          dynamicTemplateData: {
            // url_download: `${process.env.NEXT_PUBLIC_HOST}/${getFullLocaleFromLang(lang)}/signup?email=${encodeURIComponent(jsonData.email as string)}&name=${encodeURIComponent(escapeForSendGrid((jsonData.firstname || '') + ' ' + (jsonData.lastname || '')).trim() || (jsonData.email as string).split('@')[0])}`,
            url_download: `${process.env.NEXT_PUBLIC_HOST}/api/pdf/download-file?uuid=${generatedUuid}`,
          },
          attachments: [
            {
              content: pdfContent,
              filename: `${generatedUuid}.pdf`,
              type: 'application/pdf',
              disposition: 'attachment',
            },
          ],
        };
        await sgMail
          .send(msgSendFile)
          .then(async () => {
            logger.info('Email sent with pdf', {
              survey_id: generatedUuid,
              email: jsonData?.email,
              bcc: process.env.NEXT_PUBLIC_BCC_EMAIL,
            });
            // Log to EmailTask table
            await logDirectEmailToDatabase(generatedUuid, EmailTaskType.SURVEY_DOWNLOAD);
          })
          .catch(async (error) => {
            logger.error(`Error sending email with pdf`, {
              error: error.message,
            });
            // Log failed email to database
            await logDirectEmailToDatabase(generatedUuid, EmailTaskType.SURVEY_DOWNLOAD, EmailTaskStatus.FAILED);
          });
      }
    } else {
      logger.info('Skipping result email as skipEmails flag is true', {
        survey_id: generatedUuid,
      });
    }

    // Update survey status to COMPLETED
    const updatedSurvey = await prisma.survey.update({
      where: { survey_id: generatedUuid },
      data: { status: SurveyStatus.COMPLETED },
    });

    // If the survey is paid and emails are not skipped, schedule the feedback email using BullMQ
    if (updatedSurvey.payment_status === PaymentStatus.PAID && !skipEmails) {
      const twentyFourHoursDelay = 24 * 60 * 60 * 1000; // Production: 24 hours
      // const oneMinuteDelay = 1 * 60 * 1000; // Development: 1 minute
      
      try {
        await scheduleFeedbackEmail(
          updatedSurvey.survey_id,
          email || '',
          lang,
          twentyFourHoursDelay
        );
        logger.info(`📧 Feedback email scheduled for survey: ${updatedSurvey.survey_id}`);
      } catch (queueError) {
        logger.error('Failed to schedule feedback email:', queueError);
        // Don't fail the survey processing if email scheduling fails
      }
    } else if (skipEmails) {
      logger.info(`📧 Skipping feedback email scheduling as skipEmails flag is true for survey: ${updatedSurvey.survey_id}`);
    }

    // 🚀 Emit survey completion event
    emitSurveyStatusChange(
      generatedUuid,
      updatedSurvey.userId,
      'IN_TRAITMENT',
      'COMPLETED'
    );

    logger.info(`Survey processed successfully: ${generatedUuid}`);
    
  } catch (error) {
    const err = error as Error;
    const errorMessage = err.message || 'An unexpected error occurred during survey processing.';

    logger.error('Background processing failed:', {
      error: errorMessage,
      survey_id: generatedUuid,
    });

    try {
      const failedSurvey = await prisma.survey.update({
        where: { survey_id: generatedUuid },
        data: { status: SurveyStatus.FAILED },
      });
      
      // 🚀 Emit survey failure event
      emitSurveyStatusChange(
        generatedUuid,
        failedSurvey.userId,
        'IN_TRAITMENT',
        'FAILED'
      );
      
      logger.info(`Survey status updated to FAILED: ${generatedUuid}`);
    } catch (updateError) {
      logger.error(`Failed to update survey status: ${updateError}`);
    }

    // Log failure (no failure email is actually sent)
    logger.info('Survey processing failed - no failure email configured', {
      survey_id: generatedUuid,
      email: email,
      error: errorMessage,
    });
  } finally {
    // Always remove the survey from the processing registry when done
    processingRegistry.delete(generatedUuid);
    logger.info('Survey removed from processing registry', {
      survey_id: generatedUuid,
    });
  }
}

// Add helper function to escape SendGrid template data
// function escapeForSendGrid(str: string): string {
//   if (!str) return '';
//   return str
//     .replace(/&/g, '&amp;')
//     .replace(/'/g, '&#39;')
//     .replace(/"/g, '&quot;')
//     .replace(/</g, '&lt;')
//     .replace(/>/g, '&gt;');
// }

// Main POST handler with fire-and-forget pattern
export async function POST(req: Request) {
  let generatedUuid: string | null = null;
  let jsonData: SurveyData | undefined = undefined;

  try {
    validateEnv();
    jsonData = await req.json();

    if (!jsonData || !jsonData.survey_id) {
      throw new Error('Survey ID is missing from the request');
    }
    generatedUuid = jsonData.survey_id;

    if (processingRegistry.has(generatedUuid)) {
      console.log(
        `[${new Date().toISOString()}] Survey ${generatedUuid} is already being processed. Skipping.`
      );
      return new Response(
        JSON.stringify({
          success: true,
          message: 'Survey is already being processed',
        }),
        { status: 200 }
      );
    }

    processingRegistry.add(generatedUuid);

    // Process and store survey data initially
    const result = await processAndStoreSurvey(generatedUuid, jsonData);
    const survey = result.survey;
    const { skipEmails, email, lang, server } = result;

    // Send initial confirmation email (email_template_commande) before AI processing starts
    if (!skipEmails && email) {
      try {
        const lang = (jsonData.lang || 'fr').split('-')[0].toLowerCase();
        const { subject, templateId } = await getEmailConfig(
          'email_template_commande',
          lang
        );
        logger.info(`Initial email template configuration retrieved`, {
          templateId,
          lang,
        });

        // Create personalizations object - handle empty BCC properly
        const personalizations: { to: { email: string }[]; bcc?: { email: string }[] } = {
          to: [{ email: email }],
        };

        // Only add BCC if the email is valid and not empty
        // if (process.env.NEXT_PUBLIC_BCC_EMAIL && process.env.NEXT_PUBLIC_BCC_EMAIL.trim() !== '') {
        //   personalizations.bcc = [{ email: process.env.NEXT_PUBLIC_BCC_EMAIL.trim() }];
        // }

        const msg = {
          personalizations: [personalizations],
          from:
            process.env.SENDGRID_EMAIL_FROM ||
            'AI DiagMe <noreply@aidiagme.com>',
          subject: subject ?? 'Ai diagme : Blood interpretation',
          templateId: templateId,
        };

        await sgMail
          .send(msg)
          .then(async () => {
            logger.info('Initial email sent', {
              survey_id: generatedUuid,
              email: email,
              bcc: process.env.NEXT_PUBLIC_BCC_EMAIL,
            });
            // Log to EmailTask table
            if (generatedUuid) {
              await logDirectEmailToDatabase(generatedUuid, EmailTaskType.SURVEY_COMMANDE);
            }
          })
          .catch(async (error) => {
            logger.error(`Error sending initial email`, {
              error: error.message,
            });
            // Log failed email to database
            if (generatedUuid) {
              await logDirectEmailToDatabase(generatedUuid, EmailTaskType.SURVEY_COMMANDE, EmailTaskStatus.FAILED);
            }
          });
      } catch (emailError) {
        logger.error('Error sending initial email:', {
          error: (emailError as Error).message,
          survey_id: generatedUuid,
        });
        // Log failed email to database
        if (generatedUuid) {
          await logDirectEmailToDatabase(generatedUuid, EmailTaskType.SURVEY_COMMANDE, EmailTaskStatus.FAILED);
        }
      }
    } else {
      logger.info('Skipping initial email as skipEmails flag is true or email is missing', {
        survey_id: generatedUuid,
      });
    }

    // Start background processing (fire and forget)
    // This will handle AI processing, email sending, completion, and cleanup
    processInBackground(generatedUuid, jsonData, survey, skipEmails, email, lang, server)
      .catch((error) => {
        // Log any unhandled errors in background processing
        logger.error('Unhandled error in background processing:', {
          error: (error as Error).message,
          survey_id: generatedUuid,
        });
      });

    // Return success immediately - background processing will continue
    logger.info(`Survey treatment started successfully: ${generatedUuid}`);
    return new Response(JSON.stringify({ success: true }), { status: 200 });

  } catch (error) {
    const err = error as Error;
    const errorMessage = err.message || 'An unexpected error occurred during survey setup.';
    const surveyIdForCatchLog = generatedUuid || (jsonData ? jsonData.survey_id : null);

    logger.error('Survey setup failed:', {
      error: errorMessage,
      survey_id: surveyIdForCatchLog,
    });

    // If setup fails, update status to FAILED and remove from registry
    if (surveyIdForCatchLog) {
      try {
        const failedSurvey = await prisma.survey.update({
          where: { survey_id: surveyIdForCatchLog },
          data: { status: SurveyStatus.FAILED },
        });
        
        // 🚀 Emit survey failure event
        emitSurveyStatusChange(
          surveyIdForCatchLog,
          failedSurvey.userId,
          'PENDING', // Assuming it was pending before setup
          'FAILED'
        );
        
        logger.info(`Survey status updated to FAILED: ${surveyIdForCatchLog}`);
      } catch (updateError) {
        logger.error(`Failed to update survey status: ${updateError}`);
      }

      // Clean up registry
      processingRegistry.delete(surveyIdForCatchLog);
      logger.info('Survey removed from processing registry', {
        survey_id: surveyIdForCatchLog,
      });
    }

    return new Response(
      JSON.stringify({ success: false, error: errorMessage }),
      { status: 500 }
    );
  }
}
