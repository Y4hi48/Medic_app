import { NextRequest, NextResponse } from 'next/server';
import path from 'path';
import fs from 'fs';

export async function POST(req: NextRequest) {
  const { surveyIds } = await req.json();

  if (!Array.isArray(surveyIds)) {
    return NextResponse.json(
      { error: 'surveyIds must be an array' },
      { status: 400 }
    );
  }

  const result: Record<string, { hasResult: boolean }> = {};

  for (const surveyId of surveyIds) {
    let hasResult = false;
    try {
      let basePath = path.join(
        process.cwd(),
        'uploads',
        'patientAnalysis',
        surveyId
      );
      if (!fs.existsSync(basePath)) {
        // Try animalAnalysis folder
        basePath = path.join(
          process.cwd(),
          'uploads',
          'animalAnalysis',
          surveyId
        );
        if (!fs.existsSync(basePath)) {
          // Fall back to legacy path
          basePath = path.join(process.cwd(), 'uploads', surveyId);
        }
      }
      const resultPath = path.join(basePath, 'result', `${surveyId}.pdf`);
      hasResult = fs.existsSync(resultPath);
    } catch {
      hasResult = false;
    }
    result[surveyId] = { hasResult };
  }

  return NextResponse.json(result);
}
