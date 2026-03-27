import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { v4 as uuidv4 } from 'uuid';
import { getLanguageFromLocale, ValidLocale, locales } from '@/lib/lang/i18n';
import sgMail from '@sendgrid/mail';

// Helper to get email template config from DB, fallback to 'fr' if not found
async function getEmailConfig(key: string, lang: string) {
  const baseLanguage = lang.split('-')[0].toLowerCase();
  let configValue = await prisma.configValue.findUnique({
    where: { key_language: { key, language: baseLanguage } },
  });
  if (!configValue && baseLanguage !== 'fr') {
    // fallback to 'fr'
    configValue = await prisma.configValue.findUnique({
      where: { key_language: { key, language: 'fr' } },
    });
  }
  if (!configValue) {
    throw new Error(
      `Email config not found for key: ${key} and lang: ${baseLanguage}`
    );
  }
  return { subject: configValue.description, templateId: configValue.value };
}

sgMail.setApiKey(process.env.SENDGRID_API_KEY as string);

export async function POST(request: Request) {
  try {
    const { email, locale = 'en-us' } = await request.json();

    if (!email) {
      return NextResponse.json(
        {
          error: 'Email is required',
          code: 'EMAIL_REQUIRED',
        },
        { status: 400 }
      );
    }

    // Validate locale
    if (!locales.includes(locale as ValidLocale)) {
      return NextResponse.json(
        {
          error: 'Invalid locale',
          code: 'INVALID_LOCALE',
        },
        { status: 400 }
      );
    }

    // Check if user exists and is verified
    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, name: true, emailVerified: true },
    });

    if (!user) {
      return NextResponse.json(
        {
          error: 'User not found. Please register first.',
          code: 'USER_NOT_FOUND',
        },
        { status: 400 }
      );
    }

    if (!user.emailVerified) {
      return NextResponse.json(
        {
          error: 'Email not verified. Please register first.',
          code: 'EMAIL_NOT_VERIFIED',
        },
        { status: 400 }
      );
    }

    // Create verification token
    const expires = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes
    const token = uuidv4();

    await prisma.$transaction(async (tx) => {
      // Delete any existing tokens for this user
      await tx.verificationToken.deleteMany({
        where: { userId: user.id },
      });

      // Create new token
      await tx.verificationToken.create({
        data: {
          token,
          expires,
          userId: user.id,
        },
      });

      // Convert locale to language code (e.g., 'en-us' -> 'en')
      const language = getLanguageFromLocale(locale as ValidLocale) as
        | 'en'
        | 'fr';
      const verificationUrl = `${process.env.NEXT_PUBLIC_HOST}/${locale}/verify-signin?token=${token}`;
      // Fetch template config from DB, fallback to fr
      const { subject, templateId } = await getEmailConfig(
        'email_template_magic_link',
        language
      );
      // Parse firstname and lastname from user.name (fallback to empty string)
      const [firstname, ...lastnameParts] = (user.name || '').split(' ');
      const lastname = lastnameParts.join(' ');
      const msg = {
        to: email,
        from:
          process.env.SENDGRID_EMAIL_FROM || 'AI DiagMe <noreply@aidiagme.com>',
        subject: subject ?? 'Sign in to AI DiagMe',
        templateId,
        dynamicTemplateData: {
          firstname: firstname || '',
          lastname: lastname || '',
          connexion: verificationUrl,
        },
      };
      await sgMail.send(msg);
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Magic link error:', error);
    return NextResponse.json(
      {
        error: 'Failed to send magic link. Please try again later.',
        code: 'SEND_LINK_FAILED',
      },
      { status: 500 }
    );
  }
}
