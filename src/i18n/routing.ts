import { defineRouting } from 'next-intl/routing';

export const routing = defineRouting({
  locales: ['tr', 'en'],
  defaultLocale: 'tr',
  localePrefix: 'always',
  // Disabled: the auto Link hreflang header only swaps the locale prefix, advertising
  // non-existent URLs (e.g. /en/hizmetler/...). Pages declare hreflang in metadata
  // via src/lib/seo/alternates.ts instead.
  alternateLinks: false,
  // No cookie / Accept-Language detection: `/` must always resolve to /tr so Google
  // sees one stable, permanent target (see the `/` redirect in next.config.ts).
  localeDetection: false,
});

export type Locale = (typeof routing.locales)[number];
