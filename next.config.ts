import type { NextConfig } from "next";
import path from "node:path";
import createNextIntlPlugin from 'next-intl/plugin';
import { SERVICES, INDUSTRIES } from './src/lib/en-site-data';
import { LEGACY_BLOG_SLUGS } from './src/lib/blog-legacy-slugs';
import { ENGLISH_ENABLED } from './src/i18n/english';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

type Redirect = { source: string; destination: string; permanent: true };
const r = (source: string, destination: string): Redirect => ({ source, destination, permanent: true });

// Wrong-locale URLs that Google already crawled (and now 404s). Each locale tree has
// its own slugs (EN: /services, /sectoral-software, /solutions, /web-design-examples;
// TR: /hizmetler, /sektorel-yazilimlar, /cozumler, /site-ornekleri). Map every
// cross-locale hit to its real counterpart; unknown slugs fall back to the hub.
// Numeric blog slugs → descriptive slugs, 301 (single hop from /en too, ahead of
// the /en/kurumsal catch-all below).
const legacyBlogRedirects = Object.entries(LEGACY_BLOG_SLUGS).flatMap(([oldSlug, newSlug]) =>
  ['/tr', '/en'].map((prefix) => ({
    source: `${prefix}/kurumsal/blog/${oldSlug}`,
    destination: `/tr/kurumsal/blog/${newSlug}`,
    statusCode: 301 as const,
  })),
);

const crossLocaleRedirects: Redirect[] = [
  // Root: permanent (308) instead of next-intl's temporary 307, so Google treats /tr
  // as the canonical Turkish homepage rather than indexing `/`.
  r('/', '/tr'),
  // Services: per-slug first, hub catch-all after.
  ...SERVICES.flatMap((s) => [
    r(`/tr/services/${s.slug}`, `/tr/hizmetler/${s.trSlug}`),
    r(`/en/hizmetler/${s.trSlug}`, `/en/services/${s.slug}`),
  ]),
  r('/tr/services/:path*', '/tr/hizmetler'),
  r('/en/hizmetler/:path*', '/en/services'),
  // Sectoral software
  ...INDUSTRIES.flatMap((i) => [
    r(`/tr/sectoral-software/${i.slug}`, `/tr/sektorel-yazilimlar/${i.trSlug}`),
    r(`/en/sektorel-yazilimlar/${i.trSlug}`, `/en/sectoral-software/${i.slug}`),
  ]),
  r('/tr/sectoral-software/:path*', '/tr/sektorel-yazilimlar'),
  r('/en/sektorel-yazilimlar/:path*', '/en/sectoral-software'),
  // Solutions (slugs are identical in both locales)
  r('/tr/solutions', '/tr/cozumler'),
  r('/tr/solutions/:slug', '/tr/cozumler/:slug'),
  r('/en/cozumler', '/en/solutions'),
  r('/en/cozumler/:slug', '/en/solutions/:slug'),
  r('/solutions', '/en/solutions'),
  r('/solutions/:slug', '/en/solutions/:slug'),
  // Design examples
  r('/tr/web-design-examples', '/tr/site-ornekleri'),
  r('/en/site-ornekleri/:path*', '/en/web-design-examples'),
  r('/en/site-ornekleri', '/en/web-design-examples'),
  r('/en/demo-siteler/:path*', '/en/web-design-examples'),
  // Kurumsal + city pages are Turkish-only; their /en URLs were noindexed duplicates.
  r('/en/kurumsal', '/tr/kurumsal/hakkimizda'),
  r('/en/kurumsal/:path*', '/tr/kurumsal/:path*'),
  r('/en/yazilim-firmasi', '/tr/yazilim-firmasi'),
  r('/en/yazilim-firmasi/:path*', '/tr/yazilim-firmasi/:path*'),
  // Removed pages that Google still requests (deleted blog posts and /menu/* answer 410 in src/proxy.ts).
  r('/tr/hizmetler/backend-ve-api-gelistirme', '/tr/hizmetler/ozel-yazilim-yonetim-panelleri'),
];

// English switched off (src/i18n/english.ts). Permanent (308) so search engines fold
// the old English URLs into the Turkish pages (business decision, 2026-12-05).
// Specific mappings first, catch-all last.
const t = (source: string, destination: string) => ({ source, destination, permanent: true as const });

const englishOffRedirects = [
  t('/en', '/tr'),
  t('/en/services', '/tr/hizmetler'),
  ...SERVICES.map((s) => t(`/en/services/${s.slug}`, `/tr/hizmetler/${s.trSlug}`)),
  t('/en/services/:path*', '/tr/hizmetler'),
  t('/en/sectoral-software', '/tr/sektorel-yazilimlar'),
  ...INDUSTRIES.map((i) => t(`/en/sectoral-software/${i.slug}`, `/tr/sektorel-yazilimlar/${i.trSlug}`)),
  t('/en/sectoral-software/:path*', '/tr/sektorel-yazilimlar'),
  t('/en/solutions', '/tr/cozumler'),
  t('/en/solutions/:slug', '/tr/cozumler/:slug'),
  t('/en/web-design-examples', '/tr/site-ornekleri'),
  t('/en/:path*', '/tr/:path*'),
  // Unprefixed English slugs: map to the matching TR page, not just the hub.
  ...SERVICES.map((s) => t(`/services/${s.slug}`, `/tr/hizmetler/${s.trSlug}`)),
  ...INDUSTRIES.map((i) => t(`/sectoral-software/${i.slug}`, `/tr/sektorel-yazilimlar/${i.trSlug}`)),
];

/** While English is off, older redirects that end on an /en page go straight to TR (one hop). */
function turkishTarget(destination: string): string {
  const exact = englishOffRedirects.find((x) => x.source === destination);
  if (exact) return exact.destination;
  if (destination === '/en/services/:slug') return '/tr/hizmetler';
  if (destination === '/en/sectoral-software/:slug') return '/tr/sektorel-yazilimlar';
  return destination.replace(/^\/en\/solutions/, '/tr/cozumler').replace(/^\/en(?=\/|$)/, '/tr');
}

const nextConfig: NextConfig = {
  // No root layout: [locale]/layout.tsx and (plain)/layout.tsx are separate root layouts so
  // <html lang> is correct in server HTML. Unmatched URLs are served by app/global-not-found.tsx.
  experimental: {
    globalNotFound: true,
  },
  turbopack: {
    root: path.resolve(__dirname),
  },
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        pathname: "/**",
      },
    ],
  },
  async headers() {
    // CSP and Trusted Types are intentionally not set here: GTM and Cloudflare inject
    // inline scripts, so they need a Report-Only rollout first.
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
        ],
      },
    ];
  },
  async redirects() {
    const redirects = [
      ...legacyBlogRedirects,
      ...crossLocaleRedirects,
      // Bare (unprefixed) hits on English-slug route trees. next-intl's
      // localePrefix:"always" auto-prefixes any unprefixed path with the
      // *default* locale (tr), which would send these straight into a
      // TR-locale request for an English-only slug and 404 (see the
      // locale gates in services/page.tsx, sectoral-software/page.tsx,
      // web-design-examples/page.tsx). Route them to their real /en/ home
      // instead. Do NOT translate the slug — these trees don't have a TR
      // equivalent path (see src/lib/en-site-data.ts href builders).
      // Removed service: Game Development (page deleted). Send old URLs to the hubs.
      {
        source: "/hizmetler/oyun-gelistirme",
        destination: "/tr/hizmetler",
        permanent: true,
      },
      {
        source: "/tr/hizmetler/oyun-gelistirme",
        destination: "/tr/hizmetler",
        permanent: true,
      },
      {
        source: "/services/game-development",
        destination: "/en/services",
        permanent: true,
      },
      {
        source: "/en/services/game-development",
        destination: "/en/services",
        permanent: true,
      },
      {
        source: "/services",
        destination: "/en/services",
        permanent: true,
      },
      {
        source: "/services/:slug",
        destination: "/en/services/:slug",
        permanent: true,
      },
      {
        source: "/sectoral-software",
        destination: "/en/sectoral-software",
        permanent: true,
      },
      {
        source: "/sectoral-software/:slug",
        destination: "/en/sectoral-software/:slug",
        permanent: true,
      },
      {
        source: "/web-design-examples",
        destination: "/en/web-design-examples",
        permanent: true,
      },
      // Blog → /tr/kurumsal/blog
      {
        source: "/blog",
        destination: "/tr/kurumsal/blog",
        permanent: true,
      },
      {
        source: "/blog/:slug",
        destination: "/tr/kurumsal/blog/:slug",
        permanent: true,
      },
      // Hakkımızda → /tr/kurumsal/hakkimizda
      {
        source: "/hakkimizda",
        destination: "/tr/kurumsal/hakkimizda",
        permanent: true,
      },
      // İletişim → /tr/kurumsal/iletisim
      {
        source: "/iletisim",
        destination: "/tr/kurumsal/iletisim",
        permanent: true,
      },
      // Projects → /tr (homepage)
      {
        source: "/projects",
        destination: "/tr",
        permanent: true,
      },
    ];

    if (ENGLISH_ENABLED) return redirects;

    return [
      // Numeric blog slugs keep their own single-hop 301 (they also cover /en/...).
      ...legacyBlogRedirects,
      // Permanent TR-only and removed-page rules that start under /en.
      ...redirects.filter((x) => /^\/en\/(kurumsal|yazilim-firmasi|hizmetler|cozumler|sektorel-yazilimlar|site-ornekleri|demo-siteler|services\/game-development)/.test(x.source))
        .map((x) => ({ ...x, destination: turkishTarget(x.destination) })),
      ...englishOffRedirects,
      ...redirects.map((x) => ({ ...x, destination: turkishTarget(x.destination) })),
    ];
  },
};

export default withNextIntl(nextConfig);
