/**
 * Publish gate for the legal pages.
 *
 * While false: the pages render a visible "taslak" banner, are `noindex`, and are
 * left out of the sitemap, so unfinished text is never presented as final.
 * Flip to true ONLY after every `[DOLDURULACAK: …]` / `[DOĞRULANACAK: …]` marker
 * is resolved and the text has been reviewed by the business owner / legal counsel.
 */
export const LEGAL_PAGES_READY = false;

/**
 * Whether the legal pages (and every link to them) are reachable.
 * - Production: only once LEGAL_PAGES_READY is true, so visitors never see a
 *   draft and no link points to a 404.
 * - Development (`next dev`): always, so the drafts can be reviewed.
 * Footer, banner, preferences modal, form notices and the maintenance exemption
 * all read this single flag.
 */
export const LEGAL_PAGES_VISIBLE = LEGAL_PAGES_READY || process.env.NODE_ENV !== 'production';

/** Shown on each page; replace with the real revision date when published. */
export const LEGAL_LAST_UPDATED = '[DOLDURULACAK: yayın tarihi]';

export const LEGAL_PATHS = {
  privacy: '/kurumsal/gizlilik-politikasi',
  kvkk: '/kurumsal/kvkk-aydinlatma-metni',
  cookies: '/kurumsal/cerez-politikasi',
} as const;

export type LegalDocId = keyof typeof LEGAL_PATHS;

/** Matches the visible placeholder markers used in legal copy. */
export const PLACEHOLDER_PATTERN = /(\[(?:DOLDURULACAK|DOĞRULANACAK)[^\]]*\])/g;

/** True when a locale-stripped public path (e.g. `/kurumsal/cerez-politikasi`) is a legal page. */
export function isLegalPath(publicPath: string): boolean {
  return (Object.values(LEGAL_PATHS) as string[]).includes(publicPath);
}
