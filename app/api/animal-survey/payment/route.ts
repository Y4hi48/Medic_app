import { NextResponse } from 'next/server';
import Stripe from 'stripe';
import { ValidLocale, locales } from '@/lib/lang/i18n';

// Initialize Stripe only if API key is available
const stripe = process.env.STRIPE_SECRET_KEY 
  ? new Stripe(process.env.STRIPE_SECRET_KEY, {
      apiVersion: '2025-02-24.acacia',
    })
  : null;

// Map application locales to Stripe-supported locales
const getStripeLocale = (
  appLocale: string
): Stripe.Checkout.SessionCreateParams.Locale | undefined => {
  const localeMap: Record<string, Stripe.Checkout.SessionCreateParams.Locale> =
    {
      en: 'en',
      fr: 'fr',
      es: 'es',
      it: 'it',
      pt: 'pt-BR',
      'en-US': 'en',
      // Add more mappings as needed
    };

  // Get the base locale (e.g., 'en' from 'en-US')
  const baseLocale = appLocale.split('-')[0];

  // Return the mapped locale or fall back to 'auto'
  return localeMap[appLocale] || localeMap[baseLocale] || 'auto';
};

export async function POST(req: Request) {
  try {
    const {
      email,
      surveyId,
      locale: requestLocale,
      pdfFileName,
      pdfFileSize,
      pdfPassword,
      personalInfo,
    } = await req.json();

    // Validate the locale from the request
    const locale = locales.includes(requestLocale as ValidLocale)
      ? requestLocale
      : 'fr';

    if (!email || !surveyId) {
      return new NextResponse('Email and Survey ID required', { status: 400 });
    }

    // Check if Stripe is configured
    if (!stripe) {
      return NextResponse.json({
        error: 'Payment processing not configured',
      }, { status: 503 });
    }

    // Add logging to debug the URL construction
    const baseUrl = process.env.NEXT_PUBLIC_HOST;
    console.log('Base URL:', baseUrl);

    const stripeSession = await stripe.checkout.sessions.create({
      customer_email: email,
      client_reference_id: surveyId,
      payment_method_types: ['card'],
      mode: 'payment',
      locale: getStripeLocale(locale),
      line_items: [
        {
          price_data: {
            currency: locale === 'en' ? 'usd' : 'eur',
            product_data: {
              name: 'AI DiagMe: 1 x AI Report',
              description:
                "Receive in minutes a detailed, clear and fully personalized AI report on your animal's health.",
            },
            unit_amount: locale === 'fr' ? 790 : 790,
          },
          quantity: 1,
        },
      ],
      success_url: new URL(
        `/${locale}/animal-analysis/success` +
          `?animalAnalysis_session_id={CHECKOUT_SESSION_ID}` +
          `&animalAnalysis_survey_id=${surveyId}` +
          `&animalAnalysis_email=${encodeURIComponent(email)}` +
          `&animalAnalysis_pdfFileName=${encodeURIComponent(
            pdfFileName || ''
          )}` +
          `&animalAnalysis_pdfFileSize=${encodeURIComponent(
            pdfFileSize || ''
          )}` +
          `&animalAnalysis_pdfPassword=${encodeURIComponent(
            pdfPassword || ''
          )}` +
          `&animalAnalysis_personalInfo=${encodeURIComponent(
            JSON.stringify(personalInfo || {})
          )}`,
        baseUrl
      ).toString(),
      cancel_url: new URL(`/${locale}/animal-analysis`, baseUrl).toString(),
      allow_promotion_codes: true,
    });

    return NextResponse.json({
      url: stripeSession.url,
      session_id: stripeSession.id,
    });
  } catch (error) {
    console.error('[STRIPE_PAYMENT]', error);
    return new NextResponse('Internal Error', { status: 500 });
  }
}
