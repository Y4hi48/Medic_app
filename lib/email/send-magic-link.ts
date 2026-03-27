import sgMail from '@sendgrid/mail';

const isDevelopment = process.env.NODE_ENV === 'development';
const hasSendGridKey = !!process.env.SENDGRID_API_KEY;

if (!isDevelopment && !hasSendGridKey) {
  throw new Error('SENDGRID_API_KEY is not set in production');
}

if (hasSendGridKey) {
  sgMail.setApiKey(process.env.SENDGRID_API_KEY!);
}

export function getEmailTemplate(
  name: string,
  magicLink: string,
  locale: 'en' | 'fr' = 'en',
  type: 'password' | 'signin' = 'password'
) {
  const content = {
    password: {
      en: {
        subject: 'Set Your Password - AI DiagMe',
        title: 'Set Your Password',
        greeting: `Hello ${name},`,
        message:
          'Click the button below to set your password. This link will expire in 15 minutes.',
        button: 'Set Password',
        warning: 'If you did not request this email, please ignore it.',
        footer: 'This is an automated message, please do not reply.',
      },
      fr: {
        subject: 'Définissez votre mot de passe - AI DiagMe',
        title: 'Définissez votre mot de passe',
        greeting: `Bonjour ${name},`,
        message:
          'Cliquez sur le bouton ci-dessous pour définir votre mot de passe. Ce lien expirera dans 15 minutes.',
        button: 'Définir le mot de passe',
        warning: "Si vous n'avez pas demandé cet e-mail, veuillez l'ignorer.",
        footer: 'Ceci est un message automatique, merci de ne pas répondre.',
      },
    },
    signin: {
      en: {
        subject: 'Sign in to AI DiagMe',
        title: 'Sign in to your account',
        greeting: `Hello ${name},`,
        message:
          'Click the button below to sign in to your account. This link will expire in 15 minutes.',
        button: 'Sign in',
        warning: 'If you did not request this email, please ignore it.',
        footer: 'This is an automated message, please do not reply.',
      },
      fr: {
        subject: 'Connectez-vous à AI DiagMe',
        title: 'Connectez-vous à votre compte',
        greeting: `Bonjour ${name},`,
        message:
          'Cliquez sur le bouton ci-dessous pour vous connecter à votre compte. Ce lien expirera dans 15 minutes.',
        button: 'Se connecter',
        warning: "Si vous n'avez pas demandé cet e-mail, veuillez l'ignorer.",
        footer: 'Ceci est un message automatique, merci de ne pas répondre.',
      },
    },
  } as const;

  const selectedContent = content[type][locale];

  return {
    subject: selectedContent.subject,
    html: `
<!DOCTYPE html>
<html>
<head>
  <title>${selectedContent.title} - AI DiagMe</title>
</head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="text-align: center; margin-bottom: 30px;">
    <img src="https://aidiagme.com/logo.png" alt="AI DiagMe Logo" style="max-width: 200px;">
  </div>
  
  <h1 style="color: #2563eb; margin-bottom: 20px;">${selectedContent.title}</h1>
  
  <p>${selectedContent.greeting}</p>
  
  <p>${selectedContent.message}</p>
  
  <div style="text-align: center; margin: 30px 0;">
    <a href="${magicLink}" target="_blank" style="background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
      ${selectedContent.button}
    </a>
  </div>
  
  <p style="margin-bottom: 20px;">
    ${selectedContent.warning}
  </p>
  
  <div style="margin-top: 40px; padding-top: 20px; border-top: 1px solid #eee; font-size: 14px; color: #666;">
    <p>${selectedContent.footer}</p>
  </div>
</body>
</html>
`,
  };
}

export async function sendLoginMagicLink(
  email: string,
  name: string,
  locale: 'en' | 'fr',
  magicLink: string,
  type: 'password' | 'signin' = 'signin'
) {
  const { subject, html } = getEmailTemplate(name, magicLink, locale, type);

  // In development without SendGrid, just log the email
  if (isDevelopment && !hasSendGridKey) {
    console.log('\n=== EMAIL WOULD BE SENT ===');
    console.log(`To: ${email}`);
    console.log(`Subject: ${subject}`);
    console.log(`Magic Link: ${magicLink}`);
    console.log('============================\n');
    return; // Skip actual sending
  }

  const msg = {
    to: email,
    from: process.env.SENDGRID_EMAIL_FROM || 'AI DiagMe <noreply@aidiagme.com>',
    subject,
    html,
  };

  try {
    await sgMail.send(msg);
  } catch (error) {
    console.error('Error sending email:', error);
    throw new Error('Failed to send email');
  }
}
