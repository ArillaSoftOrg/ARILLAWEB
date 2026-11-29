/**
 * Real-browser check of the form anti-spam fields (client side), fully isolated.
 *
 * Isolation: every request that is not the local `next start` server is aborted, and every
 * /api/* form endpoint is answered by this test. Nothing is written to the database, no mail
 * can be triggered and no real customer is contacted.
 *
 * Prerequisite: `npm run build`. Run: `npm run test:forms:e2e`.
 */
import assert from 'node:assert/strict';
import { spawn, execSync } from 'node:child_process';
import { chromium } from 'playwright';

const PORT = 3114;
const BASE = `http://localhost:${PORT}`;
const HONEYPOT = 'website_url';
const TIMING = 'form_started_at';

const results = [];
async function scenario(name, fn) {
  try {
    await fn();
    results.push({ name, ok: true });
    console.log(`  ok   ${name}`);
  } catch (error) {
    results.push({ name, ok: false });
    console.log(`  FAIL ${name}\n       ${String(error.message).split('\n')[0]}`);
  }
}

async function waitForServer() {
  for (let i = 0; i < 90; i++) {
    try {
      if ((await fetch(`${BASE}/tr`)).status === 200) return;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error('next start did not become ready');
}

const server = spawn('npx', ['next', 'start', '-p', String(PORT)], { shell: true, stdio: 'ignore' });
const browser = await chromium.launch();

async function open(path) {
  const context = await browser.newContext();
  const apiCalls = [];
  await context.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (url.pathname.startsWith('/api/')) {
      apiCalls.push({ path: url.pathname, body: route.request().postDataJSON() });
      return route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
    }
    if (url.hostname === 'localhost') return route.continue();
    return route.abort();
  });
  await context.addInitScript(() => {
    try {
      sessionStorage.setItem('arilla-brand-intro:v1', '1');
      localStorage.setItem(
        'cookie-consent',
        JSON.stringify({
          hasDecided: true,
          categories: { required: true, functional: false, analytics: false, marketing: false },
          savedAt: Date.now(),
          version: 5,
        }),
      );
    } catch {
      /* storage unavailable */
    }
  });
  const page = await context.newPage();
  await page.goto(`${BASE}${path}`);
  return { context, page, apiCalls };
}

function assertTrapFields(body, label) {
  assert.ok(body, `${label}: request body`);
  assert.equal(body[HONEYPOT], '', `${label}: honeypot must be sent empty`);
  assert.equal(typeof body[TIMING], 'number', `${label}: timing must be a number`);
  const age = Date.now() - body[TIMING];
  assert.ok(age >= 0 && age < 120_000, `${label}: timing must be the render time (age ${age}ms)`);
}

try {
  await waitForServer();
  console.log('Form anti-spam fields (isolated browser, API mocked)');

  for (const path of ['/tr/kurumsal/iletisim', '/tr/teklif-al', '/tr/kurumsal/kariyer', '/tr/randevual']) {
    await scenario(`${path}: a honeypot exists, is off-screen, hidden from assistive tech and not focusable`, async () => {
      const { context, page } = await open(path);
      const input = page.locator(`input[name="${HONEYPOT}"]`).first();
      await input.waitFor({ state: 'attached' });
      assert.equal(await input.getAttribute('tabindex'), '-1');
      assert.equal(await input.getAttribute('autocomplete'), 'off');
      const wrapperHidden = await input.evaluate((el) => el.closest('[aria-hidden="true"]') !== null);
      assert.ok(wrapperHidden, 'honeypot wrapper must be aria-hidden');
      const box = await input.boundingBox();
      assert.ok(box && box.x < -1000, 'honeypot must sit far off-screen');
      // Tabbing through the whole page never lands on it.
      for (let i = 0; i < 60; i++) {
        await page.keyboard.press('Tab');
        const focused = await page.evaluate(() => document.activeElement && document.activeElement.getAttribute('name'));
        assert.notEqual(focused, HONEYPOT, 'keyboard focus must never reach the honeypot');
      }
      await context.close();
    });
  }

  await scenario('contact form sends an empty honeypot and its render time', async () => {
    const { context, page, apiCalls } = await open('/tr/kurumsal/iletisim');
    await page.locator('input[name="fullName"]').fill('Test Kisi');
    await page.locator('input[name="email"]').first().fill('test.kisi@example.com');
    await page.locator('input[name="subject"]').fill('Test konusu');
    await page.locator('textarea[name="message"]').fill('Bu bir test mesajidir, gercek degildir.');
    await page.locator('form:has(input[name="fullName"]) button[type="submit"]').click();
    await page.waitForFunction(() => true);
    await page.waitForTimeout(800);
    const call = apiCalls.find((c) => c.path === '/api/contact');
    assert.ok(call, 'contact request must be sent');
    assertTrapFields(call.body, 'contact');
    assert.equal(call.body.email, 'test.kisi@example.com');
    await context.close();
  });

  await scenario('career application sends the anti-spam fields', async () => {
    const { context, page, apiCalls } = await open('/tr/kurumsal/kariyer');
    await page.locator('#career-name').fill('Test Aday');
    await page.locator('#career-email').fill('aday@example.com');
    await page.locator('#career-note').fill('Bu bir test basvurusudur, gercek degildir.');
    await page.locator('form:has(#career-name) button[type="submit"]').click();
    await page.waitForTimeout(800);
    const call = apiCalls.find((c) => c.path === '/api/contact');
    assert.ok(call, 'career request must be sent');
    assertTrapFields(call.body, 'career');
    assert.ok(String(call.body.subject).startsWith('Kariyer Başvurusu'));
    await context.close();
  });

  await scenario('newsletter sends the anti-spam fields', async () => {
    // /tr/teklif-al is a lean landing page (no newsletter block); use a page that has one.
    const { context, page, apiCalls } = await open('/tr/hizmetler');
    const form = page.locator('form:has(#newsletter-email)');
    await form.locator('#newsletter-email').fill('abone@example.com');
    await form.locator('button[type="submit"]').click();
    await page.waitForTimeout(800);
    const call = apiCalls.find((c) => c.path === '/api/newsletter');
    assert.ok(call, 'newsletter request must be sent');
    assertTrapFields(call.body, 'newsletter');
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
