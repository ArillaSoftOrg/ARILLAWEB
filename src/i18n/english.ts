/**
 * Public on/off switch for the English site. `false` (business decision,
 * 2026-12-05: Turkish market only for now) keeps every English page, component
 * and translation in the repository but takes them off the public site:
 *   - /en URLs redirect permanently to their Turkish counterpart (next.config.ts)
 *   - the language switcher is hidden (Navbar)
 *   - sitemap and hreflang no longer list English URLs
 * Set to `true` to bring English back.
 */
export const ENGLISH_ENABLED: boolean = false;
