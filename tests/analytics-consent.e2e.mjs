/**
 * Real-browser check of the consent -> GTM flow, fully isolated.
 *
 * Isolation (nothing here can reach Google or pollute production analytics):
 *  - Chromium maps arillasoft.com to 127.0.0.1 for THIS process only, so the
 *    production hostname gate is satisfied honestly against a local `next start`.
 *  - Every request that is not the local server is aborted, except gtm.js, which
 *    is answered by a local stub that only snapshots the dataLayer. The real
 *    container is never loaded, so no tag can fire and no hit can be sent.
 *
 * What it proves: what the page puts on the dataLayer, in which order, and when
 * gtm.js is requested. What it cannot prove: how the real container evaluates
 * consent (use GTM Preview / Tag Assistant for that, see docs/analytics-gtm.md).
 *
 * Prerequisite: `npm run build`. Run: `npm run test:analytics:e2e`.
 */
import assert from 'node:assert/strict';
import { spawn, execSync } from 'node:child_process';
import { chromium } from 'playwright';

const PORT = 3113;
const HOST = 'arillasoft.com';
const BASE = `http://${HOST}:${PORT}`;
// Current and legacy GA4 measurement IDs: the opt-out flag must always be set for BOTH.
const GA4_FLAGS = ['ga-disable-G-WMPCDGT4TL', 'ga-disable-G-NM6EZ5Z2CZ'];

const STUB = `
  window.__gtmStubRuns = (window.__gtmStubRuns || 0) + 1;
  window.__gtmSnapshot = Array.from(window.dataLayer || []).map(function (e) {
    return Object.prototype.toString.call(e) === '[object Arguments]'
      ? { args: Array.prototype.slice.call(e) } : e;
  });
`;

const results = [];
async function scenario(name, fn) {
  try {
    await fn();
    results.push({ name, ok: true });
    console.log(`  ok   ${name}`);
  } catch (error) {
    results.push({ name, ok: false, error });
    console.log(`  FAIL ${name}\n       ${String(error.message).split('\n')[0]}`);
  }
}

async function waitForServer() {
  for (let i = 0; i < 90; i++) {
    try {
      if ((await fetch(`http://127.0.0.1:${PORT}/tr`)).status === 200) return;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error('next start did not become ready');
}

const server = spawn('npx', ['next', 'start', '-p', String(PORT)], { shell: true, stdio: 'ignore' });
const browser = await chromium.launch({ args: [`--host-resolver-rules=MAP ${HOST} 127.0.0.1`] });

/** New isolated context; optional pre-seeded consent (applied once per tab). */
async function open({ consent, cookies = [] } = {}) {
  const context = await browser.newContext();
  const log = { gtm: [], blocked: [] };
  await context.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (url.hostname === HOST) return route.continue();
    if (url.hostname === 'www.googletagmanager.com' && url.pathname === '/gtm.js') {
      log.gtm.push(url.href);
      return route.fulfill({ contentType: 'application/javascript', body: STUB });
    }
    log.blocked.push(url.hostname);
    return route.abort();
  });
  await context.addInitScript((c) => {
    try {
      sessionStorage.setItem('arilla-brand-intro:v1', '1'); // skip intro animation
      if (c && !sessionStorage.getItem('__seeded')) {
        localStorage.setItem(
          'cookie-consent',
          JSON.stringify({
            hasDecided: true,
            categories: { required: true, functional: false, analytics: false, marketing: false, ...c },
            savedAt: Date.now(),
            version: 3,
          }),
        );
        sessionStorage.setItem('__seeded', '1');
      }
    } catch {
      /* storage unavailable */
    }
  }, consent ?? null);
  if (cookies.length) await context.addCookies(cookies);
  const page = await context.newPage();
  return { context, page, log };
}

const snapshot = (page) => page.evaluate(() => window.__gtmSnapshot);
const layer = (page) =>
  page.evaluate(() =>
    Array.from(window.dataLayer || []).map((e) =>
      Object.prototype.toString.call(e) === '[object Arguments]' ? { args: Array.prototype.slice.call(e) } : e,
    ),
  );
const events = (l, name) => l.filter((e) => e.event === name);
const waitGtm = (page, runs = 1) => page.waitForFunction((n) => window.__gtmStubRuns === n, runs);
// Returns the shared value of both flags, or 'MIXED' if the two IDs ever disagree.
const flag = async (page) => {
  const values = await page.evaluate((keys) => keys.map((k) => window[k]), GA4_FLAGS);
  return values.every((v) => v === values[0]) ? values[0] : `MIXED:${JSON.stringify(values)}`;
};
const settle = (page) => page.waitForTimeout(1500);

async function setPreference(page, switchName, on) {
  await page.getByRole('button', { name: 'Çerez Tercihleri' }).click();
  const sw = page.getByRole('switch', { name: switchName });
  if ((await sw.getAttribute('aria-checked')) !== String(on)) await sw.click();
  await page.getByRole('button', { name: 'Tercihleri Kaydet' }).click();
}

try {
  await waitForServer();
  console.log('Consent -> GTM (isolated browser, stub gtm.js)');

  await scenario('first visit + reject: gtm.js never requested, nothing on the dataLayer', async () => {
    const { context, page, log } = await open();
    await page.goto(`${BASE}/tr`);
    await page.locator('[aria-label="Çerez bildirimi"]').waitFor();
    await page.getByRole('button', { name: 'Tümünü Reddet' }).click();
    await settle(page);
    assert.equal(log.gtm.length, 0);
    assert.equal(await page.evaluate(() => typeof window.dataLayer), 'undefined');
    assert.equal(await flag(page), undefined);
    await context.close();
  });

  await scenario('first visit + accept all: default(denied) -> update(granted) -> gtm.js, same page', async () => {
    const { context, page, log } = await open();
    await page.goto(`${BASE}/tr`);
    await page.locator('[aria-label="Çerez bildirimi"]').waitFor();
    await page.getByRole('button', { name: 'Tümünü Kabul Et' }).first().click();
    await waitGtm(page);
    assert.equal(log.gtm.length, 1);
    const snap = await snapshot(page);
    assert.deepEqual(snap[0].args.slice(0, 2), ['consent', 'default']);
    assert.equal(snap[0].args[2].analytics_storage, 'denied');
    assert.equal(snap[0].args[2].ad_storage, 'denied');
    assert.deepEqual(snap[1].args.slice(0, 2), ['consent', 'update']);
    assert.equal(snap[1].args[2].analytics_storage, 'granted');
    assert.equal(snap[1].args[2].ad_user_data, 'granted');
    assert.equal(snap[1].args[2].ad_personalization, 'granted');
    assert.equal(snap[2].event, 'gtm.js');
    assert.equal(await flag(page), false);
    // first view is the Google tag's job: no extra trigger events yet
    const l = await layer(page);
    assert.equal(events(l, 'cookie_consent_update').length, 0);
    assert.equal(events(l, 'virtual_page_view').length, 0);
    await context.close();
  });

  await scenario('stored analytics-only consent: loads with analytics granted, ads denied, GA4 enabled', async () => {
    const { context, page } = await open({ consent: { analytics: true } });
    await page.goto(`${BASE}/tr`);
    await waitGtm(page);
    const upd = (await snapshot(page))[1].args[2];
    assert.equal(upd.analytics_storage, 'granted');
    assert.equal(upd.ad_storage, 'denied');
    assert.equal(await flag(page), false);
    await context.close();
  });

  await scenario('stored marketing-only consent: analytics denied and GA4 disabled by flag', async () => {
    const { context, page } = await open({ consent: { marketing: true } });
    await page.goto(`${BASE}/tr`);
    await waitGtm(page);
    const upd = (await snapshot(page))[1].args[2];
    assert.equal(upd.analytics_storage, 'denied');
    assert.equal(upd.ad_storage, 'granted');
    assert.equal(await flag(page), true);
    await context.close();
  });

  await scenario('late analytics grant (marketing already on): update, then exactly one cookie_consent_update, no reload', async () => {
    const { context, page } = await open({ consent: { marketing: true } });
    await page.goto(`${BASE}/tr`);
    await waitGtm(page);
    await page.evaluate(() => (window.__marker = 1));
    await setPreference(page, 'Analitik Çerezler', true);
    await page.waitForFunction(() => (window.dataLayer || []).some((e) => e && e.event === 'cookie_consent_update'));
    const l = await layer(page);
    const updIdx = l.findLastIndex((e) => e.args && e.args[1] === 'update');
    const evIdx = l.findIndex((e) => e.event === 'cookie_consent_update');
    assert.ok(updIdx !== -1 && updIdx < evIdx, 'consent update must precede cookie_consent_update');
    assert.equal(l[updIdx].args[2].analytics_storage, 'granted');
    assert.equal(events(l, 'cookie_consent_update').length, 1);
    assert.equal(await flag(page), false);
    assert.equal(await page.evaluate(() => window.__marker), 1, 'page must not reload on a grant');
    await context.close();
  });

  await scenario('late marketing grant (analytics already on): no cookie_consent_update, marketing_consent_granted instead', async () => {
    const { context, page } = await open({ consent: { analytics: true } });
    await page.goto(`${BASE}/tr`);
    await waitGtm(page);
    await setPreference(page, 'Pazarlama Çerezleri', true);
    await page.waitForFunction(() => (window.dataLayer || []).some((e) => e && e.event === 'marketing_consent_granted'));
    const l = await layer(page);
    assert.equal(events(l, 'cookie_consent_update').length, 0);
    assert.equal(events(l, 'marketing_consent_granted').length, 1);
    await context.close();
  });

  await scenario('withdrawing analytics: page reloads, GTM stays for marketing, GA4 disabled, _ga removed', async () => {
    const { context, page } = await open({
      consent: { analytics: true, marketing: true },
      cookies: [
        { name: '_ga', value: 'GA1.1.1.1', domain: HOST, path: '/' },
        { name: '_gcl_au', value: '1.1.1.1', domain: HOST, path: '/' },
      ],
    });
    await page.goto(`${BASE}/tr`);
    await waitGtm(page);
    await page.evaluate(() => (window.__marker = 1));
    await setPreference(page, 'Analitik Çerezler', false);
    await page.waitForFunction(() => window.__marker === undefined); // reloaded
    await waitGtm(page);
    const upd = (await snapshot(page))[1].args[2];
    assert.equal(upd.analytics_storage, 'denied');
    assert.equal(upd.ad_storage, 'granted');
    assert.equal(await flag(page), true);
    const names = (await context.cookies()).map((c) => c.name);
    assert.ok(!names.includes('_ga'), '_ga must be removed');
    assert.ok(names.includes('_gcl_au'), '_gcl_au must stay (marketing still granted)');
    await context.close();
  });

  await scenario('withdrawing everything: reload and gtm.js is not requested again', async () => {
    const { context, page, log } = await open({ consent: { analytics: true } });
    await page.goto(`${BASE}/tr`);
    await waitGtm(page);
    await page.evaluate(() => (window.__marker = 1));
    await setPreference(page, 'Analitik Çerezler', false);
    await page.waitForFunction(() => window.__marker === undefined);
    await settle(page);
    assert.equal(log.gtm.length, 1, 'only the original load');
    assert.equal(await page.evaluate(() => typeof window.dataLayer), 'undefined');
    await context.close();
  });

  await scenario('App Router navigation: first view silent, then exactly one virtual_page_view per route', async () => {
    const { context, page } = await open({ consent: { analytics: true } });
    await page.goto(`${BASE}/tr`);
    await waitGtm(page);
    await page.evaluate(() => (window.__marker = 1));
    assert.equal(events(await layer(page), 'virtual_page_view').length, 0, 'no virtual view on first load');

    await page.locator('footer a[href="/tr/kurumsal/hakkimizda"]').first().click();
    await page.waitForURL('**/tr/kurumsal/hakkimizda');
    await page.waitForFunction(() => (window.dataLayer || []).some((e) => e && e.event === 'virtual_page_view'));
    await settle(page);
    let views = events(await layer(page), 'virtual_page_view');
    assert.equal(views.length, 1);
    assert.equal(views[0].page_path, '/tr/kurumsal/hakkimizda');
    assert.equal(views[0].page_referrer, `${BASE}/tr`);
    assert.ok(views[0].page_title && views[0].page_title !== 'undefined');
    assert.equal(views[0].page_title, await page.title(), 'title must be the new route title');
    assert.equal(await page.evaluate(() => window.__marker), 1, 'navigation must stay client-side');

    await page.goBack();
    await page.waitForURL(`${BASE}/tr`);
    await settle(page);
    views = events(await layer(page), 'virtual_page_view');
    assert.equal(views.length, 2);
    assert.equal(views[1].page_path, '/tr');
    await context.close();
  });

  await scenario('navigating before consent, then granting: no stale virtual_page_view', async () => {
    const { context, page } = await open();
    await page.goto(`${BASE}/tr`);
    await page.locator('[aria-label="Çerez bildirimi"]').waitFor();
    await page.locator('footer a[href="/tr/kurumsal/hakkimizda"]').first().click();
    await page.waitForURL('**/tr/kurumsal/hakkimizda');
    await page.getByRole('button', { name: 'Tümünü Kabul Et' }).first().click();
    await waitGtm(page);
    await settle(page);
    assert.equal(events(await layer(page), 'virtual_page_view').length, 0);
    await context.close();
  });

  await scenario('both consents granted: gtm.js requested exactly once (stubbed, nothing leaves the machine)', async () => {
    const { context, page, log } = await open({ consent: { analytics: true, marketing: true } });
    await page.goto(`${BASE}/tr`);
    await waitGtm(page);
    await settle(page);
    assert.deepEqual(log.gtm.length, 1);
    await context.close();
  });

  await scenario('withdrawing analytics in one tab reloads the other open tab and disables GA4 there', async () => {
    const { context, page } = await open({ consent: { analytics: true, marketing: true } });
    const other = await context.newPage();
    await page.goto(`${BASE}/tr`);
    await waitGtm(page);
    await other.goto(`${BASE}/tr`);
    await waitGtm(other);
    await other.evaluate(() => (window.__marker = 1));
    assert.equal(await flag(other), false, 'GA4 enabled before the withdrawal');
    await setPreference(page, 'Analitik Çerezler', false);
    await other.waitForFunction(() => window.__marker === undefined); // other tab reloaded
    await waitGtm(other);
    assert.equal(await flag(other), true, 'GA4 must be disabled in the other tab');
    await context.close();
  });

  // --- generate_lead (contact form) -------------------------------------------------------
  // /api/contact is answered by the test itself: nothing is written to the database and no
  // e-mail can be triggered. Only the page's own behaviour is under test.
  const CONTACT_URL = `${BASE}/tr/kurumsal/iletisim`;
  const PII = { fullName: 'Test Kisi', email: 'test.kisi@example.com', subject: 'Test konusu', message: 'Bu bir test mesajidir, gercek degildir.' };
  const FORM = 'form:has(input[name="fullName"])';

  async function fillContact(page) {
    await page.locator('input[name="fullName"]').fill(PII.fullName);
    await page.locator('input[name="email"]').first().fill(PII.email);
    await page.locator('input[name="subject"]').fill(PII.subject);
    await page.locator('textarea[name="message"]').fill(PII.message);
  }

  async function contactPage(consent, respond) {
    const t = await open({ consent });
    t.requests = [];
    await t.page.route('**/api/contact', async (route) => {
      t.requests.push(route.request().postDataJSON());
      await respond(route);
    });
    await t.page.goto(CONTACT_URL);
    if (consent) await waitGtm(t.page);
    else await t.page.locator('[aria-label="Çerez bildirimi"]').waitFor();
    return t;
  }

  const ok200 = (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
  const leads = async (page) => events(await layer(page), 'generate_lead');

  await scenario('contact success with analytics consent: exactly one generate_lead, no personal data', async () => {
    const { context, page, requests } = await contactPage({ analytics: true }, ok200);
    await fillContact(page);
    await page.locator(`${FORM} button[type="submit"]`).click();
    await page.waitForFunction(() => (window.dataLayer || []).some((e) => e && e.event === 'generate_lead'));
    await settle(page);
    const found = await leads(page);
    assert.equal(requests.length, 1);
    assert.equal(found.length, 1);
    assert.equal(found[0].form_id, 'contact');
    assert.ok(typeof found[0].event_id === 'string' && found[0].event_id.length > 8);
    assert.deepEqual(Object.keys(found[0]).sort(), ['event', 'event_id', 'form_id']);
    const serialised = JSON.stringify(await layer(page));
    for (const value of Object.values(PII)) assert.ok(!serialised.includes(value), `dataLayer must not contain "${value}"`);
    await context.close();
  });

  await scenario('contact success with marketing-only consent still pushes the event (GTM decides per tag)', async () => {
    const { context, page } = await contactPage({ marketing: true }, ok200);
    await fillContact(page);
    await page.locator(`${FORM} button[type="submit"]`).click();
    await page.waitForFunction(() => (window.dataLayer || []).some((e) => e && e.event === 'generate_lead'));
    assert.equal((await leads(page)).length, 1);
    await context.close();
  });

  await scenario('contact success after rejecting cookies: no generate_lead and no dataLayer at all', async () => {
    const { context, page, log, requests } = await contactPage(undefined, ok200);
    await page.getByRole('button', { name: 'Tümünü Reddet' }).click();
    await settle(page);
    await fillContact(page);
    await page.locator(`${FORM} button[type="submit"]`).click();
    await page.waitForTimeout(1200);
    assert.equal(requests.length, 1, 'the form itself must still work');
    assert.equal(log.gtm.length, 0);
    assert.equal(await page.evaluate(() => typeof window.dataLayer), 'undefined');
    await context.close();
  });

  await scenario('contact server error (500): no generate_lead', async () => {
    const { context, page, requests } = await contactPage({ analytics: true }, (route) =>
      route.fulfill({ status: 500, contentType: 'application/json', body: '{"error":"Sunucu hatası"}' }),
    );
    await fillContact(page);
    await page.locator(`${FORM} button[type="submit"]`).click();
    await page.waitForTimeout(1200);
    assert.equal(requests.length, 1);
    assert.equal((await leads(page)).length, 0);
    await context.close();
  });

  await scenario('contact HTTP 200 without { ok: true } (error body / HTML): no generate_lead', async () => {
    for (const body of ['{"error":"x"}', '<html>proxy page</html>', '{"ok":false}']) {
      const { context, page } = await contactPage({ analytics: true }, (route) =>
        route.fulfill({ status: 200, contentType: 'text/plain', body }),
      );
      await fillContact(page);
      await page.locator(`${FORM} button[type="submit"]`).click();
      await page.waitForTimeout(1000);
      assert.equal((await leads(page)).length, 0, `body ${body}`);
      await context.close();
    }
  });

  await scenario('contact: pressing submit on an invalid form sends nothing and records nothing', async () => {
    const { context, page, requests } = await contactPage({ analytics: true }, ok200);
    await page.locator(`${FORM} button[type="submit"]`).click();
    await page.waitForTimeout(1000);
    assert.equal(requests.length, 0);
    assert.equal((await leads(page)).length, 0);
    await context.close();
  });

  await scenario('contact: double click on submit sends one request and one generate_lead', async () => {
    const { context, page, requests } = await contactPage({ analytics: true }, async (route) => {
      await new Promise((r) => setTimeout(r, 600));
      await ok200(route);
    });
    await fillContact(page);
    await page.locator(`${FORM} button[type="submit"]`).dblclick();
    await page.waitForFunction(() => (window.dataLayer || []).some((e) => e && e.event === 'generate_lead'));
    await settle(page);
    assert.equal(requests.length, 1);
    assert.equal((await leads(page)).length, 1);
    await context.close();
  });
} finally {
  await browser.close();
  try {
    execSync(`taskkill /pid ${server.pid} /T /F`, { stdio: 'ignore' });
  } catch {
    server.kill();
  }
}

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
