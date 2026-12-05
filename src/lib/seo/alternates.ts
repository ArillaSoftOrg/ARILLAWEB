import {
  getServiceMeta,
  industryHref,
  serviceHref,
  type IndustryMeta,
  type ServiceSlug,
} from '@/lib/en-site-data';
import { ENGLISH_ENABLED } from '@/i18n/english';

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
  return languageAlternates({
    tr: `/tr${trPath}`,
    en: `/en${enPath}`,
    'x-default': `/tr${trPath}`,
  });
}

/** Drops the whole hreflang set while English is off: a TR-only page declares none. */
export function languageAlternates<T extends Record<string, string>>(languages: T): T | undefined {
  return ENGLISH_ENABLED ? languages : undefined;
}

export function serviceLanguages(slug: ServiceSlug) {
  const service = getServiceMeta(slug);
  return hreflang(serviceHref('tr', service), serviceHref('en', service));
}

export function industryLanguages(industry: IndustryMeta) {
  return hreflang(industryHref('tr', industry), industryHref('en', industry));
}

/** Route trees that only exist in Turkish; their /en URLs 301 to /tr (next.config.ts). */
const TR_ONLY_PREFIXES = ['/kurumsal', '/yazilim-firmasi'];

export function isTrOnlyPath(pathname: string): boolean {
  return TR_ONLY_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

/** `locale` prop for an i18n <Link>: pins TR-only targets to /tr so /en pages don't link through a redirect. */
export function linkLocaleFor(href: string): 'tr' | undefined {
  return isTrOnlyPath(href) ? 'tr' : undefined;
}

/**
 * Path to link to when switching locale. The solutions section lives under different
 * slugs per locale (TR /cozumler, EN /solutions); keeping the current path would send the
 * switcher through a 308 redirect, so map the section prefix directly.
 */
export function switchLocalePath(pathname: string, to: 'tr' | 'en'): string {
  const [from, target] = to === 'en' ? ['/cozumler', '/solutions'] : ['/solutions', '/cozumler'];
  if (pathname === from || pathname.startsWith(`${from}/`)) {
    return `${target}${pathname.slice(from.length)}`;
  }
  return pathname;
}
