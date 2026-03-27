import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { z } from 'zod';

const routeContextSchema = z.object({
  params: z.object({
    surveyId: z.string(),
  }),
});

interface DoctorQuestionItem {
  category: string;
  question: string;
}

async function getDoctorQuestions(
  publicSurveyId: string
): Promise<DoctorQuestionItem[]> {
  const survey = await prisma.survey.findUnique({
    where: { survey_id: publicSurveyId },
    select: { id: true },
  });
  if (!survey) return [];
  const result = await prisma.analysisResult.findUnique({
    where: { survey_id: survey.id },
    select: { doctor_questions: true },
  });
  if (!result || !Array.isArray(result.doctor_questions)) return [];
  return result.doctor_questions as unknown as DoctorQuestionItem[];
}

export async function GET(
  req: Request,
  context: { params: { surveyId: string } | Promise<{ surveyId: string }> }
) {
  try {
    const resolvedParams = await context.params;
    const paramsObjectSchema = routeContextSchema.shape.params;
    const validatedParamsObject = paramsObjectSchema.parse(resolvedParams);

    const doctorQuestionsData = await getDoctorQuestions(
      validatedParamsObject.surveyId
    );

    if (!doctorQuestionsData || doctorQuestionsData.length === 0) {
      return NextResponse.json(
        { error: 'No doctor questions found for this survey.' },
        { status: 404 }
      );
    }
    return NextResponse.json(doctorQuestionsData);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues }, { status: 400 });
    }
    console.error('Error fetching doctor questions:', error);
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 }
    );
  }
}
