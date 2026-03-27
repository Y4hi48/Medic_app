import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { z } from 'zod';

const routeContextSchema = z.object({
  params: z.object({
    surveyId: z.string(),
  }),
});

interface SynthesisItem {
  category: string;
  status: 'alert' | 'warning' | 'normal' | 'excellent';
  title: string;
  description: string;
}

async function getSynthesis(publicSurveyId: string): Promise<SynthesisItem[]> {
  // 1. Find the Survey by the public survey_id string
  const survey = await prisma.survey.findUnique({
    where: { survey_id: publicSurveyId },
    select: { id: true },
  });
  if (!survey) return [];
  // 2. Use the internal UUID to get the AnalysisResult
  const result = await prisma.analysisResult.findUnique({
    where: { survey_id: survey.id },
    select: { synthesis: true },
  });
  if (!result || !Array.isArray(result.synthesis)) return [];
  return result.synthesis as unknown as SynthesisItem[];
}

export async function GET(
  req: Request,
  context: { params: { surveyId: string } | Promise<{ surveyId: string }> }
) {
  try {
    // Resolve context.params as it might be a promise
    const resolvedParams = await context.params;

    // Get the schema for the inner 'params' object (which is { surveyId: string })
    const paramsObjectSchema = routeContextSchema.shape.params;

    // Validate the resolved parameters object
    const validatedParamsObject = paramsObjectSchema.parse(resolvedParams);

    const synthesisData = await getSynthesis(validatedParamsObject.surveyId);

    if (!synthesisData || synthesisData.length === 0) {
      return NextResponse.json(
        { error: 'No synthesis data found for this survey.' },
        { status: 404 }
      );
    }
    return NextResponse.json(synthesisData);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues }, { status: 400 });
    }
    console.error('Error fetching synthesis data:', error);
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 }
    );
  }
}
