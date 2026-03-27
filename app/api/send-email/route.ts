import { NextResponse } from 'next/server';
import sendgrid from '@sendgrid/mail';

// Configure SendGrid API Key
sendgrid.setApiKey(process.env.SENDGRID_API_KEY as string);

// API route handler
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { to, subject, text, html } = body;

    if (!to || !subject || (!text && !html)) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    const msg = {
      to,
      from:
        process.env.SENDGRID_EMAIL_FROM || 'AI DiagMe <noreply@aidiagme.com>',
      subject,
      text,
      html,
      bcc: [{ email: process.env.NEXT_PUBLIC_BCC_EMAIL as string }],
    };

    await sendgrid.send(msg);

    console.log('Email sent successfully!', {
      to,
      subject,
      bcc: process.env.NEXT_PUBLIC_BCC_EMAIL,
    });

    return NextResponse.json({
      success: true,
      message: 'Email sent successfully!',
    });
  } catch (error: unknown) {
    if (error instanceof Error) {
      console.error('[SENDGRID_ERROR]', error.message);
      return NextResponse.json(
        {
          success: false,
          error: 'Failed to send email',
          details: error.message,
        },
        { status: 500 }
      );
    }

    // Si l'erreur n'est pas une instance d'Error
    console.error('[SENDGRID_ERROR]', error);
    return NextResponse.json(
      { success: false, error: 'Unexpected error occurred' },
      { status: 500 }
    );
  }
}
