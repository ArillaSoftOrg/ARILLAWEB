/**
 * Lead (conversion) events for GTM.
 *
 * Contract (see docs/analytics-gtm.md):
 *  - The `generate_lead` event is pushed to `dataLayer` ONLY after the server confirmed it STORED
 *    the submission (see `isRecordedSubmission`), never on click/submit attempts, failures or
 *    submissions silently dropped as spam.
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
import { CONSENT_STORAGE_KEY } from '../cookie-config';
import { parseStoredConsent } from '../cookie-consent-storage';

import { readAttribution, resetCampaignKeys, type CampaignWindow } from './campaign';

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
 * Stricter than `isSubmissionSuccess`: the server also says it really STORED the submission
 * (`saved: true`). Bots caught by the honeypot / timing / link-spam checks get a normal-looking
 * `{ ok: true }` (so they learn nothing) but WITHOUT `saved`, so the visitor-facing success state
 * still shows while no conversion is reported to GA4 / Google Ads for them.
 */
export function isRecordedSubmission(status: number, body: unknown): boolean {
  return isSubmissionSuccess(status, body) && (body as { saved?: unknown }).saved === true;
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
  // Conversion credited to a campaign banner the visitor clicked in this tab (see campaign.ts).
  const campaign = readAttribution(win as CampaignWindow);
  win.dataLayer.push({
    event: LEAD_EVENT,
    form_id: input.form_id,
    event_id: input.event_id,
    ...(input.solution ? { solution: input.solution } : {}),
    ...(campaign ?? {}),
  });
  if (campaign) resetCampaignKeys(win.dataLayer);
  return true;
}

/** Browser convenience wrapper used by the forms. Safe on the server (no-op). */
export function trackLead(input: LeadEventInput): boolean {
  if (typeof window === 'undefined') return false;
  return pushLead(window as unknown as LeadWindow, input);
}

// --- Meta Conversions API context (sent with the form POST) -----------------------------------

/** Body field name; must equal META_CAPI_FIELD in ./meta-capi.ts (checked by a unit test). */
export const META_CAPI_BODY_FIELD = 'meta_capi';

export type MetaCapiInput = {
  /** GTM is on the page: production host, not a team browser, analytics or marketing consent. */
  gtmLoaded: boolean;
  /** Raw consent record from localStorage. */
  consentRaw: string | null;
  /** document.cookie */
  cookie: string;
  /** location.href */
  href: string;
  eventId: string;
  nowMs?: number;
};

function readCookie(cookie: string, name: string): string | undefined {
  for (const part of cookie.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) {
      try {
        return decodeURIComponent(v.join('='));
      } catch {
        return undefined;
      }
    }
  }
  return undefined;
}

/**
 * Returns `{ meta_capi: {...} }` to spread into a form POST body, or `{}`.
 * Only with GTM on the page AND an explicit, current marketing consent: otherwise the server never
 * sends this visitor's lead to Meta. Carries no personal data itself: the event id, the page URL
 * without query string, and Meta's own `_fbp` / `_fbc` browser ids.
 */
export function buildMetaCapiFields(input: MetaCapiInput): Record<string, unknown> {
  if (!input.gtmLoaded || !input.eventId) return {};
  const consent = parseStoredConsent(input.consentRaw);
  if (!consent.hasDecided || !consent.categories.marketing) return {};

  let url: URL;
  try {
    url = new URL(input.href);
  } catch {
    return {};
  }
  const ctx: Record<string, string> = {
    event_id: input.eventId,
    source_url: `${url.origin}${url.pathname}`,
  };
  const fbp = readCookie(input.cookie, '_fbp');
  if (fbp) ctx.fbp = fbp;
  const fbc = readCookie(input.cookie, '_fbc');
  const fbclid = url.searchParams.get('fbclid');
  if (fbc) ctx.fbc = fbc;
  else if (fbclid) ctx.fbc = `fb.1.${input.nowMs ?? Date.now()}.${fbclid}`;
  return { [META_CAPI_BODY_FIELD]: ctx };
}

/** Browser wrapper used by the forms. Safe on the server and in private mode (returns {}). */
export function metaCapiFields(eventId: string): Record<string, unknown> {
  if (typeof window === 'undefined') return {};
  try {
    return buildMetaCapiFields({
      gtmLoaded: (window as unknown as LeadWindow).__arillaGtmLoaded === true,
      consentRaw: window.localStorage.getItem(CONSENT_STORAGE_KEY),
      cookie: document.cookie,
      href: window.location.href,
      eventId,
    });
  } catch {
    return {};
  }
}

// --- form funnel (start / step / abandon) -----------------------------------------------------

export type FunnelFormId = 'teklif_al';
export type FunnelEventName = 'lead_form_start' | 'lead_form_step' | 'lead_form_abandon';

export type FunnelEventInput = {
  form_id: FunnelFormId;
  /** 1-based step the visitor is on (start/abandon) or has just reached (step). */
  step: number;
  step_name: string;
  /** Non-personal choice, e.g. the solution key. Never free text. */
  solution?: string;
  /** abandon only: true when the visitor typed into any contact field (value never sent). */
  reached_contact?: boolean;
};

/**
 * Pushes a funnel event. Names are prefixed `lead_form_` on purpose: GA4 "enhanced measurement"
 * already auto-collects `form_start` / `form_submit`, and a second event with the same name would
 * double count. Like every event here it carries no personal data and is a no-op while GTM is not
 * on the page (i.e. without cookie consent).
 */
export function pushFunnelEvent(win: LeadWindow, name: FunnelEventName, input: FunnelEventInput): boolean {
  if (!win.__arillaGtmLoaded) return false;
  win.dataLayer = win.dataLayer || [];
  win.dataLayer.push({
    event: name,
    form_id: input.form_id,
    step: input.step,
    step_name: input.step_name,
    ...(input.solution ? { solution: input.solution } : {}),
    ...(typeof input.reached_contact === 'boolean' ? { reached_contact: input.reached_contact } : {}),
  });
  return true;
}

/** Browser convenience wrapper. Safe on the server (no-op). */
export function trackFunnel(name: FunnelEventName, input: FunnelEventInput): boolean {
  if (typeof window === 'undefined') return false;
  return pushFunnelEvent(window as unknown as LeadWindow, name, input);
}

// --- contact clicks (WhatsApp / phone / e-mail) -----------------------------------------------

export type ContactMethod = 'whatsapp' | 'phone' | 'email';
export type ContactPlacement = 'footer' | 'page' | 'campaign_banner';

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
  // A WhatsApp/phone click is contact INTENT, not a held conversation; it only carries the campaign
  // for attribution. The banner's own CTA event is campaign_banner_cta_click (a different metric).
  const campaign = readAttribution(win as CampaignWindow);
  win.dataLayer.push({
    event: CONTACT_CLICK_EVENT,
    contact_method: input.contact_method,
    placement: input.placement,
    event_id: createEventId(),
    ...(campaign ?? {}),
  });
  if (campaign) resetCampaignKeys(win.dataLayer);
  return true;
}
