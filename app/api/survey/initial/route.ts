import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { v4 as uuidv4 } from 'uuid';
import { SurveyStatus, PaymentStatus } from '@prisma/client';
import { emitSurveyCreated } from '@/lib/events/survey-event-helpers';
import { scheduleReminderEmail } from '@/lib/queues/email-queue';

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
    const newSurvey = await prisma.survey.create({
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

    // 🚀 Emit survey creation event
    emitSurveyCreated(survey_id, user.id);

    // Log activity for survey creation
    if (newSurvey) {
      await prisma.activityLog.create({
        data: {
          userId: user.id,
          type: 'survey',
          surveyId: newSurvey.id,
          details: `Survey (ID: ${newSurvey.survey_id}) was initiated.`,
        },
      });
    }

    // 📧 Schedule the reminder email using BullMQ
    const tenMinutesDelay = 10 * 60 * 1000; // Production: 10 minutes
    // const oneMinuteDelay = 1 * 60 * 1000; // Development: 1 minute
    
    try {
      await scheduleReminderEmail(
        newSurvey.survey_id,
        email,
        locale || 'fr',
        tenMinutesDelay
      );
      console.log(`📧 Reminder email scheduled for survey: ${newSurvey.survey_id}`);
    } catch (queueError) {
      console.error('Failed to schedule reminder email:', queueError);
      // Don't fail the survey creation if email scheduling fails
    }

    return NextResponse.json({ surveyId: newSurvey.survey_id });
  } catch (error) {
    console.error('Error creating survey:', error);
    return NextResponse.json({ error: 'Internal Error' }, { status: 500 });
  }
}
