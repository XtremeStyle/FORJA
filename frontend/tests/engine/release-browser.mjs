import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { contextOptions, launchBrowser, origin } from './browser-target.mjs';

const browser = await launchBrowser();
const handle = 'Release' + randomUUID().replaceAll('-', '').slice(0, 12);
const email = handle + '@example.invalid';
const password = 'Release-' + randomUUID();
const evidence = process.env.FORJA_BROWSER_EVIDENCE_DIR;
const errors = [];

try {
  const context = await browser.newContext({ ...contextOptions, reducedMotion: 'reduce' });
  const page = await context.newPage();
  const api = context.request;
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error' && /content security policy|violates the following/i.test(message.text())) {
      errors.push(message.text());
    }
  });

  assert.equal((await api.get(origin + '/api/ready')).status(), 200);
  const landing = await page.goto(origin);
  const headers = await landing.allHeaders();
  assert.match(headers['content-security-policy'], /frame-ancestors 'none'/);
  assert.equal(headers['referrer-policy'], 'no-referrer');
  assert.match(headers['strict-transport-security'], /max-age=/);
  const asset = await page.locator('script[src*="main-"]').getAttribute('src');
  assert.ok(asset);
  const cached = await api.get(new URL(asset, origin).href);
  assert.equal(cached.status(), 200);
  assert.match(cached.headers()['cache-control'], /public, max-age=31536000, immutable/);
  assert.equal(cached.headers()['content-encoding'], 'gzip');
  await page.locator('#hero-title').waitFor();
  assert.match(await page.locator('#hero-title').textContent(), /El acero\s*se prueba\./);
  const featured = page.locator('.hero-poster img');
  assert.equal(await featured.getAttribute('src'), '/assets/chassis/stills/atlas.webp');
  await page.waitForFunction(image => image.complete && image.naturalWidth === 1050, await featured.elementHandle());
  assert.match((await api.get(origin + '/assets/chassis/stills/atlas.webp')).headers()['content-type'], /^image\/webp/);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  if (evidence) {
    mkdirSync(evidence, { recursive: true });
    await page.screenshot({ path: join(evidence, 'portada-escritorio.png'), fullPage: true });
  }
  const mobile = await browser.newPage({ ...contextOptions, reducedMotion: 'reduce',
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  try {
    await mobile.goto(origin);
    await mobile.locator('#hero-title').waitFor();
    assert.ok(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    assert.equal(await mobile.locator('#forja-opening').isVisible(), false);
    assert.equal(await mobile.locator('#modos').count(), 0);
    await mobile.getByRole('link', { name: 'Jugar como invitado' }).click();
    await mobile.waitForURL('**/hub');
    await mobile.locator('#league').waitFor();
    assert.equal(await mobile.locator('#league .robot-card').count(), 4);
    if (evidence) {
      await mobile.goto(origin);
      await mobile.locator('#hero-title').waitFor();
      await mobile.screenshot({ path: join(evidence, 'portada-movil.png'), fullPage: true });
    }
  } finally {
    await mobile.close();
  }
  console.log('PASS | responsive portal, static assets, response compression and production headers');

  await page.goto(origin + '/register');
  await page.locator('#handle').fill(handle);
  await page.locator('#email').fill(email);
  await page.locator('#password').fill(password);
  await page.locator('#confirm').fill(password);
  await page.locator('#auth-submit').click();
  await page.waitForURL('**/login?created=1');

  // Hold a real guest response while the same Angular session signs in.
  let releaseGuestResponse;
  let reportGuestStatus;
  const holdGuestResponse = new Promise(resolve => { releaseGuestResponse = resolve; });
  const guestStatus = new Promise(resolve => { reportGuestStatus = resolve; });
  await page.route('**/api/auth/me', async route => {
    const response = await route.fetch();
    reportGuestStatus(response.status());
    await holdGuestResponse;
    await route.fulfill({ response });
  }, { times: 1 });
  await page.getByRole('link', { name: 'Centro de juego' }).click();
  assert.equal(await guestStatus, 401);
  await page.locator('#session-link').click();
  await page.locator('#identifier').fill(handle);
  await page.locator('#password').fill(password);
  await page.locator('#auth-submit').click();
  await page.waitForURL('**/hub');
  await page.waitForFunction(expected => document.getElementById('pilot-name')?.textContent === expected, handle);
  const session = (await context.cookies()).find(cookie => cookie.name === '__Host-forja_session');
  assert.ok(session?.secure && session.httpOnly);
  assert.equal(session.sameSite, 'Lax');
  const oldResponse = page.waitForResponse(response => response.url().endsWith('/api/auth/me') && response.status() === 401);
  releaseGuestResponse();
  await oldResponse;
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  assert.equal(await page.locator('#pilot-name').textContent(), handle);

  await page.reload();
  await page.waitForFunction(expected => document.getElementById('pilot-name')?.textContent === expected, handle);
  const favorite = { chassis: 'brasa', arena: 'foundry', difficulty: 'normal' };
  const loadout = origin + '/api/pilot/loadout';
  const mutation = { Origin: origin, 'X-Forja-Client': '1' };
  assert.equal((await api.post(loadout, { data: favorite, headers: { Origin: origin } })).status(), 403);
  const saved = await api.post(loadout, { data: favorite, headers: mutation });
  assert.equal(saved.status(), 200);
  assert.match(saved.headers()['cache-control'], /no-store/);
  assert.deepEqual(await (await api.get(loadout)).json(), favorite);
  assert.equal((await api.get(origin + '/v3/api-docs')).ok(), false);
  if (evidence) {
    mkdirSync(evidence, { recursive: true });
    await page.screenshot({ path: join(evidence, 'centro-escritorio.png') });
  }

  await page.locator('#session-logout').click();
  await page.waitForURL(origin + '/');
  assert.equal((await api.get(loadout)).status(), 401);
  assert.deepEqual(errors, []);
  console.log('PASS | Angular account creation, login, secure cookie, reload, PostgreSQL persistence and logout');
} finally {
  await browser.close();
}
