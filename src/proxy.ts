import { NextResponse } from 'next/server';
import { NextRequest } from 'next/server';
import { jwtVerify } from 'jose';
import createMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';
import { getAdminSecret } from './lib/admin-secret';

const intlMiddleware = createMiddleware(routing);

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Malformed URLs Google picked up from a broken link somewhere (/$, /&).
  if (pathname === '/$' || pathname === '/&' || pathname === '/%24' || pathname === '/%26') {
    return NextResponse.redirect(new URL('/tr', request.url), 301);
  }

  // Standalone public route outside the [locale] tree (e.g. Google Play
  // privacy policy URL) — must stay reachable at its literal path, not
  // redirected to /tr/last-hope/... by the intl middleware.
  if (pathname.startsWith('/last-hope')) {
    return NextResponse.next();
  }

  // Admin JWT auth — runs first, bypasses locale routing entirely
  if (pathname.startsWith('/admin')) {
    if (pathname === '/admin/login') return NextResponse.next();

    const token = request.cookies.get('admin-auth')?.value;
    if (!token)
      return NextResponse.redirect(new URL('/admin/login', request.url));

    try {
      await jwtVerify(token, getAdminSecret());
    } catch {
      return NextResponse.redirect(new URL('/admin/login', request.url));
    }

    return NextResponse.next();
  }

  // Detect locale from path
  const localeFromPath = pathname.split('/')[1];
  const locale = routing.locales.includes(localeFromPath as (typeof routing.locales)[number])
    ? localeFromPath
    : routing.defaultLocale;

  // Forward pathname and locale as request headers so server components can read them
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-locale', locale);
  requestHeaders.set('x-pathname', pathname);

  // Run intl middleware with the injected request headers so server components
  // can read x-pathname/x-locale while next-intl keeps its rewrites intact.
  const requestWithPathHeaders = new NextRequest(request.url, {
    headers: requestHeaders,
    method: request.method,
  });

  return intlMiddleware(requestWithPathHeaders);
}

export const config = {
  matcher: [
    '/admin/:path*',
    // Match all paths except static files, Next.js internals, api, admin
    '/((?!api|admin|_next/static|_next/image|favicon\\.ico|robots\\.txt|sitemap\\.xml|site\\.webmanifest|apple-touch-icon\\.png|.*\\.[a-zA-Z0-9]+$).*)',
  ],
};
