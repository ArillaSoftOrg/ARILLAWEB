/**
 * Central Google Tag Manager integration.
 *
 * Design ("basic" Consent Mode v2):
 *  - GTM and every consent command are added to the page ONLY after the visitor
 *    grants analytics and/or marketing consent. Visitors who reject never load
 *    gtm.js and never send a cookieless ping to Google.
 *  - Before gtm.js is requested we push `consent default` (all denied) followed
 *    immediately by `consent update` with the visitor's real choice, so the
 *    container starts with the correct state.
 *  - Later changes (preferences modal) push another `consent update`. Revoking
 *    analytics also removes the GA cookies.
 *  - Meta Pixel is NOT loaded here either: it is managed inside the GTM container.
 *  - Consent ownership: THIS code is the only source of `consent default` / `consent update`.
 *    The container must not set its own default consent state (no CMP / "Consent Mode" default
 *    template tag), otherwise two sources would fight over the same signals.
 *  - GA4 (G-WMPCDGT4TL) is NOT loaded with gtag.js here. It is a Google tag
 *    inside the GTM container; see docs/analytics-gtm.md for the exact setup.
 *  - Non-consenting visitors never get dataLayer consent state, so the separate
 *    AdSense integration (governed by Google's CMP) is left untouched.
 *
 * This file has no React or alias imports so it can be unit-tested directly.
 */

export const GTM_ID = 'GTM-K665RQ9T';
/**
 * GA4 measurement ID. Not loaded here (the GA4 tag lives in the GTM container);
 * it is only used for Google's documented `ga-disable-<ID>` opt-out flag.
 */
export const GA4_ID = 'G-WMPCDGT4TL';

/**
 * Every measurement ID that gets the `ga-disable-<ID>` flag. Only the current ID: the container
 * (GTM-K665RQ9T) is new and contains no tag for any earlier property. If a future migration needs
 * a transition window, add the previous ID here until the container no longer uses it.
 */
export const GA4_FLAG_IDS: readonly string[] = [GA4_ID];

/** Hosts where analytics may run. Previews (*.vercel.app) and localhost are excluded. */
export const ANALYTICS_HOSTS: readonly string[] = ['arillasoft.com', 'www.arillasoft.com'];

export type ConsentValue = 'granted' | 'denied';

export type ConsentModeState = {
  ad_storage: ConsentValue;
  ad_user_data: ConsentValue;
  ad_personalization: ConsentValue;
  analytics_storage: ConsentValue;
  functionality_storage: ConsentValue;
  personalization_storage: ConsentValue;
  security_storage: ConsentValue;
};

export type ConsentChoices = {
  functional: boolean;
  analytics: boolean;
  marketing: boolean;
};

export const DENIED_CONSENT: ConsentModeState = {
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
  analytics_storage: 'denied',
  functionality_storage: 'denied',
  personalization_storage: 'denied',
  security_storage: 'granted', // strictly necessary (admin auth, consent record)
};

const toValue = (allowed: boolean): ConsentValue => (allowed ? 'granted' : 'denied');

/** Maps the site's cookie categories to Google Consent Mode v2 signals. */
export function toConsentModeState(choices: ConsentChoices): ConsentModeState {
  return {
    ad_storage: toValue(choices.marketing),
    ad_user_data: toValue(choices.marketing),
    ad_personalization: toValue(choices.marketing),
    analytics_storage: toValue(choices.analytics),
    functionality_storage: toValue(choices.functional),
    personalization_storage: toValue(choices.marketing),
    security_storage: 'granted',
  };
}

/** True when this environment/host is allowed to run analytics at all. */
export function isAnalyticsEnvironment(
  nodeEnv: string | undefined,
  hostname: string | undefined,
): boolean {
  if (nodeEnv !== 'production') return false;
  if (!hostname) return false;
  return ANALYTICS_HOSTS.includes(hostname.toLowerCase());
}

/** GTM should be present on the page only when the visitor allowed analytics or marketing. */
/** localStorage key of the "this browser belongs to our team" marker. */
export const INTERNAL_TRAFFIC_KEY = 'arilla-internal-traffic';

type MiniStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/**
 * Team browsers are kept out of every report (GA4, Google Ads, Meta) by never loading GTM there.
 * Opening any page once with `?internal=1` marks this browser; `?internal=0` removes the mark
 * (needed when the team wants to test tags with Tag Assistant). Nothing is sent anywhere: the
 * marker only lives in this browser's localStorage. Storage errors (private mode) count as
 * "not internal", so a normal visitor is never affected by this code.
 */
export function resolveInternalTraffic(search: string, storage: MiniStorage | null | undefined): boolean {
  try {
    const flag = new URLSearchParams(search).get('internal');
    if (flag === '1') storage?.setItem(INTERNAL_TRAFFIC_KEY, '1');
    else if (flag === '0') storage?.removeItem(INTERNAL_TRAFFIC_KEY);
    return storage?.getItem(INTERNAL_TRAFFIC_KEY) === '1';
  } catch {
    return false;
  }
}

export function shouldLoadGtm(choices: ConsentChoices): boolean {
  return choices.analytics || choices.marketing;
}

type GtmWindow = {
  dataLayer?: unknown[];
  __arillaGtmLoaded?: boolean;
  /** Last consent state pushed to GTM; used to detect real transitions. */
  __arillaGtmChoices?: ConsentChoices;
  /** Last route seen by the tracker; survives component remounts. */
  __arillaRoute?: { path: string; href: string };
  [key: `ga-disable-${string}`]: boolean | undefined;
};

/**
 * GA4 sends cookieless pings when analytics_storage is denied but the tag is
 * present. Since GTM may be on the page for marketing only (or after analytics
 * was withdrawn), the documented opt-out flag keeps GA4 from sending anything
 * unless analytics is granted. The flag is set for every ID in GA4_FLAG_IDS; pass `ga4Id` to set
 * a single one.
 */
export function setGa4Disabled(win: GtmWindow, disabled: boolean, ga4Id?: string): void {
  for (const id of ga4Id ? [ga4Id] : GA4_FLAG_IDS) {
    win[`ga-disable-${id}`] = disabled;
  }
}

/**
 * Whether the page must be reloaded after a consent change. Consent Mode only
 * governs Google tags; a withdrawal could leave in-memory tag state (and any
 * non-Google tag added to the container later) running, so a reload is the only
 * way to guarantee that no active tag sends further events.
 */
export function needsReloadAfterWithdrawal(
  previous: Pick<ConsentChoices, 'analytics' | 'marketing'>,
  next: Pick<ConsentChoices, 'analytics' | 'marketing'>,
): boolean {
  return (previous.analytics && !next.analytics) || (previous.marketing && !next.marketing);
}

type GtmDocument = {
  createElement: (tag: string) => { async: boolean; src: string };
  head: { appendChild: (node: unknown) => unknown };
};

function pushGtag(win: GtmWindow, ...args: unknown[]): void {
  const layer = (win.dataLayer = win.dataLayer || []);
  // GTM only recognises consent commands pushed as an `arguments` object
  // (what the standard gtag() helper does), not as a plain array.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  function gtag(..._declared: unknown[]) {
    // eslint-disable-next-line prefer-rest-params
    layer.push(arguments);
  }
  gtag(...args);
}

/**
 * Injects GTM once. Safe to call repeatedly (React strict mode, re-renders).
 * Returns true if this call performed the injection.
 */
export function loadGtm(
  win: GtmWindow,
  doc: GtmDocument,
  choices: ConsentChoices,
  gtmId: string = GTM_ID,
): boolean {
  if (win.__arillaGtmLoaded) return false;
  win.__arillaGtmLoaded = true;

  win.dataLayer = win.dataLayer || [];
  win.__arillaGtmChoices = { ...choices };
  setGa4Disabled(win, !choices.analytics);
  pushGtag(win, 'consent', 'default', { ...DENIED_CONSENT });
  pushGtag(win, 'consent', 'update', toConsentModeState(choices));
  win.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });

  const script = doc.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtmId)}`;
  doc.head.appendChild(script);
  return true;
}

/**
 * dataLayer event contract for consent transitions after GTM is on the page.
 *
 * - `cookie_consent_update`: analytics_storage went denied -> granted. This is
 *   the ONLY event the Google tag should use as an extra trigger: a tag that was
 *   blocked at Initialization does not re-fire by itself after a consent update,
 *   so its trigger has to fire again. It is pushed exactly once per such
 *   transition, never for other changes, so it cannot duplicate page_view.
 * - `marketing_consent_granted`: marketing went denied -> granted. Reserved for
 *   future ad tags (Google Ads, Meta Pixel) that must initialise late.
 * - Withdrawals push only a `consent update`; the component then reloads the page.
 */
export const CONSENT_EVENTS = {
  analyticsGranted: 'cookie_consent_update',
  marketingGranted: 'marketing_consent_granted',
} as const;

/** Pushes a consent update after GTM is already on the page. No-op if nothing changed. */
export function updateGtmConsent(win: GtmWindow, choices: ConsentChoices): void {
  if (!win.__arillaGtmLoaded) return;
  const previous = win.__arillaGtmChoices;
  if (
    previous &&
    previous.analytics === choices.analytics &&
    previous.marketing === choices.marketing &&
    previous.functional === choices.functional
  ) {
    return;
  }

  win.dataLayer = win.dataLayer || [];
  // Order matters: opt-out flag first, then the consent state, then any event
  // that tags may react to, so a tag triggered by the event sees granted consent.
  setGa4Disabled(win, !choices.analytics);
  pushGtag(win, 'consent', 'update', toConsentModeState(choices));

  const analyticsNowGranted = choices.analytics && !previous?.analytics;
  const marketingNowGranted = choices.marketing && !previous?.marketing;
  win.__arillaGtmChoices = { ...choices };

  const state = {
    consent_analytics: choices.analytics,
    consent_marketing: choices.marketing,
    consent_functional: choices.functional,
  };
  if (analyticsNowGranted) win.dataLayer.push({ event: CONSENT_EVENTS.analyticsGranted, ...state });
  if (marketingNowGranted) win.dataLayer.push({ event: CONSENT_EVENTS.marketingGranted, ...state });
}

/**
 * Remembers the current route on `window` and returns the PREVIOUS route when the
 * path changed (null on the first call or when only the same path re-reported).
 * It lives on `window`, not in React state, so it survives remounts of
 * ConsentedScripts (component-level memory would be lost on remount).
 */
export function recordRoute(
  win: GtmWindow,
  current: { path: string; href: string },
): { path: string; href: string } | null {
  const previous = win.__arillaRoute ?? null;
  win.__arillaRoute = current;
  return previous && previous.path !== current.path ? previous : null;
}

export type VirtualPageView = {
  page_path: string;
  page_location: string;
  page_title: string;
  page_referrer: string;
};

/**
 * Single page_view strategy:
 * - The first page view of a GTM-loaded page (including the page where consent
 *   is granted, or a late analytics grant) is sent by the Google tag itself.
 * - Every later App Router navigation is announced here as `virtual_page_view`
 *   and mapped to ONE GA4 "page_view" event tag in GTM.
 * GTM must not also use a History Change trigger, and GA4 enhanced measurement
 * "Page changes based on browser history events" must be off.
 * No-op while GTM is not on the page, so nothing is queued before consent.
 */
export function pushVirtualPageView(win: GtmWindow, view: VirtualPageView): void {
  if (!win.__arillaGtmLoaded) return;
  win.dataLayer = win.dataLayer || [];
  win.dataLayer.push({ event: 'virtual_page_view', ...view });
}

/** GA4 cookies, removed when analytics consent is withdrawn. */
export function isGoogleAnalyticsCookie(name: string): boolean {
  return name === '_ga' || name.startsWith('_ga_') || name === '_gid' || name.startsWith('_gat');
}

/** Google Ads cookies, removed when marketing consent is withdrawn. */
export function isGoogleAdsCookie(name: string): boolean {
  return name.startsWith('_gcl_') || name === '_gac' || name.startsWith('_gac_');
}

/** Meta (Facebook / Instagram) pixel cookies, removed when marketing consent is withdrawn. */
export function isMetaPixelCookie(name: string): boolean {
  return name === '_fbp' || name === '_fbc';
}

/** Every first-party cookie that belongs to the marketing category. */
export function isMarketingCookie(name: string): boolean {
  return isGoogleAdsCookie(name) || isMetaPixelCookie(name);
}

/** Best-effort removal of matching cookies on the apex domain and current host. */
export function clearGoogleTrackingCookies(
  cookieString: string,
  hostname: string,
  write: (cookie: string) => void,
  matches: (name: string) => boolean,
): void {
  const names = cookieString
    .split(';')
    .map((part) => part.split('=')[0]?.trim())
    .filter((name): name is string => Boolean(name) && matches(name as string));

  const parts = hostname.split('.');
  const apex = parts.length >= 2 ? parts.slice(-2).join('.') : hostname;
  const domains = Array.from(new Set([hostname, `.${hostname}`, apex, `.${apex}`]));

  for (const name of names) {
    for (const domain of domains) {
      write(`${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; domain=${domain}`);
    }
    write(`${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`);
  }
}
