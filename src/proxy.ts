import { NextResponse } from 'next/server';
import { NextRequest } from 'next/server';
import { jwtVerify } from 'jose';
import createMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';
import { getAdminSecret } from './lib/admin-secret';

const intlMiddleware = createMiddleware(routing);

const GONE_PATHS = new Set([
  // Malformed URLs from a broken link somewhere.
  '/$', '/&', '/%24', '/%26',
  // Deleted blog posts with no topical replacement.
  ...[
    'typescript-ile-guclu-tip-guvenligi-2024',
    'nextjs-15-ile-modern-web-uygulamasi-gelistirme',
    'postgresql-performans-optimizasyonu-ileri-seviye',
    'yazilim-gelistirmede-temiz-kod-prensipleri',
    'react-native-vs-flutter-2024-karsilastirmasi',
    'kobiler-icin-dijital-donusum-yol-haritasi',
  ].map((slug) => `/tr/kurumsal/blog/${slug}`),
]);

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Permanently removed URLs Google still requests: answer 410 instead of
  // redirecting to an unrelated page (which Google would treat as a soft 404).
  if (GONE_PATHS.has(pathname) || pathname === '/menu' || pathname.startsWith('/menu/')) {
    return new NextResponse('Gone', {
      status: 410,
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'X-Robots-Tag': 'noindex' },
    });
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

  const response = intlMiddleware(requestWithPathHeaders);

  // next-intl adds the locale prefix to un-prefixed URLs (/hizmetler -> /tr/hizmetler) with
  // a 307. Google treats 307 as temporary and keeps the old URL as canonical, so make these
  // permanent. Admin and /last-hope returned earlier and are unaffected.
  const location = response.headers.get('location');
  if (response.status === 307 && location) {
    const permanent = NextResponse.redirect(location, 308);
    response.headers.forEach((value, key) => {
      if (key !== 'location' && key !== 'content-length') permanent.headers.set(key, value);
    });
    return permanent;
  }

  return response;
}

export const config = {
  matcher: [
    '/admin/:path*',
    // Match all paths except static files, Next.js internals, api, admin
    '/((?!api|admin|_next/static|_next/image|favicon\\.ico|robots\\.txt|sitemap\\.xml|site\\.webmanifest|apple-touch-icon\\.png|.*\\.[a-zA-Z0-9]+$).*)',
  ],
};
