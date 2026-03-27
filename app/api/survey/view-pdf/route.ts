import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth/auth';
import fs from 'fs';
import path from 'path';
import winston from 'winston';

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  defaultMeta: { service: 'iadiagme_log' },
  transports: [
    new winston.transports.Console({
      format: winston.format.simple(),
    }),
  ],
});

export async function GET(req: Request) {
  try {
    // Verify user is authenticated and is an admin
    const session = await auth();
    if (!session?.user || session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(req.url);
    const survey_id = searchParams.get('survey_id');

    if (!survey_id) {
      return NextResponse.json(
        { success: false, error: 'Survey ID is required' },
        { status: 400 }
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

    // Read PDF file
    const pdfBuffer = fs.readFileSync(pdfPath);

    // Log PDF size for debugging
    const fileSizeInKb = Math.round(pdfBuffer.length / 1024);
    logger.info(`Serving PDF for ${survey_id}, size: ${fileSizeInKb}KB`);

    // Create response with PDF content
  // Use Uint8Array to ensure type compatibility for Response body
  const response = new Response(new Uint8Array(pdfBuffer), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `inline; filename="${survey_id}.pdf"`,
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        Pragma: 'no-cache',
        Expires: '0',
        'Content-Length': pdfBuffer.length.toString(),
        'X-Content-Type-Options': 'nosniff',
      },
    });

    return response;
  } catch (error) {
    logger.error('Error viewing PDF:', error);
    return NextResponse.json(
      { success: false, error: (error as Error).message },
      { status: 500 }
    );
  }
}
