import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  META_CAPI_FIELD,
  buildLeadPayload,
  normalizeEmail,
  normalizeName,
  normalizePhone,
  parseMetaCapiContext,
  sha256,
} from '../src/lib/analytics/meta-capi';
import { META_CAPI_BODY_FIELD, buildMetaCapiFields } from '../src/lib/analytics/lead';
import { CONSENT_VERSION } from '../src/lib/cookie-config';

const consent = (marketing: boolean, version = CONSENT_VERSION, hasDecided = true) =>
  JSON.stringify({
    version,
    hasDecided,
    savedAt: 1,
    categories: { required: true, functional: false, analytics: true, marketing },
  });

type LeadEvent = Record<string, unknown> & { user_data: Record<string, unknown>; custom_data: unknown };

const base = {
  gtmLoaded: true,
  consentRaw: consent(true),
  cookie: '_ga=GA1.1.1; _fbp=fb.1.1732860000000.123456789; other=x',
  href: 'https://arillasoft.com/tr/teklif-al?email=a@b.com&fbclid=IwAR123',
  eventId: '3f1c2a9e-1111-4222-8333-944455556666',
  nowMs: 1732860000000,
};

test('client and server agree on the body field name', () => {
  assert.equal(META_CAPI_BODY_FIELD, META_CAPI_FIELD);
});

test('context is sent only with GTM on the page and current marketing consent', () => {
  assert.deepEqual(buildMetaCapiFields({ ...base, gtmLoaded: false }), {});
  assert.deepEqual(buildMetaCapiFields({ ...base, consentRaw: null }), {});
  assert.deepEqual(buildMetaCapiFields({ ...base, consentRaw: consent(false) }), {});
  assert.deepEqual(buildMetaCapiFields({ ...base, consentRaw: consent(true, CONSENT_VERSION, false) }), {});
  assert.deepEqual(buildMetaCapiFields({ ...base, consentRaw: consent(true, 1) }), {});
  assert.deepEqual(buildMetaCapiFields({ ...base, consentRaw: '{broken' }), {});
  assert.deepEqual(buildMetaCapiFields({ ...base, eventId: '' }), {});
});

test('context carries no query string and uses the Meta browser ids', () => {
  const out = buildMetaCapiFields(base)[META_CAPI_BODY_FIELD] as Record<string, string>;
  assert.equal(out.event_id, base.eventId);
  assert.equal(out.source_url, 'https://arillasoft.com/tr/teklif-al');
  assert.equal(out.fbp, 'fb.1.1732860000000.123456789');
  assert.equal(out.fbc, 'fb.1.1732860000000.IwAR123');
  const withCookie = buildMetaCapiFields({ ...base, cookie: `${base.cookie}; _fbc=fb.1.1732000000000.AbC` });
  assert.equal((withCookie[META_CAPI_BODY_FIELD] as Record<string, string>).fbc, 'fb.1.1732000000000.AbC');
});

test('server rejects malformed or foreign context', () => {
  const good = { event_id: base.eventId, source_url: 'https://www.arillasoft.com/tr/iletisim' };
  assert.deepEqual(parseMetaCapiContext(good), good);
  assert.equal(parseMetaCapiContext(null), null);
  assert.equal(parseMetaCapiContext('x'), null);
  assert.equal(parseMetaCapiContext({ ...good, event_id: 'bad id!' }), null);
  assert.equal(parseMetaCapiContext({ ...good, source_url: 'https://evil.test/' }), null);
  assert.equal(parseMetaCapiContext({ ...good, source_url: 'https://arillasoft.com.evil.test/' }), null);
  assert.equal(parseMetaCapiContext({ ...good, source_url: 'http://arillasoft.com/' }), null);
  const dropped = parseMetaCapiContext({ ...good, fbp: '<script>', fbc: 'nope' });
  assert.deepEqual(dropped, good);
});

test('normalisation follows Meta rules', () => {
  assert.equal(normalizeEmail('  Ali.Veli@Example.COM '), 'ali.veli@example.com');
  assert.equal(normalizeEmail('not-an-email'), null);
  assert.equal(normalizePhone('0532 123 45 67'), '905321234567');
  assert.equal(normalizePhone('532 123 45 67'), '905321234567');
  assert.equal(normalizePhone('+90 (532) 123-45-67'), '905321234567');
  assert.equal(normalizePhone('0049 30 1234567'), '49301234567');
  assert.equal(normalizePhone('123'), null);
  assert.deepEqual(normalizeName('  İsmail  Çağrı Öztürk '), ['ismail', 'öztürk']);
  assert.deepEqual(normalizeName('Ayşe'), ['ayşe', null]);
  assert.deepEqual(normalizeName(''), [null, null]);
});

test('payload hashes contact data and keeps the browser event id', () => {
  const ctx = parseMetaCapiContext({
    event_id: base.eventId,
    source_url: 'https://arillasoft.com/tr/teklif-al',
    fbp: 'fb.1.1732860000000.123456789',
  })!;
  const payload = buildLeadPayload(
    ctx,
    { email: 'Ali@Example.com', phone: '0532 123 45 67', fullName: 'Ali Veli' },
    { ip: '203.0.113.5', userAgent: 'UA' },
    'teklif_al',
    base.nowMs,
  );
  const ev = payload.data[0] as LeadEvent;
  assert.equal(ev.event_name, 'Lead');
  assert.equal(ev.event_id, base.eventId);
  assert.equal(ev.action_source, 'website');
  assert.equal(ev.event_time, Math.floor(base.nowMs / 1000));
  assert.deepEqual(ev.user_data.em, [sha256('ali@example.com')]);
  assert.deepEqual(ev.user_data.ph, [sha256('905321234567')]);
  assert.deepEqual(ev.user_data.fn, [sha256('ali')]);
  assert.deepEqual(ev.user_data.ln, [sha256('veli')]);
  assert.equal(ev.user_data.client_ip_address, '203.0.113.5');
  assert.equal(ev.user_data.fbp, 'fb.1.1732860000000.123456789');
  assert.deepEqual(ev.custom_data, { form_id: 'teklif_al' });
  const raw = JSON.stringify(payload);
  for (const plain of ['Ali@Example.com', 'ali@example.com', '905321234567', 'Veli']) {
    assert.ok(!raw.includes(plain), `plain value leaked: ${plain}`);
  }
});

test('missing contact fields are simply omitted', () => {
  const ctx = parseMetaCapiContext({ event_id: base.eventId, source_url: 'https://arillasoft.com/' })!;
  const ev = buildLeadPayload(ctx, {}, { ip: 'unknown' }, 'contact').data[0] as LeadEvent;
  assert.equal(ev.user_data.em, undefined);
  assert.equal(ev.user_data.ph, undefined);
  assert.equal(ev.user_data.client_ip_address, undefined);
});
