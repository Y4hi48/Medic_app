import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { SurveyStatus } from '@prisma/client';

type LanguageData = {
  [key: string]: { [lang: string]: string }[] | undefined;
};

function getValueByLanguage(
  data: LanguageData,
  field: string,
  lang: string = 'fr',
  index: number = 0
): string | null {
  const fieldData = data?.[field];

  // Log the entire field data for debugging
  console.log(`[DEBUG] Full data for field ${field}:`, fieldData);

  if (!fieldData || !Array.isArray(fieldData) || fieldData.length <= index) {
    console.log(
      `[getValueByLanguage] Invalid data for field ${field} at index ${index}:`,
      fieldData
    );
    return null;
  }

  // Try to get value in the specified language
  const result = fieldData[index]?.[lang];
  if (result) {
    console.log(
      `[getValueByLanguage] field=${field}, lang=${lang}, index=${index}, value=${result}`
    );
    return result;
  }

  // If not found, try 'fr' as fallback
  const frResult = lang !== 'fr' ? fieldData[index]?.['fr'] : null;
  if (frResult) {
    console.log(
      `[getValueByLanguage] Using fr fallback for field=${field}, index=${index}, value=${frResult}`
    );
    return frResult;
  }

  // If still not found, try 'en' as fallback
  const enResult = lang !== 'en' ? fieldData[index]?.['en'] : null;
  if (enResult) {
    console.log(
      `[getValueByLanguage] Using en fallback for field=${field}, index=${index}, value=${enResult}`
    );
    return enResult;
  }

  // If no value found in any language, return null
  console.log(
    `[getValueByLanguage] No value found for field=${field} at index ${index}`
  );
  return null;
}

export async function POST(req: Request) {
  try {
    const data = await req.json();
    const { survey_id, ...surveyData } = data;

    console.log('[SURVEY_SUBMIT] Received data:', { survey_id, ...surveyData });

    if (!survey_id) {
      return NextResponse.json(
        {
          success: false,
          error: 'Survey ID required',
        },
        { status: 400 }
      );
    }

    // Find the survey response
    const existingSurvey = await prisma.animalSurvey.findFirst({
      where: {
        survey_id,
      },
      include: {
        user: true,
      },
    });

    if (!existingSurvey) {
      return NextResponse.json(
        {
          success: false,
          error: 'Survey not found',
        },
        { status: 404 }
      );
    }

    // Update the survey with the final data and set status to COMPLETED
    const updatedSurvey = await prisma.animalSurvey.update({
      where: {
        survey_id: survey_id,
      },
      data: {
        // Basic info
        email: surveyData.email,
        // Survey responses
        reason:
          getValueByLanguage(surveyData, 'reason', surveyData.lang) || null,
        sex: getValueByLanguage(surveyData, 'sex', surveyData.lang) || null,
        age: surveyData.age,
        weight: surveyData.weight,
        unit_weight: surveyData.unit_weight,
        lifestyle:
          getValueByLanguage(surveyData, 'lifestyle', surveyData.lang) || null,
        activity:
          getValueByLanguage(surveyData, 'activity', surveyData.lang) || null,
        diet: getValueByLanguage(surveyData, 'diet', surveyData.lang) || null,
        medicalHistory:
          getValueByLanguage(
            surveyData,
            'medicalHistory',
            surveyData.lang,
            0
          ) || null,
        medications:
          getValueByLanguage(surveyData, 'medications', surveyData.lang) ||
          null,
        symptoms:
          getValueByLanguage(surveyData, 'symptoms', surveyData.lang) || null,
        allergies:
          getValueByLanguage(surveyData, 'allergies', surveyData.lang) || null,
        // Store complete data
        json_data: JSON.stringify(surveyData),
        // Other fields
        session_id: surveyData.session_id,
        lang: surveyData.lang || 'fr',
        prompt: surveyData.prompt,
        header: surveyData.header,
        footer: surveyData.footer,
        filepassword: surveyData.filepassword,
        // Set status to COMPLETED
        status: SurveyStatus.COMPLETED,
      },
    });

    console.log('[SURVEY_SUBMIT] Updated survey:', {
      id: updatedSurvey.id,
      survey_id: updatedSurvey.survey_id,
      status: updatedSurvey.status,
    });

    // Clear session storage and localStorage after successful submission
    const clearStorageScript = `
      sessionStorage.clear();
      localStorage.clear();
    `;

    // Return success with the completed survey and user info
    return NextResponse.json({
      success: true,
      data: {
        ...updatedSurvey,
        email: existingSurvey.user.email,
        nameandfirstname:
          updatedSurvey.firstname + ' ' + updatedSurvey.lastname,
      },
      clearStorage: clearStorageScript,
    });
  } catch (error) {
    console.error('[SURVEY_SUBMIT_ERROR]', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Internal server error',
      },
      { status: 500 }
    );
  }
}
