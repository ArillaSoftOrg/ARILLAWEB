import type { Metadata } from 'next';
import { SITE_URL } from '@/lib/constants';

/**
 * Builds the `alternates` metadata object for a page that exists in both TR and EN.
 * trPath: locale-relative Turkish path, e.g. '/hizmetler'
 * enPath: locale-relative English path, e.g. '/services'. Null if no EN equivalent.
 * locale: current locale ('tr' | 'en')
 */
export function buildAlternates({
  trPath,
  enPath,
  locale,
}: {
  trPath: string;
  enPath: string | null;
  locale: string;
}): NonNullable<Metadata['alternates']> {
  const canonical = `/${locale}${locale === 'tr' ? trPath : (enPath ?? trPath)}`;

  const languages: Record<string, string> = {
    tr: `${SITE_URL}/tr${trPath}`,
    'x-default': `${SITE_URL}/tr${trPath}`,
  };

  if (enPath !== null) {
    languages.en = `${SITE_URL}/en${enPath}`;
  }

  return { canonical, languages };
}
