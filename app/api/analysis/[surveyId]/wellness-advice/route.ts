import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { z } from 'zod';

const routeContextSchema = z.object({
  params: z.object({
    surveyId: z.string(),
  }),
});

interface WellnessAdviceItem {
  title: string;
  content: string;
}

async function getWellnessAdvice(
  publicSurveyId: string
): Promise<WellnessAdviceItem[]> {
  // 1. Find the Survey by the public survey_id string
  const survey = await prisma.survey.findUnique({
    where: { survey_id: publicSurveyId },
    select: { id: true },
  });
  if (!survey) return [];
  // 2. Use the internal UUID to get the AnalysisResult
  const result = await prisma.analysisResult.findUnique({
    where: { survey_id: survey.id },
    select: { wellness_advice: true },
  });
  if (!result || !Array.isArray(result.wellness_advice)) return [];
  return result.wellness_advice as unknown as WellnessAdviceItem[];
}

export async function GET(
  req: Request,
  context: { params: { surveyId: string } | Promise<{ surveyId: string }> }
) {
  try {
    const resolvedParams = await context.params;
    const paramsObjectSchema = routeContextSchema.shape.params;
    const validatedParamsObject = paramsObjectSchema.parse(resolvedParams);

    const wellnessAdviceData = await getWellnessAdvice(
      validatedParamsObject.surveyId
    );

    if (!wellnessAdviceData || wellnessAdviceData.length === 0) {
      return NextResponse.json(
        { error: 'No wellness advice found for this survey.' },
        { status: 404 }
      );
    }
    return NextResponse.json(wellnessAdviceData);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues }, { status: 400 });
    }
    console.error('Error fetching wellness advice:', error);
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 }
    );
  }
}
