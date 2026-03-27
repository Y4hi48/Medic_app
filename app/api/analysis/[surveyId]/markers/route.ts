import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import type { Marker } from '@/types/markers';

// Define a type for the raw analysis result item from Prisma
interface RawAnalysisResultItem {
  marker?: string;
  definition?: string;
  result?: string;
  reference_values?: string;
  interpretation?: {
    status?: 'alert' | 'warning' | 'normal' | 'excellent';
    explanation?: string;
  };
  // Add any other properties that might exist on the item
}

export async function GET(
  request: Request,
  { params }: { params: { surveyId: string } }
) {
  await Promise.resolve(); // Add a trivial await before accessing params
  const { surveyId } = params;

  if (!surveyId) {
    return NextResponse.json(
      { error: 'Survey ID is required' },
      { status: 400 }
    );
  }

  try {
    const survey = await prisma.survey.findUnique({
      where: { survey_id: surveyId },
      select: { id: true },
    });

    if (!survey) {
      return NextResponse.json({ error: 'Survey not found' }, { status: 404 });
    }

    const analysisResult = await prisma.analysisResult.findUnique({
      where: { survey_id: survey.id },
      select: { analysis_results: true },
    });

    if (
      !analysisResult ||
      !analysisResult.analysis_results ||
      !Array.isArray(analysisResult.analysis_results)
    ) {
      return NextResponse.json(
        { error: 'Analysis results not found or in unexpected format' },
        { status: 404 }
      );
    }

    const markers = (
      analysisResult.analysis_results as RawAnalysisResultItem[]
    ).map(
      (item): Marker => ({
        marker: item.marker || 'Unknown Marker',
        definition: item.definition || 'No definition provided.',
        result: item.result || 'N/A',
        reference_values: item.reference_values || 'N/A',
        interpretation: {
          status: item.interpretation?.status || 'normal',
          explanation:
            item.interpretation?.explanation || 'No interpretation available.',
        },
      })
    );

    return NextResponse.json(markers);
  } catch (error) {
    console.error(`Failed to fetch markers for survey ${surveyId}:`, error);
    // It's good practice to avoid sending raw error messages to the client in production
    return NextResponse.json(
      { error: 'Internal server error while fetching markers' },
      { status: 500 }
    );
  }
}
