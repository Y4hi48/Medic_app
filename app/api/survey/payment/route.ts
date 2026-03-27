import { NextResponse } from 'next/server';
import Stripe from 'stripe';
import { ValidLocale, locales } from '@/lib/lang/i18n';
import { getDictionary } from '@/lib/lang/getDictionary';
import { getPriceByCountry } from '@/lib/utils/price-config';

// Initialize Stripe only if API key is available
const stripe = process.env.STRIPE_SECRET_KEY 
  ? new Stripe(process.env.STRIPE_SECRET_KEY, {
      apiVersion: '2025-02-24.acacia',
    })
  : null;

export async function POST(req: Request) {
  try {
    const {
      email,
      surveyId,
      locale: requestLocale,
      personalInfo,
      isProtectedRoute = false,
      serverConfig,
    } = await req.json();

    // Use the requested locale for display language but detected country for pricing
    const displayLocale = locales.includes(requestLocale as ValidLocale)
      ? (requestLocale as ValidLocale)
      : 'en-us';

    // Use the serverConfig from frontend to ensure price consistency
    const priceConfig = getPriceByCountry(serverConfig);

    const dict = await getDictionary(displayLocale);
    const baseUrl = process.env.NEXT_PUBLIC_HOST;

    if (process.env.NODE_ENV === 'development') {
      console.log('Display Locale:', displayLocale);
      console.log('Price Config:', priceConfig);
      console.log('Is Protected Route:', isProtectedRoute);
      console.log('Base URL (NEXT_PUBLIC_HOST):', baseUrl);
    }

    // Check if Stripe is configured
    if (!stripe) {
      return NextResponse.json({
        error: 'Payment processing not configured',
      }, { status: 503 });
    }

    // Determine the base path based on whether it's a protected route
    const basePath = isProtectedRoute ? '/analysis/launch-analysis' : '/launch-analysis';

    const stripeSession = await stripe.checkout.sessions.create({
      customer_email: email,
      client_reference_id: surveyId,
      payment_method_types: ['card'],
      mode: 'payment',
      locale: displayLocale.split(
        '-'
      )[0] as Stripe.Checkout.SessionCreateParams.Locale,
      line_items: [
        {
          price_data: {
            currency: priceConfig.currency,
            product_data: {
              name: dict.launchAnalysis.stripe.title,
              description: dict.launchAnalysis.stripe.description,
            },
            unit_amount: priceConfig.amount,
          },
          quantity: 1,
        },
      ],
      success_url: new URL(
        `/${displayLocale}${basePath}/success` +
          `?session_id={CHECKOUT_SESSION_ID}` +
          `&survey_id=${surveyId}` +
          `&email=${encodeURIComponent(email)}` +
          `&personalInfo=${encodeURIComponent(
            JSON.stringify(personalInfo || {})
          )}`,
        baseUrl
      ).toString(),
      cancel_url: new URL(
        `/${displayLocale}${basePath}/payment`,
        baseUrl
      ).toString(),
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
