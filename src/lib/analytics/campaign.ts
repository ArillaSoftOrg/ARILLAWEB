/**
 * Campaign banner analytics (GTM dataLayer). Same contract as lead.ts:
 *  - pushed ONLY while GTM is on the page (= the visitor granted analytics and/or marketing);
 *  - no personal data, only campaign metadata and the page path;
 *  - every function is a no-op that returns false on failure and never throws, so a broken or
 *    blocked analytics setup can never break the banner.
 *
 * Attribution: a banner/CTA click stores the campaign in sessionStorage (and on window). The
 * existing `generate_lead` and `contact_click` events then carry the same campaign keys
 * (see lead.ts), so conversions are attributed without inventing new conversion events.
 *
 * GA4 parameter naming: the dataLayer keys are `campaign_id`, `campaign_name`, `campaign_version`.
 * In the GTM GA4 event tags they are sent as `banner_campaign_id` / `banner_campaign_name` /
 * `banner_campaign_version`, because gtag treats `campaign_id` / `campaign_name` as manual
 * traffic-source fields and would overwrite the session's real source/medium. See
 * docs/analytics-gtm.md.
 *
 * No React or alias imports, so it can be unit-tested directly.
 */

export const CAMPAIGN_EVENTS = {
  impression: 'campaign_banner_impression',
  click: 'campaign_banner_click',
  ctaClick: 'campaign_banner_cta_click',
  dismiss: 'campaign_banner_dismiss',
} as const;

export type CampaignEventName = (typeof CAMPAIGN_EVENTS)[keyof typeof CAMPAIGN_EVENTS];

export type CampaignRef = {
  campaign_id: string;
  campaign_name: string;
  campaign_version: number;
};

export type CampaignEventPayload = CampaignRef & {
  cta_type?: string;
  page_path: string;
  placement: string;
};

export type CampaignAttribution = CampaignRef & { ts: number };

export type CampaignWindow = {
  dataLayer?: unknown[];
  __arillaGtmLoaded?: boolean;
  /** impression keys already sent on this page load */
  __arillaCampaignImpressions?: string[];
  __arillaCampaignAttr?: CampaignAttribution | null;
  sessionStorage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
};

export const ATTRIBUTION_KEY = 'arilla-campaign-attribution';
/** How long a banner click is credited for a later conversion (same tab). */
export const ATTRIBUTION_TTL_MS = 2 * 60 * 60 * 1000;

const CAMPAIGN_KEYS = ['campaign_id', 'campaign_name', 'campaign_version', 'cta_type', 'placement'] as const;

/**
 * GTM's data model keeps every key ever pushed. Without this reset, a later `generate_lead`
 * would read the campaign_id left behind by an impression and be credited to a campaign the
 * visitor never clicked.
 */
export function resetCampaignKeys(layer: unknown[]): void {
  const reset: Record<string, undefined> = {};
  for (const k of CAMPAIGN_KEYS) reset[k] = undefined;
  layer.push(reset);
}

function push(win: CampaignWindow, event: CampaignEventName, payload: CampaignEventPayload): boolean {
  try {
    if (!win.__arillaGtmLoaded) return false;
    const layer = (win.dataLayer = win.dataLayer || []);
    layer.push({
      event,
      campaign_id: payload.campaign_id,
      campaign_name: payload.campaign_name,
      campaign_version: payload.campaign_version,
      ...(payload.cta_type ? { cta_type: payload.cta_type } : {}),
      page_path: payload.page_path,
      placement: payload.placement,
    });
    resetCampaignKeys(layer);
    return true;
  } catch {
    return false;
  }
}

/**
 * One impression per campaign version per page view (`pageViewKey`). Re-renders, hydration,
 * countdown ticks and the duplicated marquee copies all reuse the same key, so they cannot
 * produce a second impression. The key is only marked as sent when the push really happened,
 * so a visitor who grants consent later on the same page is still counted once.
 */
export function pushCampaignImpression(win: CampaignWindow, payload: CampaignEventPayload, pageViewKey: string): boolean {
  const key = `${payload.campaign_id}:${payload.campaign_version}:${pageViewKey}`;
  const seen = (win.__arillaCampaignImpressions = win.__arillaCampaignImpressions || []);
  if (seen.includes(key)) return false;
  if (!push(win, CAMPAIGN_EVENTS.impression, payload)) return false;
  seen.push(key);
  if (seen.length > 100) seen.shift();
  return true;
}

/** Banner text click or CTA click: exactly one event per interaction, plus attribution. */
export function pushCampaignClick(win: CampaignWindow, kind: 'banner' | 'cta', payload: CampaignEventPayload, now = Date.now()): boolean {
  const pushed = push(win, kind === 'cta' ? CAMPAIGN_EVENTS.ctaClick : CAMPAIGN_EVENTS.click, payload);
  if (pushed) saveAttribution(win, payload, now);
  return pushed;
}

export function pushCampaignDismiss(win: CampaignWindow, payload: CampaignEventPayload): boolean {
  return push(win, CAMPAIGN_EVENTS.dismiss, payload);
}

function saveAttribution(win: CampaignWindow, ref: CampaignRef, now: number): void {
  const attr: CampaignAttribution = {
    campaign_id: ref.campaign_id,
    campaign_name: ref.campaign_name,
    campaign_version: ref.campaign_version,
    ts: now,
  };
  win.__arillaCampaignAttr = attr;
  try {
    win.sessionStorage?.setItem(ATTRIBUTION_KEY, JSON.stringify(attr));
  } catch {
    /* storage blocked: window copy still covers client-side navigations */
  }
}

/** Campaign credited for a conversion right now, or null. Survives client navigations and reloads (same tab). */
export function readAttribution(win: CampaignWindow, now = Date.now()): CampaignRef | null {
  try {
    let attr = win.__arillaCampaignAttr ?? null;
    if (!attr) {
      const raw = win.sessionStorage?.getItem(ATTRIBUTION_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<CampaignAttribution>;
        if (typeof parsed.campaign_id === 'string' && typeof parsed.ts === 'number') {
          attr = {
            campaign_id: parsed.campaign_id,
            campaign_name: String(parsed.campaign_name ?? ''),
            campaign_version: Number(parsed.campaign_version ?? 1),
            ts: parsed.ts,
          };
        }
      }
    }
    if (!attr || now - attr.ts > ATTRIBUTION_TTL_MS || now < attr.ts) return null;
    return { campaign_id: attr.campaign_id, campaign_name: attr.campaign_name, campaign_version: attr.campaign_version };
  } catch {
    return null;
  }
}

/** Browser wrappers. Safe on the server (no-op) and never throw. */
const browserWin = (): CampaignWindow | null => (typeof window === 'undefined' ? null : (window as unknown as CampaignWindow));

export function trackCampaignImpression(payload: CampaignEventPayload, pageViewKey: string): boolean {
  const w = browserWin();
  return w ? pushCampaignImpression(w, payload, pageViewKey) : false;
}
export function trackCampaignClick(kind: 'banner' | 'cta', payload: CampaignEventPayload): boolean {
  const w = browserWin();
  return w ? pushCampaignClick(w, kind, payload) : false;
}
export function trackCampaignDismiss(payload: CampaignEventPayload): boolean {
  const w = browserWin();
  return w ? pushCampaignDismiss(w, payload) : false;
}
