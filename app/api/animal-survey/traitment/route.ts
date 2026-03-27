import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { exec } from 'child_process';
import { promisify } from 'util';
import fs from 'fs';
import path from 'path';
import winston from 'winston';
import sgMail from '@sendgrid/mail';

const execAsync = promisify(exec);

// Set SendGrid API key
sgMail.setApiKey(process.env.SENDGRID_API_KEY as string);

// Function to get active prompt content from database
async function getActivePrompt(type: string, lang: string) {
  // Normalize language code to base language (e.g., 'fr-fr' -> 'fr')
  const baseLanguage = lang.split('-')[0].toLowerCase();

  const prompt = await prisma.prompt.findFirst({
    where: {
      type,
      language: baseLanguage,
      isActive: true,
    },
    include: {
      versions: {
        where: {
          isActive: true,
        },
        take: 1,
      },
    },
  });

  if (!prompt || !prompt.versions.length) {
    throw new Error(
      `No active prompt found for type: ${type} and language: ${baseLanguage}`
    );
  }

  return prompt.versions[0].content;
}

// Function to get email config from database
async function getEmailConfig(key: string, lang: string) {
  // Normalize language code to base language (e.g., 'fr-fr' -> 'fr')
  const normalizedLang = lang.split('-')[0].toLowerCase();

  const configValue = await prisma.configValue.findUnique({
    where: { key_language: { key, language: normalizedLang } },
  });

  if (!configValue) {
    throw new Error(
      `⚠ Email config not found for key: ${key} and lang: ${normalizedLang}`
    );
  }

  return { subject: configValue.description, templateId: configValue.value };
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

interface AnimalSurveyData {
  survey_id: string;
  email?: string;
  animal?: string;
  race?: string;
  reason?: string;
  sex?: string;
  age?: number;
  weight?: number;
  unit_weight?: string;
  lifestyle?: string;
  activity?: string;
  diet?: string;
  medicalHistory?: string;
  medications?: string;
  symptoms?: string;
  allergies?: string;
  lang?: string;
  prompt?: string;
  header?: string;
  footer?: string;
  filepassword?: string;
  nameandfirstname?: string;
}

function escapeShellSpecialChars(str: string) {
  if (!str) return '';
  return str.replace(/(["'$`\\])/g, '\\$1');
}

function createDirectory(directoryPath: string) {
  try {
    fs.mkdirSync(directoryPath, { recursive: true });
    logger.info(`Directory created: ${directoryPath}`);
  } catch (error) {
    const err = error as NodeJS.ErrnoException;
    if (err.code !== 'EEXIST') {
      logger.error(`Error creating directory: ${directoryPath}`, err);
      throw err;
    }
  }
}

async function executePythonScript(script: string, args: string[] = []) {
  const pythonPath = path.join(process.cwd(), 'venv', 'bin', 'python3');
  const scriptPath = path.join(process.cwd(), 'python', script);

  // Ensure we're in the correct directory and venv is activated
  const activateVenv = `cd ${process.cwd()} && source venv/bin/activate && `;
  const command = `${activateVenv}${pythonPath} ${scriptPath} ${args
    .map((arg) => `"${arg}"`)
    .join(' ')}`;

  // Add debug logging with truncation to avoid logging the entire prompt
  logger.info(`Current working directory: ${process.cwd()}`);
  logger.info(`Python path: ${pythonPath}`);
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

async function handleFileProcessing(
  jsonData: AnimalSurveyData,
  generatedUuid: string
) {
  // Create result directory
  const pathDirectoryResult = path.join(
    process.cwd(),
    'uploads',
    'animalAnalysis',
    generatedUuid,
    'result'
  );
  createDirectory(pathDirectoryResult);

  // Prepare arguments for Python script
  const lang = jsonData.lang || 'fr';

  // Normalize language code
  const normalizedLang = lang.split('-')[0].toLowerCase();

  // Get prompt from database - 'animal' type contains all the prompt content
  const promptContent = await getActivePrompt('animal', normalizedLang);

  const escapedArgs = [
    generatedUuid,
    jsonData.age?.toString() || '',
    jsonData.sex || '',
    jsonData.weight?.toString() || '',
    jsonData.unit_weight || '',
    jsonData.animal || '',
    jsonData.race || '',
    jsonData.lifestyle || '',
    jsonData.activity || '',
    jsonData.diet || '',
    jsonData.medicalHistory || '',
    jsonData.medications || '',
    jsonData.symptoms || '',
    jsonData.allergies || '',
    jsonData.filepassword || '',
    jsonData.nameandfirstname || '',
    jsonData.reason || '',
    normalizedLang,
    promptContent,
    // Header and footer arguments are now optional and will default to empty strings
  ].map(escapeShellSpecialChars);

  logger.info('Processing animal survey with', {
    uuid: generatedUuid,
    lang: normalizedLang,
  });

  try {
    // Get active AI provider configuration
    const activeConfig = await prisma.aIProviderConfig.findFirst({
      where: { isActive: true },
    });

    if (!activeConfig) {
      throw new Error('No active AI provider configuration found');
    }

    // Choose script based on provider
    let scriptName = 'claudePDFAnimalSurvey.py';
    if (activeConfig.providerName === 'Google') {
      scriptName = 'geminiPDFAnimalSurvey.py';
    }

    logger.info(
      `Using AI provider: ${activeConfig.providerName}, model: ${activeConfig.modelName}`
    );

    // Generate JSON analysis with the appropriate model
    await executePythonScript(scriptName, escapedArgs);

    // Generate HTML from JSON
    await executePythonScript('generateHTMLAnimalSurvey.py', [generatedUuid]);

    // Generate PDF from HTML
    await executePythonScript('generatePDFAnimalSurvey.py', [generatedUuid]);

    // Update the survey record with result paths
    await prisma.animalSurvey.update({
      where: { survey_id: generatedUuid },
      data: {
        result_html: `uploads/animalAnalysis/${generatedUuid}/result/data_${generatedUuid}.html`,
        url_file_result: `uploads/animalAnalysis/${generatedUuid}/result/${generatedUuid}.pdf`,
        status: 'COMPLETED',
      },
    });
  } catch (error) {
    logger.error(`Error in handleFileProcessing: ${error}`);
    // Update survey status to FAILED
    await prisma.animalSurvey.update({
      where: { survey_id: generatedUuid },
      data: { status: 'FAILED' },
    });
    throw error;
  }
}

// Add the processing registry at the top level, outside of the POST function
// This will track which survey_ids are currently being processed
export const processingRegistry = new Set<string>();

export async function POST(req: Request) {
  let survey_id: string | undefined;

  try {
    const jsonData = (await req.json()) as AnimalSurveyData;
    logger.info('[SURVEY_TRAITEMENT] Received data:', jsonData);

    survey_id = jsonData.survey_id;
    const generatedUuid = survey_id;

    if (!generatedUuid) {
      throw new Error('Missing survey_id');
    }

    // Check if this survey is already being processed - new deduplication logic
    if (processingRegistry.has(generatedUuid)) {
      logger.info('Skipping duplicate processing request', {
        survey_id: generatedUuid,
        already_processing: true,
      });
      return NextResponse.json({
        success: true,
        message: 'Survey is already being processed',
      });
    }

    // Register this survey as being processed
    processingRegistry.add(generatedUuid);
    logger.info('Survey added to processing registry', {
      survey_id: generatedUuid,
    });

    if (!jsonData.email) {
      throw new Error('Missing email');
    }

    // Send initial email
    const lang = jsonData.lang || 'fr';
    // Normalize language code - strip any country code (e.g., 'fr-fr' -> 'fr')
    const normalizedLang = lang.split('-')[0].toLowerCase();

    const { subject, templateId } = await getEmailConfig(
      'email_template_commande',
      normalizedLang
    );
    logger.info(`📧 Using template: ${templateId} with subject: ${subject}`);

    const msg = {
      to: jsonData.email,
      from:
        process.env.SENDGRID_EMAIL_FROM || 'AI DiagMe <noreply@aidiagme.com>',
      subject: subject ?? 'Ai diagme : Animal Analysis',
      templateId: templateId,
      bcc: [{ email: process.env.NEXT_PUBLIC_BCC_EMAIL as string }],
    };

    await sgMail
      .send(msg)
      .then(() => {
        logger.info('Initial email sent', {
          survey_id: generatedUuid,
          email: jsonData.email,
          bcc: process.env.NEXT_PUBLIC_BCC_EMAIL,
        });
      })
      .catch((error) => {
        logger.error('Error sending initial email:', error);
      });

    await handleFileProcessing(jsonData, generatedUuid);

    // Send result email with PDF
    // const { subject: subjectDownload, templateId: templateIdDownload } =
    //   await getEmailConfig('email_template_download_create_account', normalizedLang);
    const { subject: subjectDownload, templateId: templateIdDownload } =
      await getEmailConfig('email_template_download', normalizedLang);
      

    // Load PDF file
    const pdfPath = path.join(
      process.cwd(),
      `uploads/animalAnalysis/${generatedUuid}/result/${generatedUuid}.pdf`
    );
    const pdfContent = fs.readFileSync(pdfPath).toString('base64');

    const msgSendFile = {
      to: jsonData.email,
      from:
        process.env.SENDGRID_EMAIL_FROM || 'AI DiagMe <noreply@aidiagme.com>',
      subject: subjectDownload ?? 'Ai diagme : Animal Analysis',
      templateId: templateIdDownload,
      dynamicTemplateData: {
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
      bcc: [{ email: process.env.NEXT_PUBLIC_BCC_EMAIL as string }],
    };

    await sgMail
      .send(msgSendFile)
      .then(() => {
        logger.info('Result email with PDF sent', {
          survey_id: generatedUuid,
          email: jsonData.email,
          bcc: process.env.NEXT_PUBLIC_BCC_EMAIL,
        });
      })
      .catch((error) => {
        logger.error('Error sending result email:', error);
      });

    logger.info(`Survey processed successfully: ${generatedUuid}`);
    return NextResponse.json({ success: true });
  } catch (error) {
    logger.error('Error in POST handler:', error);
    const err = error as Error;
    return NextResponse.json(
      { success: false, error: err.message },
      { status: 500 }
    );
  } finally {
    // Always remove the survey from the processing registry when done
    if (survey_id) {
      processingRegistry.delete(survey_id);
      logger.info('Survey removed from processing registry', { survey_id });
    }
  }
}
