import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  HONEYPOT_FIELD,
  MIN_FILL_MS,
  TIMING_FIELD,
  countLinks,
  inspectSubmission,
  looksLikeLinkSpam,
} from '../src/lib/spam-guard';
import { MAX_ATTEMPTS, oneLine, sendWithRetry, type DeliverableMail, type DeliveryDeps } from '../src/lib/mail-delivery';

const NOW = 1_800_000_000_000;
const human = { fullName: 'Ayşe Yılmaz', email: 'ayse@ornek.com', [HONEYPOT_FIELD]: '', [TIMING_FIELD]: NOW - 20_000 };

// --- spam guard -------------------------------------------------------------

test('a normal submission is allowed and the anti-spam fields are stripped', () => {
  const v = inspectSubmission(human, NOW);
  assert.equal(v.action, 'allow');
  if (v.action !== 'allow') return;
  assert.deepEqual(v.clean, { fullName: 'Ayşe Yılmaz', email: 'ayse@ornek.com' });
  assert.ok(!(HONEYPOT_FIELD in v.clean) && !(TIMING_FIELD in v.clean));
});

test('a filled honeypot is dropped silently', () => {
  assert.deepEqual(inspectSubmission({ ...human, [HONEYPOT_FIELD]: 'http://spam.example' }, NOW), {
    action: 'drop',
    reason: 'honeypot',
  });
  // whitespace only is still "empty": a browser autofill of a blank must not block a person
  assert.equal(inspectSubmission({ ...human, [HONEYPOT_FIELD]: '   ' }, NOW).action, 'allow');
  // a non-string honeypot is never legitimate
  assert.equal(inspectSubmission({ ...human, [HONEYPOT_FIELD]: 1 }, NOW).action, 'drop');
});

test('a direct API post without the timing field is rejected', () => {
  assert.deepEqual(inspectSubmission({ fullName: 'Bot', email: 'bot@x.com' }, NOW), {
    action: 'reject',
    reason: 'timing_missing',
  });
});

test('an invalid timing field is rejected', () => {
  for (const bad of ['123', NaN, Infinity, -5, 0, {}, [], true]) {
    const v = inspectSubmission({ ...human, [TIMING_FIELD]: bad }, NOW);
    assert.equal(v.action, 'reject', `timing ${String(bad)}`);
  }
  // far in the future
  assert.equal(inspectSubmission({ ...human, [TIMING_FIELD]: NOW + 10 * 60_000 }, NOW).action, 'reject');
});

test('a submission faster than a human can fill the form is dropped', () => {
  assert.deepEqual(inspectSubmission({ ...human, [TIMING_FIELD]: NOW - 400 }, NOW), {
    action: 'drop',
    reason: 'too_fast',
  });
  assert.equal(inspectSubmission({ ...human, [TIMING_FIELD]: NOW - (MIN_FILL_MS - 1) }, NOW).action, 'drop');
  assert.equal(inspectSubmission({ ...human, [TIMING_FIELD]: NOW - MIN_FILL_MS }, NOW).action, 'allow');
});

test('a form left open for days still submits (no upper age limit)', () => {
  assert.equal(inspectSubmission({ ...human, [TIMING_FIELD]: NOW - 3 * 24 * 3600_000 }, NOW).action, 'allow');
});

test('non-object bodies are rejected', () => {
  for (const body of [null, undefined, 'x', 42, [], [human]]) {
    assert.deepEqual(inspectSubmission(body, NOW), { action: 'reject', reason: 'not_object' });
  }
});

test('link-spam heuristic: a couple of links pass, many links do not', () => {
  assert.equal(countLinks('bkz https://github.com/x ve www.site.com'), 2);
  assert.equal(looksLikeLinkSpam(['Portfolyo: https://github.com/ornek', 'https://linkedin.com/in/ornek']), false);
  assert.equal(looksLikeLinkSpam(['http://a.com http://b.com', 'https://c.com www.d.com']), true);
  assert.equal(looksLikeLinkSpam([null, undefined, '']), false);
});

// --- mail delivery ----------------------------------------------------------

const mail: DeliverableMail = {
  audience: 'team',
  subject: 'Yeni mesaj: gizli konu\r\nBcc: x@y.z',
  text: 'GIZLI-GOVDE ayse@ornek.com',
  html: '<p>GIZLI-GOVDE</p>',
  replyTo: 'ayse@ornek.com',
};
const config = { apiKey: 'sk-test-key', from: 'Arillasoft <no-reply@arillasoft.com>' };

function harness(responses: Array<number | 'network'>, bodyName = 'rate_limit_exceeded') {
  const calls: Array<{ headers: Record<string, string>; body: string }> = [];
  const logs: Array<{ message: string; details: Record<string, unknown> }> = [];
  let i = 0;
  const deps: DeliveryDeps = {
    idempotencyKey: 'rec-1:team',
    sleep: async () => undefined,
    log: (message, details) => logs.push({ message, details }),
    fetchImpl: (async (_url: unknown, init: { headers: Record<string, string>; body: string }) => {
      calls.push({ headers: init.headers, body: init.body });
      const next = responses[Math.min(i++, responses.length - 1)];
      if (next === 'network') throw new Error('socket hang up for ayse@ornek.com');
      return new Response(JSON.stringify({ name: bodyName, message: 'The address ayse@ornek.com is invalid' }), {
        status: next,
      });
    }) as unknown as typeof fetch,
  };
  return { deps, calls, logs };
}

test('delivery succeeds on the first try with no retry', async () => {
  const { deps, calls, logs } = harness([200]);
  const result = await sendWithRetry(config, 'ekip@arillasoft.com', mail, 'rec-1', deps);
  assert.deepEqual(result, { ok: true, attempts: 1 });
  assert.equal(calls.length, 1);
  assert.equal(logs.length, 0);
});

test('transient failures (500, 429, network) are retried with the same idempotency key', async () => {
  const { deps, calls } = harness([500, 'network', 200]);
  const result = await sendWithRetry(config, 'ekip@arillasoft.com', mail, 'rec-1', deps);
  assert.deepEqual(result, { ok: true, attempts: 3 });
  assert.equal(calls.length, 3);
  assert.ok(calls.every((c) => c.headers['Idempotency-Key'] === 'rec-1:team'), 'one key for every attempt');

  const rate = harness([429, 200]);
  assert.equal((await sendWithRetry(config, 'a@b.co', mail, 'r', rate.deps)).ok, true);
});

test('permanent failures (400/401/403/422) are not retried', async () => {
  for (const status of [400, 401, 403, 422]) {
    const { deps, calls, logs } = harness([status]);
    const result = await sendWithRetry(config, 'ekip@arillasoft.com', mail, 'rec-1', deps);
    assert.equal(result.ok, false, `status ${status}`);
    assert.equal(calls.length, 1, `status ${status} must not retry`);
    assert.equal(logs.length, 1);
  }
});

test('gives up after the maximum attempts and never throws', async () => {
  const { deps, calls, logs } = harness([503]);
  const result = await sendWithRetry(config, 'ekip@arillasoft.com', mail, 'rec-1', deps);
  assert.equal(result.ok, false);
  assert.equal(calls.length, MAX_ATTEMPTS);
  assert.equal(logs.length, 1);

  const net = harness(['network']);
  assert.equal((await sendWithRetry(config, 'a@b.co', mail, undefined, net.deps)).ok, false);
});

test('failure logs carry no personal data, subject, body, address or key', async () => {
  const { deps, logs } = harness([422], 'validation_error');
  await sendWithRetry(config, 'ekip@arillasoft.com', mail, 'rec-1', deps);
  const logged = JSON.stringify(logs);
  for (const secret of ['ayse@ornek.com', 'ekip@arillasoft.com', 'gizli konu', 'GIZLI-GOVDE', 'sk-test-key', 'no-reply@arillasoft.com']) {
    assert.ok(!logged.includes(secret), `log must not contain ${secret}`);
  }
  assert.deepEqual(logs[0].details, { ref: 'rec-1', audience: 'team', attempts: 1, status: 422, error: 'validation_error' });

  const net = harness(['network']);
  await sendWithRetry(config, 'ekip@arillasoft.com', mail, 'rec-1', net.deps);
  assert.ok(!JSON.stringify(net.logs).includes('ayse@ornek.com'), 'network error text must not be logged');
});

test('subject header injection is neutralised', () => {
  assert.equal(oneLine('Konu\r\nBcc: x@y.z'), 'Konu Bcc: x@y.z');
  assert.ok(!oneLine('a\nb\rc').includes('\n'));
  assert.equal(oneLine('x'.repeat(500)).length, 200);
});

test('the request body keeps the reply-to and omits it when absent', async () => {
  const withReply = harness([200]);
  await sendWithRetry(config, 'a@b.co', mail, 'r', withReply.deps);
  assert.equal(JSON.parse(withReply.calls[0].body).reply_to, 'ayse@ornek.com');
  assert.ok(!JSON.parse(withReply.calls[0].body).subject.includes('\n'));

  const without = harness([200]);
  await sendWithRetry(config, 'a@b.co', { ...mail, replyTo: undefined }, 'r', without.deps);
  assert.ok(!('reply_to' in JSON.parse(without.calls[0].body)));
});
