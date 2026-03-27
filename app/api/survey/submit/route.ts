import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { SurveyStatus } from '@prisma/client';
import { emitSurveyStatusChange } from '@/lib/events/survey-event-helpers';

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
    const existingSurvey = await prisma.survey.findFirst({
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

    // Update the survey with the final data and set status to IN_TRAITMENT
    const updatedSurvey = await prisma.survey.update({
      where: {
        survey_id: survey_id,
      },
      data: {
        // Basic info
        email: surveyData.email,
        // Survey responses
        raison:
          getValueByLanguage(surveyData, 'raison', surveyData.lang) || null,
        sexe: getValueByLanguage(surveyData, 'sexe', surveyData.lang) || null,
        age: surveyData.age,
        taille: surveyData.taille,
        poids: surveyData.poids,
        unit_poids: surveyData.unit_poids,
        unit_taille: surveyData.unit_taille,
        fume: getValueByLanguage(surveyData, 'fume', surveyData.lang) || null,
        alcool:
          getValueByLanguage(surveyData, 'alcool', surveyData.lang) || null,
        physique:
          getValueByLanguage(surveyData, 'physique', surveyData.lang) || null,
        regime:
          getValueByLanguage(surveyData, 'regime', surveyData.lang) || null,
        antecedents_medicaux:
          getValueByLanguage(
            surveyData,
            'antecedents_medicaux',
            surveyData.lang,
            0
          ) || null,
        antecedents_familiaux:
          getValueByLanguage(
            surveyData,
            'antecedents_medicaux',
            surveyData.lang,
            1
          ) || null,
        medicament_en_cours:
          getValueByLanguage(
            surveyData,
            'medicament_en_cours',
            surveyData.lang
          ) || null,
        symptomes_actuels:
          getValueByLanguage(
            surveyData,
            'symptomes_actuels',
            surveyData.lang
          ) || null,
        allergie:
          getValueByLanguage(surveyData, 'allergie', surveyData.lang) || null,
        // Store complete data
        json_data: JSON.stringify(surveyData),
        // Other fields
        session_id: surveyData.session_id,
        lang: surveyData.lang || 'fr',
        prompt: surveyData.prompt,
        header: surveyData.header,
        footer: surveyData.footer,
        filepassword: surveyData.filepassword,
        // Set status to IN_TRAITMENT after form submission
        status: SurveyStatus.IN_TRAITMENT,
      },
    });

    console.log('[SURVEY_SUBMIT] Updated survey:', {
      id: updatedSurvey.id,
      survey_id: updatedSurvey.survey_id,
      status: updatedSurvey.status,
    });

    // 🚀 Emit dashboard update event for survey status change
    emitSurveyStatusChange(
      updatedSurvey.survey_id,
      updatedSurvey.userId,
      'PENDING', // Previous status
      'IN_TRAITMENT' // New status
    );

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
