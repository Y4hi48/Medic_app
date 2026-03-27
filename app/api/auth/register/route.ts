import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { v4 as uuidv4 } from 'uuid';
import { sendLoginMagicLink } from '@/lib/email/send-magic-link';
import { getLanguageFromLocale } from '@/lib/lang/i18n';
import sgMail from '@sendgrid/mail';

if (!process.env.SENDGRID_API_KEY) {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('SENDGRID_API_KEY is not set in production');
  } else {
    console.warn('SENDGRID_API_KEY is not set - email functionality will be disabled');
  }
}

if (process.env.SENDGRID_API_KEY) {
  sgMail.setApiKey(process.env.SENDGRID_API_KEY);
}

export async function POST(request: Request) {
  try {
    const { email, name, locale = 'en-us' } = await request.json();

    if (!email) {
      return NextResponse.json(
        {
          error: 'Email is required',
          code: 'EMAIL_REQUIRED',
        },
        { status: 400 }
      );
    }

    // Convert locale to language code (e.g., 'en-us' -> 'en')
    const language = getLanguageFromLocale(locale) as 'en' | 'fr';

    // Check if user exists
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    // Allow registration if user exists but hasn't completed registration
    if (existingUser) {
      if (
        existingUser.passwordHash &&
        existingUser.sendgridContactId &&
        existingUser.emailVerified
      ) {
        return NextResponse.json(
          {
            error: 'Email already registered and verified',
            code: 'EMAIL_ALREADY_REGISTERED',
          },
          { status: 400 }
        );
      }

      // If user exists but hasn't completed registration, update the existing user
      const expires = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes
      const token = uuidv4();

      try {
        // Create Sendgrid contact if API key is available
        let sendgridContactId: string | null = null;
        
        if (process.env.SENDGRID_API_KEY) {
          const response = await fetch(
            'https://api.sendgrid.com/v3/marketing/contacts',
            {
              method: 'PUT',
              headers: {
                Authorization: `Bearer ${process.env.SENDGRID_API_KEY}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                contacts: [
                  {
                    email,
                    first_name: name?.split(' ')[0] || '',
                    last_name: name?.split(' ').slice(1).join(' ') || '',
                  },
                ],
              }),
            }
          );

          if (!response.ok) {
            const errorText = await response.text();
            console.error('Failed to create Sendgrid contact:', errorText);
            return NextResponse.json(
              {
                error: 'Failed to create contact. Please try again later.',
                code: 'SENDGRID_CONTACT_FAILED',
              },
              { status: 500 }
            );
          }

          const sendgridData = await response.json();
          sendgridContactId = sendgridData.job_id;
        } else {
          console.warn('SENDGRID_API_KEY not set - skipping contact creation');
        }

        const updatedUser = await prisma.$transaction(async (tx) => {
          // Update existing user
          const user = await tx.user.update({
            where: { email },
            data: {
              name,
              sendgridContactId,
              verificationTokens: {
                create: {
                  token,
                  expires,
                },
              },
            },
          });

          // Check if user has a profile, create one if missing
          const existingProfile = await tx.profile.findUnique({
            where: { userId: user.id },
          });

          if (!existingProfile) {
            await tx.profile.create({
              data: {
                userId: user.id,
                created_at: new Date(),
                updated_at: new Date(),
                // Initialize with empty values - will be populated later from surveys/analysis
              },
            });
            console.log(`✅ Created missing profile for existing user: ${user.email}`);
          }

          // Send verification email
          const verificationUrl = `${process.env.NEXT_PUBLIC_HOST}/${locale}/set-password?token=${token}`;
          await sendLoginMagicLink(
            email,
            name || '',
            language,
            verificationUrl,
            'password'
          );

          return user;
        });

        return NextResponse.json(
          {
            email: updatedUser.email,
            message: 'Verification email sent. Please check your inbox.',
            code: 'VERIFICATION_EMAIL_SENT',
          },
          { status: 201 }
        );
      } catch (error) {
        console.error('Error updating existing user:', error);
        return NextResponse.json(
          {
            error: 'Failed to update user. Please try again later.',
            code: 'UPDATE_USER_FAILED',
          },
          { status: 500 }
        );
      }
    }

    try {
      // Create Sendgrid contact if API key is available
      let sendgridContactId: string | null = null;
      
      if (process.env.SENDGRID_API_KEY) {
        const response = await fetch(
          'https://api.sendgrid.com/v3/marketing/contacts',
          {
            method: 'PUT',
            headers: {
              Authorization: `Bearer ${process.env.SENDGRID_API_KEY}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              contacts: [
                {
                  email,
                  first_name: name?.split(' ')[0] || '',
                  last_name: name?.split(' ').slice(1).join(' ') || '',
                },
              ],
          }),
        }
      );        if (!response.ok) {
          const errorText = await response.text();
          console.error('Failed to create Sendgrid contact:', errorText);
          return NextResponse.json(
            {
              error: 'Failed to create contact. Please try again later.',
              code: 'SENDGRID_CONTACT_FAILED',
            },
            { status: 500 }
          );
        }

        const sendgridData = await response.json();
        sendgridContactId = sendgridData.job_id;
      } else {
        console.warn('SENDGRID_API_KEY not set - skipping contact creation');
      }

      // Create user and verification token in a transaction
      const expires = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes
      const token = uuidv4();

      const user = await prisma.$transaction(async (tx) => {
        // Create user with automatic profile creation
        const user = await tx.user.create({
          data: {
            email,
            name,
            sendgridContactId,
            verificationTokens: {
              create: {
                token,
                expires,
              },
            },
            // Automatically create an empty profile for the new user
            Profile: {
              create: {
                created_at: new Date(),
                updated_at: new Date(),
                // Initialize with empty values - will be populated later from surveys/analysis
              },
            },
          },
        });

        // Send verification email
        const verificationUrl = `${process.env.NEXT_PUBLIC_HOST}/${locale}/set-password?token=${token}`;
        await sendLoginMagicLink(
          email,
          name || '',
          language,
          verificationUrl,
          'password'
        );

        return user;
      });

      return NextResponse.json(
        {
          email: user.email,
          message: 'Verification email sent. Please check your inbox.',
          code: 'VERIFICATION_EMAIL_SENT',
        },
        { status: 201 }
      );
    } catch (error) {
      console.error('Registration error:', error);
      return NextResponse.json(
        {
          error: 'Failed to register user. Please try again later.',
          code: 'REGISTRATION_FAILED',
        },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error('Registration error:', error);
    return NextResponse.json(
      {
        error: 'Failed to process registration. Please try again later.',
        code: 'REGISTRATION_PROCESS_FAILED',
      },
      { status: 500 }
    );
  }
}
