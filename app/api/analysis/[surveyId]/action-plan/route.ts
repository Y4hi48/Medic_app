import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { z } from 'zod';

const routeContextSchema = z.object({
  params: z.object({
    surveyId: z.string(),
  }),
});

interface ActionPlanItem {
  priority: string;
  action: string;
  details: string;
  health_goals: string;
}

async function getActionPlan(
  publicSurveyId: string
): Promise<ActionPlanItem[]> {
  const survey = await prisma.survey.findUnique({
    where: { survey_id: publicSurveyId },
    select: { id: true },
  });
  if (!survey) return [];
  const result = await prisma.analysisResult.findUnique({
    where: { survey_id: survey.id },
    select: { action_plan: true },
  });
  if (!result || !Array.isArray(result.action_plan)) return [];
  return result.action_plan as unknown as ActionPlanItem[];
}

export async function GET(
  req: Request,
  context: { params: { surveyId: string } | Promise<{ surveyId: string }> }
) {
  try {
    const resolvedParams = await context.params;
    const paramsObjectSchema = routeContextSchema.shape.params;
    const validatedParamsObject = paramsObjectSchema.parse(resolvedParams);

    const actionPlanData = await getActionPlan(validatedParamsObject.surveyId);

    if (!actionPlanData || actionPlanData.length === 0) {
      return NextResponse.json(
        { error: 'No action plan found for this survey.' },
        { status: 404 }
      );
    }
    return NextResponse.json(actionPlanData);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues }, { status: 400 });
    }
    console.error('Error fetching action plan:', error);
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 }
    );
  }
}
