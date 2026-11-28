import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  GTM_ID,
  clearGoogleTrackingCookies,
  GA4_FLAG_IDS,
  GA4_ID,
  isAnalyticsEnvironment,
  needsReloadAfterWithdrawal,
  isGoogleAdsCookie,
  isMarketingCookie,
  isGoogleAnalyticsCookie,
  CONSENT_EVENTS,
  loadGtm,
  pushVirtualPageView,
  recordRoute,
  shouldLoadGtm,
  toConsentModeState,
  updateGtmConsent,
  resolveInternalTraffic,
  INTERNAL_TRAFFIC_KEY,
} from '../src/lib/analytics/gtm';
import {
  LEAD_EVENT,
  createEventId,
  isSubmissionSuccess,
  pushLead,
  contactMethodFromHref,
  pushContactClick,
  pushFunnelEvent,
  isRecordedSubmission,
  type LeadWindow,
} from '../src/lib/analytics/lead';
import { parseStoredConsent } from '../src/lib/cookie-consent-storage';
import { CONSENT_VERSION, DEFAULT_CONSENT } from '../src/lib/cookie-config';

const none = { functional: false, analytics: false, marketing: false };
const all = { functional: true, analytics: true, marketing: true };

function fakeDom() {
  const appended: Array<{ async: boolean; src: string }> = [];
  const doc = {
    createElement: () => ({ async: false, src: '' }),
    head: { appendChild: (n: unknown) => appended.push(n as { async: boolean; src: string }) },
  };
  const win: Parameters<typeof loadGtm>[0] = {};
  return { win, doc, appended };
}

// --- environment gating ---------------------------------------------------

test('analytics only runs in production on arillasoft.com hosts', () => {
  assert.equal(isAnalyticsEnvironment('production', 'arillasoft.com'), true);
  assert.equal(isAnalyticsEnvironment('production', 'www.arillasoft.com'), true);
  assert.equal(isAnalyticsEnvironment('production', 'ARILLASOFT.com'), true);
  assert.equal(isAnalyticsEnvironment('development', 'arillasoft.com'), false);
  assert.equal(isAnalyticsEnvironment('production', 'localhost'), false);
  assert.equal(isAnalyticsEnvironment('production', 'arillaweb-abc.vercel.app'), false);
  assert.equal(isAnalyticsEnvironment('production', 'arillasoft.com.evil.test'), false);
  assert.equal(isAnalyticsEnvironment('production', undefined), false);
});

// --- consent mapping -------------------------------------------------------

test('consent mode mapping: everything denied except security_storage', () => {
  const s = toConsentModeState(none);
  assert.equal(s.analytics_storage, 'denied');
  assert.equal(s.ad_storage, 'denied');
  assert.equal(s.ad_user_data, 'denied');
  assert.equal(s.ad_personalization, 'denied');
  assert.equal(s.functionality_storage, 'denied');
  assert.equal(s.security_storage, 'granted');
});

test('consent mode mapping: analytics and marketing are independent', () => {
  const a = toConsentModeState({ ...none, analytics: true });
  assert.equal(a.analytics_storage, 'granted');
  assert.equal(a.ad_storage, 'denied');
  const m = toConsentModeState({ ...none, marketing: true });
  assert.equal(m.analytics_storage, 'denied');
  assert.equal(m.ad_storage, 'granted');
  assert.equal(m.ad_user_data, 'granted');
  assert.equal(m.ad_personalization, 'granted');
});

test('GTM loads only if analytics or marketing is granted', () => {
  assert.equal(shouldLoadGtm(none), false);
  assert.equal(shouldLoadGtm({ ...none, functional: true }), false);
  assert.equal(shouldLoadGtm({ ...none, analytics: true }), true);
  assert.equal(shouldLoadGtm({ ...none, marketing: true }), true);
});

// --- loader -----------------------------------------------------------------

test('loadGtm pushes default(denied) then update before gtm.start, then injects script once', () => {
  const { win, doc, appended } = fakeDom();
  assert.equal(loadGtm(win, doc, { ...none, analytics: true }), true);

  assert.equal(appended.length, 1);
  assert.equal(appended[0].src, `https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`);
  assert.equal(appended[0].async, true);

  const layer = win.dataLayer as unknown[];
  const asArgs = (i: number) => Array.from(layer[i] as ArrayLike<unknown>);
  assert.deepEqual(asArgs(0).slice(0, 2), ['consent', 'default']);
  assert.equal((asArgs(0)[2] as Record<string, string>).analytics_storage, 'denied');
  assert.deepEqual(asArgs(1).slice(0, 2), ['consent', 'update']);
  assert.equal((asArgs(1)[2] as Record<string, string>).analytics_storage, 'granted');
  assert.equal((asArgs(1)[2] as Record<string, string>).ad_storage, 'denied');
  assert.equal((layer[2] as { event: string }).event, 'gtm.js');

  // consent commands must be `arguments` objects, not arrays
  assert.equal(Array.isArray(layer[0]), false);
  assert.equal(Object.prototype.toString.call(layer[0]), '[object Arguments]');

  // idempotent (React strict mode / re-render)
  assert.equal(loadGtm(win, doc, all), false);
  assert.equal(appended.length, 1);
});

test('updateGtmConsent does nothing when GTM was never loaded', () => {
  const { win } = fakeDom();
  updateGtmConsent(win, none);
  assert.equal(win.dataLayer, undefined);
});

test('withdrawing consent pushes only a denied update, no event', () => {
  const { win, doc } = fakeDom();
  loadGtm(win, doc, all);
  const before = (win.dataLayer as unknown[]).length;
  updateGtmConsent(win, { ...none, functional: true });
  const layer = win.dataLayer as unknown[];
  assert.equal(layer.length, before + 1);
  const upd = Array.from(layer[before] as ArrayLike<unknown>);
  assert.deepEqual(upd.slice(0, 2), ['consent', 'update']);
  assert.equal((upd[2] as Record<string, string>).analytics_storage, 'denied');
  assert.equal((upd[2] as Record<string, string>).ad_storage, 'denied');
});

// --- cookie cleanup ----------------------------------------------------------

test('cookie cleanup targets only the matching Google cookies', () => {
  assert.equal(isGoogleAnalyticsCookie('_ga'), true);
  assert.equal(isGoogleAnalyticsCookie('_ga_OLDPROP123'), true); // cookie of a previous GA4 property
  assert.equal(isGoogleAnalyticsCookie('_ga_WMPCDGT4TL'), true); // cookie of the new measurement ID
  assert.equal(isGoogleAnalyticsCookie('_gcl_au'), false);
  assert.equal(isGoogleAdsCookie('_gcl_au'), true);
  assert.equal(isGoogleAdsCookie('_ga'), false);

  const written: string[] = [];
  clearGoogleTrackingCookies(
    '_ga=1; _ga_WMPCDGT4TL=2; _gcl_au=3; NEXT_LOCALE=tr',
    'www.arillasoft.com',
    (c) => written.push(c),
    isGoogleAnalyticsCookie,
  );
  assert.ok(written.length > 0);
  assert.ok(written.every((c) => c.startsWith('_ga=') || c.startsWith('_ga_WMPCDGT4TL=')));
  assert.ok(written.some((c) => c.includes('domain=.arillasoft.com')));
  assert.ok(written.every((c) => c.includes('expires=Thu, 01 Jan 1970')));
});

// --- stored consent / migration ---------------------------------------------

const rec = (over: Record<string, unknown>) => JSON.stringify(over);

test('missing, corrupt or non-object storage falls back to all-denied defaults', () => {
  assert.deepEqual(parseStoredConsent(null), DEFAULT_CONSENT);
  assert.deepEqual(parseStoredConsent('{not json'), DEFAULT_CONSENT);
  assert.deepEqual(parseStoredConsent('"x"'), DEFAULT_CONSENT);
  assert.deepEqual(parseStoredConsent('[]'), DEFAULT_CONSENT);
});

test('v2 record keeps functional, denies analytics/marketing and re-asks', () => {
  const r = parseStoredConsent(
    rec({ version: 2, hasDecided: true, categories: { required: true, functional: true }, savedAt: 123 }),
  );
  assert.equal(r.version, CONSENT_VERSION);
  assert.equal(r.hasDecided, false);
  assert.equal(r.categories.functional, true);
  assert.equal(r.categories.analytics, false);
  assert.equal(r.categories.marketing, false);
});

test('v1 record never inherits analytics/marketing, even if they were true', () => {
  const r = parseStoredConsent(
    rec({
      version: 1,
      hasDecided: true,
      categories: { required: true, functional: false, analytics: true, marketing: true },
    }),
  );
  assert.equal(r.hasDecided, false);
  assert.equal(r.categories.analytics, false);
  assert.equal(r.categories.marketing, false);
});

test('current-version record is honoured, but only strict `true` counts as consent', () => {
  const ok = parseStoredConsent(
    rec({
      version: CONSENT_VERSION,
      hasDecided: true,
      categories: { functional: true, analytics: true, marketing: false },
      savedAt: 5,
    }),
  );
  assert.equal(ok.hasDecided, true);
  assert.equal(ok.categories.analytics, true);
  assert.equal(ok.categories.marketing, false);

  const sloppy = parseStoredConsent(
    rec({
      version: CONSENT_VERSION,
      hasDecided: 'yes',
      categories: { functional: 1, analytics: 'true', marketing: {} },
    }),
  );
  assert.equal(sloppy.hasDecided, false);
  assert.equal(sloppy.categories.functional, false);
  assert.equal(sloppy.categories.analytics, false);
  assert.equal(sloppy.categories.marketing, false);
});

test('unknown / future versions are treated as undecided and denied', () => {
  const r = parseStoredConsent(
    rec({ version: 99, hasDecided: true, categories: { analytics: true, marketing: true } }),
  );
  assert.deepEqual(r, DEFAULT_CONSENT);
});

// --- independence / GA4 opt-out / reload -------------------------------------

test('marketing-only: GTM loads but GA4 stays disabled; analytics-only keeps GA4 enabled', () => {
  const m = fakeDom();
  loadGtm(m.win, m.doc, { ...none, marketing: true });
  assert.equal(m.win[`ga-disable-${GA4_ID}`], true);

  const a = fakeDom();
  loadGtm(a.win, a.doc, { ...none, analytics: true });
  assert.equal(a.win[`ga-disable-${GA4_ID}`], false);
});

test('GA4 disable flag follows consent updates in both directions', () => {
  const { win, doc } = fakeDom();
  loadGtm(win, doc, { ...none, marketing: true });
  updateGtmConsent(win, { ...none, marketing: true, analytics: true });
  assert.equal(win[`ga-disable-${GA4_ID}`], false);
  updateGtmConsent(win, { ...none, marketing: true });
  assert.equal(win[`ga-disable-${GA4_ID}`], true);
});

test('reload is required only when a previously granted category is withdrawn', () => {
  const off = { analytics: false, marketing: false };
  assert.equal(needsReloadAfterWithdrawal(off, { analytics: true, marketing: true }), false);
  assert.equal(needsReloadAfterWithdrawal({ analytics: true, marketing: false }, { analytics: true, marketing: true }), false);
  assert.equal(needsReloadAfterWithdrawal({ analytics: true, marketing: true }, { analytics: false, marketing: true }), true);
  assert.equal(needsReloadAfterWithdrawal({ analytics: true, marketing: true }, { analytics: true, marketing: false }), true);
  assert.equal(needsReloadAfterWithdrawal({ analytics: true, marketing: false }, off), true);
  assert.equal(needsReloadAfterWithdrawal(off, off), false);
});

// --- consent transition events (no duplicate Google tag triggers) --------------

const events = (win: { dataLayer?: unknown[] }) =>
  (win.dataLayer ?? [])
    .filter((e) => e && !Array.isArray(e) && Object.prototype.toString.call(e) !== '[object Arguments]')
    .map((e) => (e as { event?: string }).event)
    .filter(Boolean);

test('late analytics grant pushes consent update BEFORE cookie_consent_update, exactly once', () => {
  const { win, doc } = fakeDom();
  loadGtm(win, doc, { ...none, marketing: true });
  const before = (win.dataLayer as unknown[]).length;
  updateGtmConsent(win, { ...none, marketing: true, analytics: true });

  const added = (win.dataLayer as unknown[]).slice(before);
  assert.equal(added.length, 2);
  assert.equal(Object.prototype.toString.call(added[0]), '[object Arguments]');
  assert.deepEqual(Array.from(added[0] as ArrayLike<unknown>).slice(0, 2), ['consent', 'update']);
  assert.equal((added[1] as { event: string }).event, CONSENT_EVENTS.analyticsGranted);
  assert.equal((added[1] as { consent_analytics: boolean }).consent_analytics, true);
  assert.equal(events(win).filter((e) => e === 'cookie_consent_update').length, 1);
});

test('marketing granted while analytics already on does NOT re-trigger the Google tag', () => {
  const { win, doc } = fakeDom();
  loadGtm(win, doc, { ...none, analytics: true });
  updateGtmConsent(win, { ...none, analytics: true, marketing: true });
  assert.equal(events(win).includes('cookie_consent_update'), false);
  assert.equal(events(win).includes(CONSENT_EVENTS.marketingGranted), true);
});

test('functional-only change pushes consent update but no trigger events', () => {
  const { win, doc } = fakeDom();
  loadGtm(win, doc, { ...none, analytics: true });
  updateGtmConsent(win, { ...none, analytics: true, functional: true });
  assert.equal(events(win).includes('cookie_consent_update'), false);
  assert.equal(events(win).includes(CONSENT_EVENTS.marketingGranted), false);
});

test('unchanged choices are a no-op (no duplicate consent update)', () => {
  const { win, doc } = fakeDom();
  loadGtm(win, doc, { ...none, analytics: true });
  const before = (win.dataLayer as unknown[]).length;
  updateGtmConsent(win, { ...none, analytics: true });
  assert.equal((win.dataLayer as unknown[]).length, before);
});

test('re-granting analytics after a withdrawal fires cookie_consent_update again', () => {
  const { win, doc } = fakeDom();
  loadGtm(win, doc, { ...none, analytics: true, marketing: true });
  updateGtmConsent(win, { ...none, marketing: true });
  updateGtmConsent(win, { ...none, marketing: true, analytics: true });
  assert.equal(events(win).filter((e) => e === 'cookie_consent_update').length, 1);
});

// --- virtual page views --------------------------------------------------------

test('virtual_page_view is only pushed once GTM is on the page', () => {
  const view = { page_path: '/tr/a', page_location: 'https://arillasoft.com/tr/a', page_title: 'A', page_referrer: '' };
  const off = fakeDom();
  pushVirtualPageView(off.win, view);
  assert.equal(off.win.dataLayer, undefined);

  const on = fakeDom();
  loadGtm(on.win, on.doc, { ...none, analytics: true });
  pushVirtualPageView(on.win, view);
  const last = (on.win.dataLayer as unknown[]).at(-1) as Record<string, unknown>;
  assert.equal(last.event, 'virtual_page_view');
  assert.equal(last.page_path, '/tr/a');
});

test('recordRoute reports the previous route only when the path actually changed', () => {
  const win: Parameters<typeof recordRoute>[0] = {};
  assert.equal(recordRoute(win, { path: '/tr', href: 'https://arillasoft.com/tr' }), null, 'first call');
  assert.equal(recordRoute(win, { path: '/tr', href: 'https://arillasoft.com/tr#x' }), null, 'same path');
  const prev = recordRoute(win, { path: '/tr/a', href: 'https://arillasoft.com/tr/a' });
  assert.deepEqual(prev, { path: '/tr', href: 'https://arillasoft.com/tr#x' });
  // a remounted component re-reporting the same route must not look like a navigation
  assert.equal(recordRoute(win, { path: '/tr/a', href: 'https://arillasoft.com/tr/a' }), null);
});

// --- generate_lead ----------------------------------------------------------

function gtmPage(loaded: boolean): LeadWindow {
  return loaded ? { __arillaGtmLoaded: true, dataLayer: [] } : { dataLayer: [] };
}

test('generate_lead is pushed once with the documented payload', () => {
  const win = gtmPage(true);
  assert.equal(pushLead(win, { form_id: 'contact', event_id: 'evt-1' }), true);
  assert.deepEqual(win.dataLayer, [{ event: LEAD_EVENT, form_id: 'contact', event_id: 'evt-1' }]);
});

test('the same event_id is never pushed twice (double click, remount, retry)', () => {
  const win = gtmPage(true);
  assert.equal(pushLead(win, { form_id: 'contact', event_id: 'evt-1' }), true);
  assert.equal(pushLead(win, { form_id: 'contact', event_id: 'evt-1' }), false);
  assert.equal(win.dataLayer?.length, 1);
});

test('two separate submissions (different event_id) are both recorded', () => {
  const win = gtmPage(true);
  pushLead(win, { form_id: 'contact', event_id: createEventId() });
  pushLead(win, { form_id: 'contact', event_id: createEventId() });
  assert.equal(win.dataLayer?.length, 2);
  const [a, b] = win.dataLayer as Array<{ event_id: string }>;
  assert.notEqual(a.event_id, b.event_id);
});

test('no lead event without GTM on the page (visitor rejected or has not decided)', () => {
  const win = gtmPage(false);
  assert.equal(pushLead(win, { form_id: 'contact', event_id: 'evt-1' }), false);
  assert.deepEqual(win.dataLayer, []);
});

test('an empty event_id is rejected', () => {
  const win = gtmPage(true);
  assert.equal(pushLead(win, { form_id: 'contact', event_id: '' }), false);
  assert.deepEqual(win.dataLayer, []);
});

test('the lead payload carries no personal data, only form_id, event_id and optional solution', () => {
  const win = gtmPage(true);
  pushLead(win, { form_id: 'teklif_al', event_id: 'evt-2', solution: 'QR_MENU' });
  const pushed = (win.dataLayer as Array<Record<string, unknown>>)[0];
  assert.deepEqual(Object.keys(pushed).sort(), ['event', 'event_id', 'form_id', 'solution']);
});

test('a consent record loaded earlier does not leak into lead events', () => {
  const { win, doc } = fakeDom();
  loadGtm(win, doc, all);
  const before = (win.dataLayer ?? []).length;
  pushLead(win as unknown as LeadWindow, { form_id: 'contact', event_id: 'evt-3' });
  const layer = win.dataLayer as unknown[];
  assert.equal(layer.length, before + 1);
  assert.equal((layer[layer.length - 1] as { event: string }).event, 'generate_lead');
});

test('createEventId returns distinct non-empty ids', () => {
  const ids = new Set(Array.from({ length: 20 }, () => createEventId()));
  assert.equal(ids.size, 20);
  for (const id of ids) assert.ok(id.length > 8);
});

test('success contract: only HTTP 200 with { ok: true } counts', () => {
  assert.equal(isSubmissionSuccess(200, { ok: true }), true);
  assert.equal(isSubmissionSuccess(200, { ok: false }), false);
  assert.equal(isSubmissionSuccess(200, {}), false);
  assert.equal(isSubmissionSuccess(200, { ok: 'true' }), false);
  assert.equal(isSubmissionSuccess(200, null), false); // non-JSON / empty body
  assert.equal(isSubmissionSuccess(200, '<html>'), false);
  assert.equal(isSubmissionSuccess(201, { ok: true }), false);
  assert.equal(isSubmissionSuccess(204, null), false);
  assert.equal(isSubmissionSuccess(400, { error: 'Geçersiz veri' }), false);
  assert.equal(isSubmissionSuccess(429, { error: 'too many' }), false);
  assert.equal(isSubmissionSuccess(500, { error: 'Sunucu hatası' }), false);
});

// --- GA4 measurement ID migration ----------------------------------------------

const flagsOf = (win: object) => GA4_FLAG_IDS.map((id) => (win as Record<string, unknown>)[`ga-disable-${id}`]);

test('GTM and GA4 identifiers match the new analytics setup', () => {
  assert.equal(GTM_ID, 'GTM-K665RQ9T');
  assert.equal(GA4_ID, 'G-WMPCDGT4TL');
  assert.deepEqual([...GA4_FLAG_IDS], ['G-WMPCDGT4TL']);
});

test('gtm.js is requested for the new container only', () => {
  const { win, doc, appended } = fakeDom();
  loadGtm(win, doc, all);
  assert.equal(appended.length, 1);
  assert.equal(appended[0].src, 'https://www.googletagmanager.com/gtm.js?id=GTM-K665RQ9T');
});

test('marketing-only consent disables GA4 (ga-disable flag set)', () => {
  const { win, doc } = fakeDom();
  loadGtm(win, doc, { functional: false, analytics: false, marketing: true });
  assert.deepEqual(flagsOf(win), [true]);
  assert.equal((win as Record<string, unknown>)['ga-disable-G-WMPCDGT4TL'], true);
});

test('analytics consent enables GA4; withdrawing it disables it again', () => {
  const { win, doc } = fakeDom();
  loadGtm(win, doc, { functional: false, analytics: true, marketing: true });
  assert.deepEqual(flagsOf(win), [false]);
  updateGtmConsent(win, { functional: false, analytics: false, marketing: true });
  assert.deepEqual(flagsOf(win), [true]);
  updateGtmConsent(win, { functional: false, analytics: true, marketing: true });
  assert.deepEqual(flagsOf(win), [false]);
});

test('late marketing grant without analytics keeps GA4 disabled', () => {
  const { win, doc } = fakeDom();
  loadGtm(win, doc, { functional: false, analytics: true, marketing: false });
  updateGtmConsent(win, { functional: false, analytics: false, marketing: false });
  updateGtmConsent(win, { functional: false, analytics: false, marketing: true });
  assert.deepEqual(flagsOf(win), [true]);
});

test('GA4 stays untouched (no flags, no dataLayer) when GTM was never loaded', () => {
  const { win } = fakeDom();
  updateGtmConsent(win, { functional: false, analytics: false, marketing: true });
  assert.deepEqual(flagsOf(win), [undefined]);
  assert.equal(win.dataLayer, undefined);
});

// --- contact_click ---------------------------------------------------------

test('contact_click: only WhatsApp, phone and e-mail links are classified', () => {
  assert.equal(contactMethodFromHref('https://wa.me/905422535192?text=Merhaba'), 'whatsapp');
  assert.equal(contactMethodFromHref('https://api.whatsapp.com/send?phone=1'), 'whatsapp');
  assert.equal(contactMethodFromHref('tel:+905422535192'), 'phone');
  assert.equal(contactMethodFromHref('mailto:arillasoft@gmail.com'), 'email');
  assert.equal(contactMethodFromHref('https://wa.me.evil.test/x'), null);
  assert.equal(contactMethodFromHref('https://example.com/'), null);
  assert.equal(contactMethodFromHref('/tr/teklif-al'), null);
  assert.equal(contactMethodFromHref(null), null);
});

test('contact_click: pushed only while GTM is on the page, without personal data', () => {
  const off: LeadWindow = {};
  assert.equal(pushContactClick(off, { contact_method: 'phone', placement: 'page' }), false);
  assert.equal(off.dataLayer, undefined);

  const on: LeadWindow = { __arillaGtmLoaded: true };
  assert.equal(pushContactClick(on, { contact_method: 'whatsapp', placement: 'footer' }), true);
  assert.equal(pushContactClick(on, { contact_method: 'whatsapp', placement: 'footer' }), true);
  const [a, b] = on.dataLayer as Array<Record<string, unknown>>;
  assert.equal(a.event, 'contact_click');
  assert.deepEqual(Object.keys(a).sort(), ['contact_method', 'event', 'event_id', 'placement']);
  assert.notEqual(a.event_id, b.event_id);
});

test('lead_form funnel: pushed only while GTM is on the page, with no personal data', () => {
  const off: LeadWindow = {};
  assert.equal(pushFunnelEvent(off, 'lead_form_start', { form_id: 'teklif_al', step: 1, step_name: 'Çözüm' }), false);
  assert.equal(off.dataLayer, undefined);

  const on: LeadWindow = { __arillaGtmLoaded: true };
  assert.equal(
    pushFunnelEvent(on, 'lead_form_abandon', {
      form_id: 'teklif_al',
      step: 3,
      step_name: 'İletişim',
      solution: 'QR_MENU',
      reached_contact: true,
    }),
    true,
  );
  const [e] = on.dataLayer as Array<Record<string, unknown>>;
  assert.equal(e.event, 'lead_form_abandon');
  assert.deepEqual(Object.keys(e).sort(), ['event', 'form_id', 'reached_contact', 'solution', 'step', 'step_name']);
  // Names differ from GA4 enhanced measurement (form_start / form_submit) to avoid double counting.
  assert.ok(!['form_start', 'form_submit'].includes(String(e.event)));
});

test('recorded submission: spam dropped by the server (no `saved`) shows success but is not a conversion', () => {
  assert.equal(isRecordedSubmission(200, { ok: true, saved: true }), true);
  assert.equal(isRecordedSubmission(200, { ok: true }), false);
  assert.equal(isRecordedSubmission(200, { ok: true, saved: 'true' }), false);
  assert.equal(isRecordedSubmission(200, { ok: true, saved: false }), false);
  assert.equal(isRecordedSubmission(400, { ok: true, saved: true }), false);
  assert.equal(isRecordedSubmission(200, null), false);
});

test('internal traffic: ?internal=1 marks a browser, ?internal=0 clears it, storage errors mean visitor', () => {
  const data = new Map<string, string>();
  const storage = {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  };
  assert.equal(resolveInternalTraffic('', storage), false);
  assert.equal(resolveInternalTraffic('?internal=1', storage), true);
  assert.equal(data.get(INTERNAL_TRAFFIC_KEY), '1');
  assert.equal(resolveInternalTraffic('', storage), true); // remembered on later pages
  assert.equal(resolveInternalTraffic('?internal=yes', storage), true); // unknown value changes nothing
  assert.equal(resolveInternalTraffic('?internal=0', storage), false);
  assert.equal(resolveInternalTraffic('', storage), false);
  const broken = {
    getItem: () => {
      throw new Error('blocked');
    },
    setItem: () => {
      throw new Error('blocked');
    },
    removeItem: () => {},
  };
  assert.equal(resolveInternalTraffic('?internal=1', broken), false);
  assert.equal(resolveInternalTraffic('', null), false);
});

test('v3 record (before Meta / remarketing disclosure) keeps functional but must re-ask for analytics/marketing', () => {
  const r = parseStoredConsent(
    rec({
      version: 3,
      hasDecided: true,
      categories: { required: true, functional: true, analytics: true, marketing: true },
      savedAt: 1,
    }),
  );
  assert.equal(r.version, CONSENT_VERSION);
  assert.equal(r.hasDecided, false);
  assert.equal(r.categories.functional, true);
  assert.equal(r.categories.analytics, false);
  assert.equal(r.categories.marketing, false);
});

test('marketing cookies cleared on withdrawal include Google Ads and Meta pixel cookies only', () => {
  for (const name of ['_gcl_au', '_gcl_aw', '_gac_UA-1', '_fbp', '_fbc']) assert.equal(isMarketingCookie(name), true, name);
  for (const name of ['_ga', '_ga_ABC', 'cookie-consent', 'NEXT_LOCALE', 'fbp_other']) assert.equal(isMarketingCookie(name), false, name);
});
