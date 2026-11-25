/**
 * Single source of truth for ArillaSoft's company identity data — the
 * fields that must stay identical across the footer, contact page,
 * structured data (Organization JSON-LD), maintenance notice, WhatsApp
 * CTAs, and local SEO content (city pages).
 *
 * PHASE 4 UPDATE: location, phone, and email are now verified by the
 * business owner (see the Phase 4 report in conversation history) and
 * populated below. Every call site that used to carry a conflicting
 * literal (contact page's "info@..."/"İstanbul, Türkiye/placeholder
 * phone", footer's "iletisim@...", the maintenance notice's "hello@...")
 * has been migrated to import from here — see each file's own diff.
 *
 * The one thing still deliberately NOT touched by this file: /cozumler
 * package pricing. That remains `isPlaceholder: true` and out of scope —
 * never reference it from here or from local SEO content.
 */

/** Consistent across all 3 call sites found in the repo (Footer, DesignInquiryForm, SupportChatWidget) — verified correct in Phase 4. */
export const WHATSAPP_NUMBER = '905422535192';

export function whatsappUrl(message: string): string {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

/**
 * Google Business Profile share link, supplied by the business owner.
 * Listed in SOCIAL_LINKS so it lands in the footer and the Organization
 * JSON-LD `sameAs`, which ties the profile to the site as one entity.
 */
const GOOGLE_BUSINESS_PROFILE_URL = 'https://share.google/nbXDy8FPKiSFYwU18';

/** Consistent across Footer and OrganizationJsonLd. */
export const SOCIAL_LINKS = {
  googleBusiness: GOOGLE_BUSINESS_PROFILE_URL,
  linkedin: 'https://linkedin.com/company/arillasoft',
  github: 'https://github.com/arillasoft',
  instagram: 'https://instagram.com/arillasoft',
} as const;

/**
 * Verified by the business owner in Phase 4. `location` intentionally
 * stays district/city/country text only — the supplied Google location
 * link (see `googleMapsUrl` below) did not resolve to a verifiable street
 * address in this environment (Google's share.google redirect requires a
 * live browser session/JS this tooling doesn't have), so no street
 * address, postal code, or lat/long is invented here. If a precise
 * address is later confirmed, add it here — nowhere else.
 */
export const COMPANY_CONTACT = {
  email: 'arillasoft@gmail.com',
  /** E.164-ish international form, for tel: links and structured data. */
  phone: '+90 542 253 51 92',
  /** Turkish local display form, for on-page text. */
  phoneDisplay: '0542 253 51 92',
  location: 'Konyaaltı, Antalya, Türkiye',
  locationShort: 'Antalya, Konyaaltı',
  /** Supplied by the business owner; kept as the "view on the map" link. Not parsed for an address — see the note above. */
  googleMapsUrl: 'https://share.google/YmxPBVWI2D0QtPh0o',
} as const;

/**
 * Legal identity used by the Privacy Policy, KVKK Aydınlatma Metni and Cookie
 * Policy pages (src/lib/legal). Confirmed by the business owner: a sole
 * proprietorship (şahıs işletmesi) that currently has no tax / trade-registry
 * number or KEP address to publish, so those fields are intentionally absent.
 * `legalName` is the brand name; add the owner's full name here if counsel
 * advises the controller's identity should name the natural person.
 * See src/lib/legal/config.ts for the publish gate.
 */
export const COMPANY_LEGAL = {
  legalName: 'Arillasoft',
  companyType: 'Şahıs işletmesi',
  address: 'Konyaaltı / Antalya, Türkiye',
  /** Contact for data-subject requests (KVKK m.11). */
  requestEmail: 'arillasoft@gmail.com',
} as const;
