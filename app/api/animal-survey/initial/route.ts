import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { v4 as uuidv4 } from 'uuid';
import { SurveyStatus, PaymentStatus } from '@prisma/client';

export async function POST(req: Request) {
  try {
    const data = await req.json();
    const {
      email,
      nameandfirstname,
      pdfFileName,
      pdfFileData,
      pdfPassword,
      locale,
      firstname,
      lastname,
    } = data;

    if (!email || !nameandfirstname || !pdfFileName || !pdfFileData) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Get or create user by email
    const user = await prisma.user.upsert({
      where: { email },
      update: {},
      create: {
        email,
        name: nameandfirstname,
        // Automatically create profile for new users
        Profile: {
          create: {
            created_at: new Date(),
            updated_at: new Date(),
            // Initialize with empty values - will be populated from survey data
          },
        },
      },
    });

    // Ensure existing users also have a profile
    const existingProfile = await prisma.profile.findUnique({
      where: { userId: user.id },
    });

    if (!existingProfile) {
      await prisma.profile.create({
        data: {
          userId: user.id,
          created_at: new Date(),
          updated_at: new Date(),
        },
      });
      console.log(`✅ Created missing profile for user: ${user.email}`);
    }

    // Create survey response with UUID v4
    const survey_id = uuidv4();
    const filename = `${survey_id}.pdf`;

    // Create survey response
    const newAnimalSurvey = await prisma.animalSurvey.create({
      data: {
        userId: user.id,
        survey_id,
        filename,
        filepassword: pdfPassword,
        email,
        firstname,
        lastname,
        lang: locale || 'fr',
        status: SurveyStatus.PENDING,
        payment_status: PaymentStatus.UNPAID,
      },
    });

    // Log activity for animal survey creation
    if (newAnimalSurvey) {
      await prisma.activityLog.create({
        data: {
          userId: user.id,
          type: 'animal_survey',
          animalSurveyId: newAnimalSurvey.id,
          details: `Animal survey (ID: ${newAnimalSurvey.survey_id}) was initiated.`,
        },
      });
    }

    return NextResponse.json({ surveyId: survey_id });
  } catch (error) {
    console.error('[SURVEY_INITIAL_POST]', error);
    return NextResponse.json({ error: 'Internal Error' }, { status: 500 });
  }
}
