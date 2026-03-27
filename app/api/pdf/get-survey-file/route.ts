import { NextRequest, NextResponse } from 'next/server';
import path from 'path';
import fs from 'fs';
import { prisma } from '@/lib/prisma';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const surveyId = searchParams?.get('surveyId');
  const fileType = searchParams?.get('type'); // 'original' or 'result'

  if (!surveyId || !fileType) {
    return NextResponse.json(
      { error: 'Missing surveyId or file type' },
      { status: 400 }
    );
  }

  try {
    // Fetch survey data to get the password if it exists
    let survey: { filepassword: string | null } | null = null;
    try {
      // First try to find it in the Survey table
      survey = await prisma.survey.findUnique({
        where: { survey_id: surveyId },
        select: { filepassword: true },
      });

      // If not found, try the AnimalSurvey table
      if (!survey) {
        const animalSurvey = await prisma.animalSurvey.findUnique({
          where: { survey_id: surveyId },
          select: { filepassword: true },
        });
        survey = animalSurvey;
      }
    } catch (dbError) {
      console.error('Database error:', dbError);
      // Continue without password if database lookup fails
    }

    // Standard file serving logic
    // Try the new path structure first (patientAnalysis folder)
    let basePath = path.join(
      process.cwd(),
      'uploads',
      'patientAnalysis',
      surveyId
    );

    // Check if the survey directory exists in patientAnalysis
    if (!fs.existsSync(basePath)) {
      // Try animalAnalysis folder
      basePath = path.join(
        process.cwd(),
        'uploads',
        'animalAnalysis',
        surveyId
      );

      if (!fs.existsSync(basePath)) {
        // Fall back to the legacy path
        basePath = path.join(process.cwd(), 'uploads', surveyId);

        // If it also doesn't exist in the legacy path, return an error
        if (!fs.existsSync(basePath)) {
          return NextResponse.json(
            { error: 'Survey directory not found' },
            { status: 404 }
          );
        }
      }
    }

    let filePath;

    if (fileType === 'original') {
      // Find the original file in the survey directory (the one ending with .pdf but not in result folder)
      const files = fs.readdirSync(basePath);
      const pdfFile = files.find(
        (file) => file.endsWith('.pdf') && file === `${surveyId}.pdf`
      );
      if (!pdfFile) {
        return NextResponse.json(
          { error: 'Original file not found' },
          { status: 404 }
        );
      }
      filePath = path.join(basePath, pdfFile);
    } else if (fileType === 'result') {
      // Check if result directory exists
      const resultPath = path.join(basePath, 'result');
      if (!fs.existsSync(resultPath)) {
        return NextResponse.json(
          { error: 'Result directory not found' },
          { status: 404 }
        );
      }

      // Check for the result PDF
      filePath = path.join(resultPath, `${surveyId}.pdf`);
      if (!fs.existsSync(filePath)) {
        return NextResponse.json(
          { error: 'Result file not found' },
          { status: 404 }
        );
      }
    } else {
      return NextResponse.json({ error: 'Invalid file type' }, { status: 400 });
    }

    // Read and serve the file
    const fileBuffer = fs.readFileSync(filePath);
    const fileName = path.basename(filePath);

    const response = new NextResponse(fileBuffer, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `inline; filename="${fileName}"`,
        // Add password as a custom header if available (for frontend to use)
        ...(survey?.filepassword && { 'X-PDF-Password': survey.filepassword }),
      },
    });

    return response;
  } catch (error) {
    console.error('Error serving PDF file:', error);
    return NextResponse.json({ error: 'Error serving file' }, { status: 500 });
  }
}
