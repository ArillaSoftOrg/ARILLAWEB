import { notFound, redirect } from 'next/navigation';
import { LEGAL_PAGES_VISIBLE, LEGAL_PATHS, type LegalDocId } from './config';

/**
 * Call at the top of every legal page.
 * - Not reachable yet (production draft): 404, same as a page that does not exist.
 * - Non-Turkish locale: the copy exists only in Turkish, so send visitors to the
 *   Turkish page instead of serving Turkish text under /en.
 */
export function guardLegalPage(locale: string, docId: LegalDocId): void {
  if (!LEGAL_PAGES_VISIBLE) notFound();
  if (locale !== 'tr') redirect(`/tr${LEGAL_PATHS[docId]}`);
}
