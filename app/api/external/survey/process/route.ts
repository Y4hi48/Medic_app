import { NextRequest, NextResponse } from 'next/server';
import { validateApiKey, getApiKeyFromHeaders } from '@/lib/utils/api-key';
import { exec } from 'child_process';
import { promisify } from 'util';
import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import winston from 'winston';

const execAsync = promisify(exec);

// Logger configuration
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  defaultMeta: { service: 'external_api' },
  transports: [
    new winston.transports.File({
      filename: '../logs/external-api-error.log',
      level: 'error',
    }),
    new winston.transports.File({ filename: '../logs/external-api-combined.log' }),
  ],
});

logger.add(
  new winston.transports.Console({
    format: winston.format.simple(),
  })
);

interface ProfileData {
  age: string;
  sexe: string;
  poids: string;
  taille: string;
  alcool: string;
  allergie: string;
  fume: string;
  physique: string;
  regime: string;
  antecedents_medicaux: string;
  medicament_en_cours: string;
  symptomes_actuels: string;
  histoire_familiale: string;
  password?: string;
  nomprenom: string;
  raison: string;
  lang?: string;
}

async function executePythonScript(script: string, args: string[] = [], signal?: AbortSignal) {
  // Use the Python environment configured in .env with fallback to venv
  const pythonCommand = process.env.PYTHON_PATH || path.join(process.cwd(), 'venv', 'Scripts', 'python.exe');
  const scriptPath = path.join(process.cwd(), 'python', script);

  // Build command for cross-platform compatibility
  const command = `"${pythonCommand}" "${scriptPath}" ${args
    .map((arg) => `"${arg}"`)
    .join(' ')}`;

  logger.info(`Executing script: ${script}`);
  logger.info(`Arguments count: ${args.length}`);

  try {
    const { stdout, stderr } = await execAsync(command, {
      shell: process.platform === 'win32' ? 'powershell.exe' : '/bin/bash',
      signal: signal, // Pass the abort signal to the child process
    });

    // Log stdout for debugging - truncate if too long
    const truncatedStdout =
      stdout.length > 500 ? stdout.substring(0, 500) + '...' : stdout;
    logger.info(`stdout from ${script}: ${truncatedStdout}`);

    if (stderr && !stderr.includes('Ignoring this field and proceeding')) {
      logger.error(`stderr from ${script}: ${stderr}`);
    }

    return stdout;
  } catch (error) {
    const err = error as Error;
    
    // Check if the error is due to abort signal
    if (signal?.aborted) {
      logger.info(`Script execution was aborted: ${script}`);
      throw new Error('Script execution was cancelled');
    }
    
    logger.error(`Error executing ${script}:`);
    logger.error(`Error message: ${err.message}`);
    logger.error(`Error stack: ${err.stack}`);

    if (!err.message.includes('Ignoring this field and proceeding')) {
      logger.error(`Error executing ${script}: ${err.message}`);
    }

    throw err;
  }
}

async function cleanupTempFiles(filename: string, uploadDir: string) {
  const filesToCleanup = [
    `${filename}.pdf`,
    `dec${filename}.pdf`,
    `debugtext_${filename}.txt`,
    `text_${filename}.txt`
  ];

  // Clean up specific files
  for (const fileName of filesToCleanup) {
    try {
      const filePath = path.join(uploadDir, fileName);
      await fs.promises.unlink(filePath);
      logger.info(`Cleaned up temporary file: ${filePath}`);
    } catch (error) {
      // Don't fail the entire process if cleanup fails
      logger.warn(`Failed to clean up temporary file ${fileName}: ${error}`);
    }
  }

  // Clean up log files and image files with patterns
  try {
    const files = await fs.promises.readdir(uploadDir);
    const filesToCleanup = files.filter(file => 
      file.startsWith(`prompt_log_${filename}_`) || 
      file.startsWith(`route_prompt_log_${filename}_`) ||
      file.startsWith(`${filename}_`) && file.endsWith('.jpg') ||
      file.startsWith(`temp_page_`) && file.endsWith('.png') ||
      file.startsWith(`temp_`) && file.includes(filename)
    );
    
    for (const file of filesToCleanup) {
      try {
        const filePath = path.join(uploadDir, file);
        await fs.promises.unlink(filePath);
        logger.info(`Cleaned up temporary file: ${filePath}`);
      } catch (error) {
        logger.warn(`Failed to clean up temporary file ${file}: ${error}`);
      }
    }
  } catch (error) {
    logger.warn(`Failed to read directory for cleanup: ${error}`);
  }
}

export async function POST(request: NextRequest) {
  // Create an AbortController to handle request cancellation
  const controller = new AbortController();
  const signal = controller.signal;
  
  // Set up request cancellation handling
  request.signal.addEventListener('abort', () => {
    controller.abort();
    logger.info('Request was cancelled by client');
  });

  try {
    // Validate API key
    const apiKey = getApiKeyFromHeaders(request.headers);
    if (!apiKey || !validateApiKey(apiKey)) {
      logger.warn('Invalid or missing API key');
      return NextResponse.json(
        { error: 'Unauthorized - Invalid API key' },
        { status: 401 }
      );
    }

    // Parse multipart form data
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const profileData = formData.get('profile') as string | null;
    const lang = formData.get('lang') as string | null;

    if (!file) {
      return NextResponse.json(
        { error: 'PDF file is required' },
        { status: 400 }
      );
    }

    if (!profileData) {
      return NextResponse.json(
        { error: 'Profile data is required' },
        { status: 400 }
      );
    }

    // Parse profile data
    let profile: ProfileData;
    try {
      profile = JSON.parse(profileData);
    } catch {
      return NextResponse.json(
        { error: 'Invalid profile data format' },
        { status: 400 }
      );
    }

    // Validate required fields
    const requiredFields = [
      'age', 'sexe', 'poids', 'taille', 'alcool', 'allergie', 'fume',
      'physique', 'regime', 'antecedents_medicaux', 'medicament_en_cours',
      'symptomes_actuels', 'histoire_familiale', 'nomprenom', 'raison'
    ];

    for (const field of requiredFields) {
      if (!profile[field as keyof ProfileData]) {
        return NextResponse.json(
          { error: `Missing required field: ${field}` },
          { status: 400 }
        );
      }
    }

    // Generate unique filename
    const filename = uuidv4();
    const fileExtension = '.pdf'; // Default to .pdf since we're expecting PDF files
    const pdfFilename = `${filename}${fileExtension}`;

    // Create temp directory structure
    const uploadDir = path.join(process.cwd(), 'uploads', 'temp');
    await fs.promises.mkdir(uploadDir, { recursive: true });

    // Save uploaded file in temp location
    const fileBuffer = await file.arrayBuffer();
    const pdfPath = path.join(uploadDir, pdfFilename);
    await fs.promises.writeFile(pdfPath, Buffer.from(fileBuffer));

    logger.info(`File saved to: ${pdfPath}`);

    try {
      // Get server configuration from environment or default to EU
      const serverConfig = (process.env.NEXT_PUBLIC_APP_SERVER_CONFIG as 'EU' | 'US') || 'EU';
      
      logger.info(`Using server configuration: ${serverConfig}`);
      
      // Normalize language like the original system
      const normalizedLang = (lang || 'fr').split('-')[0].toLowerCase();
      
      // Prepare arguments for Python script - match the original system format exactly
      const args = [
        filename, // survey_id/filename
        profile.age,
        profile.sexe,
        profile.poids,
        profile.taille,
        profile.alcool,
        profile.allergie,
        profile.fume,
        profile.physique,
        profile.regime,
        profile.antecedents_medicaux,
        profile.medicament_en_cours,
        profile.symptomes_actuels,
        profile.histoire_familiale,
        profile.password || '',
        profile.nomprenom,
        profile.raison,
        normalizedLang, // Language as positional argument (not --lang)
      ];

      // Add server argument if it exists (like original system)
      if (serverConfig) {
        args.push('--server', serverConfig);
      }

      // Execute Python script
      const result = await executePythonScript('openrouterPDFSurveyAPI.py', args, signal);

      // Parse JSON response
      let jsonResult;
      try {
        jsonResult = JSON.parse(result.trim());
      } catch {
        logger.error('Failed to parse JSON response from Python script');
        logger.error(`Raw response: ${result}`);
        return NextResponse.json(
          { error: 'Failed to process analysis - invalid response format' },
          { status: 500 }
        );
      }

      // Clean up temporary files
      try {
        await cleanupTempFiles(filename, uploadDir);
      } catch (cleanupError) {
        logger.error('Failed to clean up temporary files:', cleanupError);
      }

      return NextResponse.json(jsonResult);

    } catch (processingError) {
      // Clean up on error
      try {
        await cleanupTempFiles(filename, uploadDir);
      } catch (cleanupError) {
        logger.error('Failed to clean up temporary files on error:', cleanupError);
      }

      // Check if this was a cancellation
      if (processingError instanceof Error && processingError.message === 'Script execution was cancelled') {
        logger.info('Processing was cancelled by client');
        return NextResponse.json(
          { error: 'Processing was cancelled' },
          { status: 499 } // Client Closed Request
        );
      }

      logger.error('Processing error:', processingError);
      return NextResponse.json(
        { error: 'Failed to process analysis' },
        { status: 500 }
      );
    }

  } catch (error) {
    logger.error('Unexpected error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
} 