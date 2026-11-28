/**
 * Lead (conversion) events for GTM.
 *
 * Contract (see docs/analytics-gtm.md):
 *  - The `generate_lead` event is pushed to `dataLayer` ONLY after the server confirmed the
 *    submission (see `isSubmissionSuccess`), never on click/submit attempts or failures.
 *  - It is pushed only while GTM is on the page. GTM is only added after the visitor consented
 *    to analytics and/or marketing, so a visitor who rejected cookies produces no event at all.
 *    Consent Mode inside the container then decides which tag may use it (GA4 needs
 *    analytics_storage, Meta Pixel / Google Ads need the ad_* signals).
 *  - Each submission carries a unique `event_id`. A repeated push with the same id is dropped,
 *    and the same id lets GTM/Meta deduplicate the browser event against a future server event.
 *  - The payload never contains personal data (no name, e-mail, phone or message text).
 *
 * No React or alias imports, so it can be unit-tested directly.
 */

export type LeadFormId = 'contact' | 'quote' | 'teklif_al' | 'appointment' | 'design_inquiry';

export type LeadWindow = {
  dataLayer?: unknown[];
  __arillaGtmLoaded?: boolean;
  /** event_ids already pushed on this page load; survives component remounts. */
  __arillaLeadIds?: string[];
};

export type LeadEventInput = {
  form_id: LeadFormId;
  event_id: string;
  /** Optional non-personal context, e.g. the product the form was about. */
  solution?: string;
};

export const LEAD_EVENT = 'generate_lead';

const MAX_REMEMBERED_IDS = 50;

/** Unique id per submission attempt. */
export function createEventId(): string {
  const c = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto;
  if (c?.randomUUID) return c.randomUUID();
  return `lead-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * The application's success contract for the form endpoints: HTTP 200 AND a JSON body with
 * `ok: true`. A 200 with an error body, a redirect to an error page, a 4xx/5xx, or a non-JSON
 * body (proxy/HTML page) is NOT a success.
 */
export function isSubmissionSuccess(status: number, body: unknown): boolean {
  if (status !== 200) return false;
  if (typeof body !== 'object' || body === null) return false;
  return (body as { ok?: unknown }).ok === true;
}

/**
 * Pushes `generate_lead` once per event_id. Returns true when an event was pushed.
 * No-op (false) when GTM is not on the page, the id is empty, or the id was already pushed.
 */
export function pushLead(win: LeadWindow, input: LeadEventInput): boolean {
  if (!win.__arillaGtmLoaded) return false;
  if (!input.event_id) return false;

  const seen = (win.__arillaLeadIds = win.__arillaLeadIds || []);
  if (seen.includes(input.event_id)) return false;
  seen.push(input.event_id);
  if (seen.length > MAX_REMEMBERED_IDS) seen.shift();

  win.dataLayer = win.dataLayer || [];
  win.dataLayer.push({
    event: LEAD_EVENT,
    form_id: input.form_id,
    event_id: input.event_id,
    ...(input.solution ? { solution: input.solution } : {}),
  });
  return true;
}

/** Browser convenience wrapper used by the forms. Safe on the server (no-op). */
export function trackLead(input: LeadEventInput): boolean {
  if (typeof window === 'undefined') return false;
  return pushLead(window as unknown as LeadWindow, input);
}

// --- contact clicks (WhatsApp / phone / e-mail) -----------------------------------------------

export type ContactMethod = 'whatsapp' | 'phone' | 'email';
export type ContactPlacement = 'footer' | 'page';

export const CONTACT_CLICK_EVENT = 'contact_click';

/**
 * Classifies a link target. Only the three channels the site advertises count; every other
 * link (including `https://wa.me.evil.test/`) is ignored.
 */
export function contactMethodFromHref(href: string | null | undefined): ContactMethod | null {
  if (!href) return null;
  if (/^tel:/i.test(href)) return 'phone';
  if (/^mailto:/i.test(href)) return 'email';
  if (/^https:\/\/(wa\.me|api\.whatsapp\.com)(\/|\?|$)/i.test(href)) return 'whatsapp';
  return null;
}

/**
 * Pushes `contact_click` (no personal data: the phone number / address / message is never sent).
 * Every click is its own event with a fresh `event_id`. No-op while GTM is not on the page.
 */
export function pushContactClick(
  win: LeadWindow,
  input: { contact_method: ContactMethod; placement: ContactPlacement },
): boolean {
  if (!win.__arillaGtmLoaded) return false;
  win.dataLayer = win.dataLayer || [];
  win.dataLayer.push({
    event: CONTACT_CLICK_EVENT,
    contact_method: input.contact_method,
    placement: input.placement,
    event_id: createEventId(),
  });
  return true;
}
