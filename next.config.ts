import type { NextConfig } from "next";
import path from "node:path";
import createNextIntlPlugin from 'next-intl/plugin';
import { SERVICES, INDUSTRIES } from './src/lib/en-site-data';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

type Redirect = { source: string; destination: string; permanent: true };
const r = (source: string, destination: string): Redirect => ({ source, destination, permanent: true });

// Wrong-locale URLs that Google already crawled (and now 404s). Each locale tree has
// its own slugs (EN: /services, /sectoral-software, /solutions, /web-design-examples;
// TR: /hizmetler, /sektorel-yazilimlar, /cozumler, /site-ornekleri). Map every
// cross-locale hit to its real counterpart; unknown slugs fall back to the hub.
const crossLocaleRedirects: Redirect[] = [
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
  // Removed pages that Google still requests.
  ...[
    'typescript-ile-guclu-tip-guvenligi-2024',
    'nextjs-15-ile-modern-web-uygulamasi-gelistirme',
    'postgresql-performans-optimizasyonu-ileri-seviye',
    'yazilim-gelistirmede-temiz-kod-prensipleri',
    'react-native-vs-flutter-2024-karsilastirmasi',
    'kobiler-icin-dijital-donusum-yol-haritasi',
  ].map((slug) => r(`/tr/kurumsal/blog/${slug}`, '/tr/kurumsal/blog')),
  r('/tr/hizmetler/backend-ve-api-gelistirme', '/tr/hizmetler/ozel-yazilim-yonetim-panelleri'),
  r('/menu/:path*', '/tr/sektorel-yazilimlar/qr-menu'),
];

const nextConfig: NextConfig = {
  turbopack: {
    root: path.resolve(__dirname),
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        pathname: "/**",
      },
    ],
  },
  async redirects() {
    return [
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
  },
};

export default withNextIntl(nextConfig);
