import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getToken } from 'next-auth/jwt';
import { defaultLocale, locales, getLegacyLocaleMap } from '@/lib/lang/i18n';

// Get legacy locale mapping from i18n helper
const legacyLocaleMap = getLegacyLocaleMap();

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const firstSegment = pathname?.split('/')[1];

  // Handle legacy locale format first
  if (firstSegment && legacyLocaleMap[firstSegment]) {
    const newLocale = legacyLocaleMap[firstSegment];
    const remainingPath = pathname.substring(firstSegment.length + 1) || '';
    return NextResponse.redirect(
      new URL(
        `/${newLocale}${remainingPath ? `/${remainingPath}` : ''}`,
        request.url
      )
    );
  }

  // Handle locale routing
  if (!locales.includes(firstSegment as (typeof locales)[number])) {
    const savedLocale = request.cookies.get('locale')?.value;
    const locale =
      savedLocale && locales.includes(savedLocale as (typeof locales)[number])
        ? savedLocale
        : defaultLocale;
    return NextResponse.redirect(
      new URL(`/${locale}${pathname === '/' ? '' : pathname}`, request.url)
    );
  }

  const token = await getToken({
    req: request,
    secret: process.env.NEXTAUTH_SECRET,
    secureCookie: process.env.NODE_ENV === 'production',
    cookieName: 'next-auth.session-token',
  });

  // Define path patterns
  const isAuthRoute =
    pathname?.includes('/signin') || pathname?.includes('/signup');
  const isLaunchAnalysisRoute = pathname?.includes('/launch-analysis');
  const isAnimalAnalysisRoute = pathname.includes('/animal-analysis');
  const isSetPasswordRoute = pathname?.includes('/set-password');
  const isVerifySignInRoute = pathname?.includes('/verify-signin');
  const isAdminRoute = pathname?.includes('/admin-');

  // Determine if launch-analysis should be public based on server type
  const isLaunchAnalysisPublic = isLaunchAnalysisRoute;
  //serverType.toUpperCase() === 'PROD' && isLaunchAnalysisRoute;

  // In non-PROD environments, launch-analysis is only for admins
  //const isLaunchAnalysisAdminOnly = isLaunchAnalysisRoute;
  //serverType.toUpperCase() !== 'PROD' && isLaunchAnalysisRoute;

  const isPublicRoute =
    isAuthRoute ||
    isLaunchAnalysisPublic || // Only public in PROD
    // isAnimalAnalysisRoute || TODO: Uncomment this when animal analysis route is implemented
    isSetPasswordRoute ||
    isVerifySignInRoute;
  const isProtectedRoute = !isPublicRoute;

  // Redirect if accessing auth routes while logged in
  if (isAuthRoute && token) {
    // For signup routes with query parameters, allow access (for account creation flow)
    if (pathname?.includes('/signup') && request.nextUrl.searchParams.size > 0) {
      // Allow access to signup with query parameters even when logged in
      return NextResponse.next();
    }
    
    const redirectPath =
      token.role === 'ADMIN'
        ? `/${firstSegment}/admin-dashboard` // Redirect admins to admin dashboard
        : `/${firstSegment}/recent-activities`; // Regular users to recent activities
    return NextResponse.redirect(new URL(redirectPath, request.url));
  }

  // Handle launch-analysis in non-PROD environments (admin only)
  // if (isLaunchAnalysisAdminOnly && (!token || token.role !== 'ADMIN')) {
  //   return NextResponse.redirect(
  //     new URL(`/${firstSegment}/signin`, request.url)
  //   );
  // }

  // Redirect if accessing protected routes while logged out
  if (isProtectedRoute && !token) {
    return NextResponse.redirect(
      new URL(`/${firstSegment}/signin`, request.url)
    );
  }

  // Check admin access
  // if (isAdminRoute && (!token || token.role !== 'ADMIN')) { TODO: Uncomment this to replace the below when animal analysis route is implemented
  if (
    (isAdminRoute || isAnimalAnalysisRoute) &&
    (!token || token.role !== 'ADMIN')
  ) {
    console.log('Admin route check:', { token, role: token?.role });
    return NextResponse.redirect(
      new URL(`/${firstSegment}/recent-activities`, request.url)
    );
  }

  return NextResponse.next();
}

// Specify which routes to run middleware on
export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|icons).*)'],
};
