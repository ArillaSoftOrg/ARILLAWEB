import {
  getServiceMeta,
  industryHref,
  serviceHref,
  type IndustryMeta,
  type ServiceSlug,
} from '@/lib/en-site-data';

/**
 * hreflang map for a page that exists in both locales. Paths are given without the
 * locale prefix ('' = homepage). x-default always points at the TR version.
 *
 * next-intl's automatic `Link` hreflang header is disabled (alternateLinks: false in
 * src/i18n/routing.ts) because it only swaps the locale prefix and so advertised
 * non-existent URLs like /en/hizmetler/... — every bilingual page declares its real
 * counterpart here instead. TR-only pages declare no hreflang.
 */
export function hreflang(trPath: string, enPath: string) {
  return {
    tr: `/tr${trPath}`,
    en: `/en${enPath}`,
    'x-default': `/tr${trPath}`,
  };
}

export function serviceLanguages(slug: ServiceSlug) {
  const service = getServiceMeta(slug);
  return hreflang(serviceHref('tr', service), serviceHref('en', service));
}

export function industryLanguages(industry: IndustryMeta) {
  return hreflang(industryHref('tr', industry), industryHref('en', industry));
}
