// Early posts were stored with numeric slugs (/tr/kurumsal/blog/4). Their public
// URLs are now descriptive slugs; the old numeric URLs 301 to these (see
// next.config.ts). The DB rows keep their numeric slugs, so lookups accept both.
// Posts created from the admin panel already get text slugs and need no entry.
// Import-free: next.config.ts imports this file.
export const LEGACY_BLOG_SLUGS: Record<string, string> = {
  '3': 'abd-claude-fable-5-mythos-5-erisim-kilidi',
  '4': 'elon-musk-cursor-60-milyar-dolarlik-hamle',
  '5': 'apple-ios-27-yapay-zeka-yarisi',
  '6': 'claude-slack-ekip-arkadasi',
  '7': 'figma-yapay-zeka-tasarim-ve-kod',
  '8': 'google-deepmind-a24-yapay-zeka-film-uretimi',
  '9': 'openai-codex-fiziksel-kodlama-cihazi',
  '10': 'mistral-ai-robotik-ilk-adim',
  '11': 'openai-chatgpt-work-is-yerleri',
  '12': 'openai-gpt-5-6-model-ailesi',
};

const DB_SLUG_BY_PUBLIC: Record<string, string> = Object.fromEntries(
  Object.entries(LEGACY_BLOG_SLUGS).map(([db, pub]) => [pub, db]),
);

/** Slug used in URLs for a DB slug. */
export function publicBlogSlug(dbSlug: string): string {
  return LEGACY_BLOG_SLUGS[dbSlug] ?? dbSlug;
}

/** DB slugs a public URL slug may be stored under (still works if the DB is later renamed). */
export function dbSlugCandidates(publicSlug: string): string[] {
  const legacy = DB_SLUG_BY_PUBLIC[publicSlug];
  return legacy ? [publicSlug, legacy] : [publicSlug];
}
