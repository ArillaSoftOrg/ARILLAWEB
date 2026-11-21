import type { Metadata } from 'next';
import { SITE_URL } from '@/lib/constants';
import { LEGAL_PAGES_READY, LEGAL_PATHS, type LegalDocId } from './config';
import { LEGAL_DOCUMENTS } from './content';

/**
 * Metadata for a legal page. Indexable only when the publish gate is open AND the
 * locale is Turkish (the copy is Turkish-only, like the other kurumsal pages).
 */
export function legalMetadata(docId: LegalDocId, locale: string): Metadata {
  const doc = LEGAL_DOCUMENTS[docId];
  const indexable = LEGAL_PAGES_READY && locale === 'tr';
  const path = LEGAL_PATHS[docId];

  return {
    title: doc.title,
    description: doc.description,
    robots: indexable ? undefined : { index: false, follow: true },
    alternates: { canonical: `/tr${path}` },
    openGraph: {
      title: doc.title,
      description: doc.description,
      url: `${SITE_URL}/${locale}${path}`,
      type: 'website',
    },
  };
}
