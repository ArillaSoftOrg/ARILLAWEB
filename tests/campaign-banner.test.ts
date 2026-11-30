import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_FORM_VALUES,
  computeCountdown,
  contrastRatio,
  matchesRoute,
  normalizeConfig,
  resolveCtaLink,
  selectBestConfig,
  validateCampaign,
  type CampaignFormValues,
} from '../src/lib/campaign-banner/model';
import {
  ATTRIBUTION_KEY,
  CAMPAIGN_EVENTS,
  pushCampaignClick,
  pushCampaignDismiss,
  pushCampaignImpression,
  readAttribution,
  type CampaignWindow,
} from '../src/lib/analytics/campaign';
import { pushContactClick, pushLead, type LeadWindow } from '../src/lib/analytics/lead';

const v1Row = {
  id: 'ckv1campaign000001',
  name: 'Eski kampanya',
  priority: 0,
  enabled: true,
  text: 'Yeni yıl indirimi',
  description: null,
  backgroundColor: '#dc2626',
  textColor: '#ffffff',
  dismissible: true,
  countdownEnabled: false,
  countdownMode: 'fixed',
  startsAt: null,
  expiresAt: null,
  dailyResetHour: 0,
  dailyResetMinute: 0,
  scrollEnabled: true,
  scrollSpeed: 'slow',
  targetMode: 'all',
  targetRoutes: [],
  updatedAt: new Date('2026-11-01T00:00:00Z'),
};

const form = (patch: Partial<CampaignFormValues> = {}): CampaignFormValues => ({
  ...DEFAULT_FORM_VALUES,
  name: 'Test',
  text: 'Web Tasarım Paketlerinde %30 İndirim |',
  ...patch,
});

// ── backward compatibility ──────────────────────────────────────────────────

test('V1 rows (no V2 columns) normalise with legacy speed converted to seconds', () => {
  const c = normalizeConfig(v1Row);
  assert.equal(c.scrollDurationSec, 30);
  assert.equal(c.scrollDirection, 'rtl');
  assert.equal(c.backgroundType, 'solid');
  assert.equal(c.gradientFrom, '#dc2626');
  assert.equal(c.version, 1);
  assert.equal(c.ctaEnabled, false);
  assert.equal(normalizeConfig({ ...v1Row, scrollSpeed: 'fast' }).scrollDurationSec, 10);
  assert.equal(normalizeConfig({ ...v1Row, scrollSpeed: 'normal' }).scrollDurationSec, 18);
});

test('out-of-range stored values are clamped, invalid colours fall back', () => {
  const c = normalizeConfig({ ...v1Row, bannerHeight: 5, scrollDurationSec: 0, ctaBgColor: 'javascript:x', fontWeight: 123 });
  assert.equal(c.bannerHeight, 32);
  assert.equal(c.scrollDurationSec, 2);
  assert.equal(c.ctaBgColor, '#ffffff');
  assert.equal(c.fontWeight, 600);
});

// ── links ───────────────────────────────────────────────────────────────────

test('CTA links: only safe schemes, locale prefixed internal paths', () => {
  const base = { ctaWhatsappMessage: null, ctaNewTab: false };
  assert.equal(resolveCtaLink({ ...base, ctaLinkType: 'internal', ctaLinkValue: '/hizmetler' })?.href, '/tr/hizmetler');
  assert.equal(resolveCtaLink({ ...base, ctaLinkType: 'internal', ctaLinkValue: '/en/services' }, 'en')?.href, '/en/services');
  assert.equal(resolveCtaLink({ ...base, ctaLinkType: 'form', ctaLinkValue: 'teklif-al' })?.href, '/tr/teklif-al');
  assert.equal(resolveCtaLink({ ...base, ctaLinkType: 'internal', ctaLinkValue: '//evil.com' }), null);
  assert.equal(resolveCtaLink({ ...base, ctaLinkType: 'internal', ctaLinkValue: '/\\evil.com' }), null);
  assert.equal(resolveCtaLink({ ...base, ctaLinkType: 'external', ctaLinkValue: 'javascript:alert(1)' }), null);
  assert.equal(resolveCtaLink({ ...base, ctaLinkType: 'external', ctaLinkValue: 'data:text/html,x' }), null);
  assert.equal(resolveCtaLink({ ...base, ctaLinkType: 'external', ctaLinkValue: 'https://example.com/a' })?.href, 'https://example.com/a');
  assert.equal(
    resolveCtaLink({ ...base, ctaLinkType: 'whatsapp', ctaLinkValue: '+90 542 253 51 92', ctaWhatsappMessage: 'Merhaba & selam' })?.href,
    'https://wa.me/905422535192?text=Merhaba%20%26%20selam',
  );
  const tel = resolveCtaLink({ ...base, ctaLinkType: 'phone', ctaLinkValue: '+90 (542) 253-5192', ctaNewTab: true });
  assert.deepEqual(tel, { href: 'tel:+905422535192', kind: 'external', newTab: false });
  assert.equal(resolveCtaLink({ ...base, ctaLinkType: 'phone', ctaLinkValue: '12' }), null);
});

// ── validation ──────────────────────────────────────────────────────────────

test('defaults are valid', () => {
  assert.deepEqual(validateCampaign(form()).errors, []);
});

test('height too small for the font size is rejected (would clip text)', () => {
  const { errors } = validateCampaign(form({ fontSizeDesktop: 24, bannerHeight: 32 }));
  assert.ok(errors.some((e) => e.field === 'bannerHeight'));
});

test('CTA needs room and a valid target', () => {
  const { errors } = validateCampaign(form({ ctaEnabled: true, bannerHeight: 32, fontSizeDesktop: 13, ctaLinkType: 'external', ctaLinkValue: 'ftp://x' }));
  assert.ok(errors.some((e) => e.field === 'bannerHeight'));
  assert.ok(errors.some((e) => e.field === 'ctaLinkValue'));
});

test('unreadable contrast is an error, weak contrast a warning; gradient checks both stops', () => {
  assert.ok(validateCampaign(form({ textColor: '#f0f0f0', backgroundColor: '#ffffff' })).errors.some((e) => e.field === 'textColor'));
  const grad = validateCampaign(form({ backgroundType: 'gradient', gradientFrom: '#000000', gradientTo: '#ffffff', textColor: '#ffffff' }));
  assert.ok(grad.errors.some((e) => e.field === 'textColor'), 'white text on a gradient that ends in white');
  assert.ok(contrastRatio('#ffffff', '#000000') > 20);
});

test('invalid hex is reported as a format error, not as a contrast error', () => {
  const { errors } = validateCampaign(form({ textColor: '#fff' }));
  assert.equal(errors.filter((e) => e.field === 'textColor').length, 1);
  assert.match(errors.find((e) => e.field === 'textColor')!.message, /HEX/);
});

// ── targeting & countdown (V1 semantics) ────────────────────────────────────

test('route targeting works with and without the locale prefix', () => {
  const sel = { targetMode: 'selected', targetRoutes: ['/kurumsal/blog'] };
  assert.equal(matchesRoute('/tr/kurumsal/blog/yazi', sel), true);
  assert.equal(matchesRoute('/kurumsal/blog', sel), true);
  assert.equal(matchesRoute('/tr/kurumsal/blogger', sel), false);
  assert.equal(matchesRoute('/tr/sektorel-yazilimlar/qr-menu', { targetMode: 'sectoral', targetRoutes: [] }), true);
  assert.equal(matchesRoute('/tr/kurumsal/blog', { targetMode: 'exclude', targetRoutes: ['/kurumsal/blog'] }), false);
});

test('countdown shows digits only and hides after the end', () => {
  const c = normalizeConfig({ ...v1Row, countdownEnabled: true, countdownMode: 'fixed', expiresAt: new Date('2026-12-01T00:00:00Z') });
  const now = new Date('2026-11-30T22:24:29Z').getTime();
  assert.deepEqual(computeCountdown(c, now), { display: '01:35:31', hide: false });
  assert.equal(computeCountdown(c, new Date('2026-12-01T00:00:01Z').getTime()).hide, true);
  assert.equal(selectBestConfig([c], '/tr', new Date('2026-12-02T00:00:00Z').getTime()), null);
});

// ── analytics ───────────────────────────────────────────────────────────────

function memoryStorage() {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
}
const payload = { campaign_id: 'c1', campaign_name: 'Kasım', campaign_version: 3, page_path: '/tr', placement: 'top_bar' };
const events = (w: { dataLayer?: unknown[] }) =>
  (w.dataLayer ?? []).filter((e): e is Record<string, unknown> => typeof e === 'object' && e !== null && 'event' in e);

test('nothing is pushed without GTM (no consent) and nothing throws', () => {
  const w: CampaignWindow = { dataLayer: [] };
  assert.equal(pushCampaignImpression(w, payload, '/tr#1'), false);
  assert.equal(pushCampaignClick(w, 'cta', payload), false);
  assert.equal(pushCampaignDismiss(w, payload), false);
  assert.deepEqual(w.dataLayer, []);
  assert.equal(readAttribution(w), null, 'no attribution stored without consent');
});

test('one impression per campaign version per page view', () => {
  const w: CampaignWindow = { __arillaGtmLoaded: true, dataLayer: [] };
  assert.equal(pushCampaignImpression(w, payload, '/tr#1'), true);
  assert.equal(pushCampaignImpression(w, payload, '/tr#1'), false, 're-render / countdown tick');
  assert.equal(pushCampaignImpression(w, { ...payload, campaign_version: 4 }, '/tr#1'), true, 'new version');
  assert.equal(pushCampaignImpression(w, payload, '/tr/hizmetler#2'), true, 'next page view');
  assert.equal(events(w).filter((e) => e.event === CAMPAIGN_EVENTS.impression).length, 3);
});

test('an impression not sent before consent is sent once consent arrives', () => {
  const w: CampaignWindow = { dataLayer: [] };
  assert.equal(pushCampaignImpression(w, payload, '/tr#1'), false);
  w.__arillaGtmLoaded = true;
  assert.equal(pushCampaignImpression(w, payload, '/tr#1'), true);
});

test('campaign keys are reset after each push so later events do not inherit them', () => {
  const w: CampaignWindow = { __arillaGtmLoaded: true, dataLayer: [] };
  pushCampaignImpression(w, payload, '/tr#1');
  const last = w.dataLayer![w.dataLayer!.length - 1] as Record<string, unknown>;
  assert.equal('event' in last, false);
  assert.equal(last.campaign_id, undefined);
  assert.ok('campaign_id' in last);
});

test('a CTA click is one event and attributes later conversions (no double count)', () => {
  const w = { __arillaGtmLoaded: true, dataLayer: [] as unknown[], sessionStorage: memoryStorage() };
  assert.equal(pushCampaignClick(w, 'cta', { ...payload, cta_type: 'form' }, 1_000), true);
  const clicks = events(w).filter((e) => String(e.event).startsWith('campaign_banner_'));
  assert.equal(clicks.length, 1);
  assert.equal(clicks[0].event, CAMPAIGN_EVENTS.ctaClick);
  assert.ok(w.sessionStorage.getItem(ATTRIBUTION_KEY));

  // lead after the click carries the campaign
  w.dataLayer = [];
  const lw = w as unknown as LeadWindow;
  (w as CampaignWindow).__arillaCampaignAttr = { campaign_id: 'c1', campaign_name: 'Kasım', campaign_version: 3, ts: Date.now() };
  pushLead(lw, { form_id: 'teklif_al', event_id: 'e1' });
  const lead = events(w)[0];
  assert.equal(lead.event, 'generate_lead');
  assert.equal(lead.campaign_id, 'c1');
  assert.equal(lead.campaign_version, 3);
});

test('attribution survives a reload (sessionStorage) and expires', () => {
  const storage = memoryStorage();
  storage.setItem(ATTRIBUTION_KEY, JSON.stringify({ campaign_id: 'c9', campaign_name: 'X', campaign_version: 2, ts: 1_000 }));
  const w: CampaignWindow = { sessionStorage: storage };
  assert.deepEqual(readAttribution(w, 2_000), { campaign_id: 'c9', campaign_name: 'X', campaign_version: 2 });
  assert.equal(readAttribution(w, 1_000 + 3 * 60 * 60 * 1000), null);
});

test('lead and contact payloads are unchanged when there is no campaign attribution', () => {
  const w: LeadWindow = { __arillaGtmLoaded: true, dataLayer: [] };
  pushLead(w, { form_id: 'contact', event_id: 'evt-1' });
  assert.deepEqual(w.dataLayer, [{ event: 'generate_lead', form_id: 'contact', event_id: 'evt-1' }]);
  pushContactClick(w, { contact_method: 'whatsapp', placement: 'campaign_banner' });
  const c = (w.dataLayer as Record<string, unknown>[])[1];
  assert.deepEqual(Object.keys(c).sort(), ['contact_method', 'event', 'event_id', 'placement']);
});
