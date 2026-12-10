import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { contextOptions, launchBrowser, origin } from './browser-target.mjs';

const evidence = process.env.FORJA_BROWSER_EVIDENCE_DIR;
const browser = await launchBrowser();

const post = (context, path, data) => context.request.post(origin + path, {
  data,
  headers: { Origin: origin, 'X-Forja-Client': '1' },
});

async function pilot(options = {}) {
  const context = await browser.newContext({ ...contextOptions, ...options });
  const handle = 'Duel' + randomUUID().replaceAll('-', '').slice(0, 12);
  const password = 'Duel-' + randomUUID();
  assert.equal((await post(context, '/api/auth/register', {
    handle, password, email: handle + '@example.invalid',
  })).status(), 201);
  assert.equal((await post(context, '/api/auth/login', { identifier: handle + '@example.invalid', password })).status(), 200);
  return context;
}

async function waitFor(condition) {
  const deadline = performance.now() + 15_000;
  while (!condition()) {
    if (performance.now() > deadline) throw new Error('Timed out waiting for server state');
    await new Promise(resolve => setTimeout(resolve, 100));
  }
}

const errors = [];

async function open(context) {
  const page = await context.newPage();
  const status = { current: null, transport: [] };
  page.on('pageerror', error => errors.push(error.message));
  page.on('websocket', socket => {
    socket.on('socketerror', error => status.transport.push(error));
    socket.on('framereceived', ({ payload }) => { status.current = JSON.parse(String(payload)); });
  });
  await page.goto(origin + '/online/index.html');
  await page.waitForFunction(() => typeof document.querySelector('#join')?.onsubmit === 'function');
  return { page, status };
}

async function enter(page, code) {
  await page.locator('#code').fill(code);
  await page.getByRole('button', { name: 'Entrar' }).click();
}

try {
  const guest = await browser.newContext(contextOptions);
  assert.equal((await post(guest, '/api/duel/create', {})).status(), 401);
  const first = await pilot({ viewport: { width: 1100, height: 760 } });
  const second = await pilot({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const other = await pilot();
  const a = await open(first);
  const b = await open(second);
  await a.page.getByRole('button', { name: 'Crear sala' }).click();
  await a.page.locator('#room-code').waitFor({ state: 'visible' });
  const code = await a.page.locator('#room-code').textContent();
  assert.match(code, /^[A-F0-9]{8}$/);
  await enter(b.page, code);
  try {
    await waitFor(() => a.status.current?.status === 'playing' && b.status.current?.status === 'playing');
  } catch (error) {
    const indicators = await Promise.all([a.page, b.page].map(page => page.evaluate(() => document.querySelector('#status')?.textContent ?? location.href)));
    throw new Error(JSON.stringify({ indicators, a: a.status, b: b.status, errors }), { cause: error });
  }
  assert.equal((await post(other, '/api/duel/join', { code })).status(), 409);
  const startA = a.status.current.first.x;
  const startB = b.status.current.second.x;
  await a.page.keyboard.down('KeyD');
  await waitFor(() => a.status.current.first.x > startA);
  await a.page.keyboard.up('KeyD');
  const touch = await b.page.context().newCDPSession(b.page);
  await b.page.locator('[data-key=KeyA]').scrollIntoViewIfNeeded();
  const button = await b.page.locator('[data-key=KeyA]').boundingBox();
  await touch.send('Input.dispatchTouchEvent', {
    type: 'touchStart', touchPoints: [{ x: button.x + button.width / 2, y: button.y + button.height / 2, id: 1 }],
  });
  await waitFor(() => a.status.current.first.x > startA && b.status.current.second.x < startB);
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  assert.equal(await a.page.locator('#field').isVisible(), true);
  assert.equal(await b.page.locator('#field').isVisible(), true);
  if (evidence) {
    mkdirSync(evidence, { recursive: true });
    await a.page.screenshot({ path: evidence + '/duelo-escritorio.png' });
    await b.page.screenshot({ path: evidence + '/duelo-movil.png', fullPage: true });
  }
  // Drive the cached-page lifecycle explicitly, since open sockets may disable
  // BFCache on a particular browser. The duel and its reconnect still use real WebSockets.
  await b.page.evaluate(() => dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })));
  await waitFor(() => a.status.current?.status === 'reconnecting');
  b.status.current = null;
  await b.page.evaluate(() => dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
  await waitFor(() => a.status.current?.status === 'playing' && b.status.current?.status === 'playing');
  await b.page.locator('#field[data-renderer]').waitFor();

  await b.page.close();
  await waitFor(() => a.status.current?.status === 'reconnecting');
  const reconnected = await open(second);
  await enter(reconnected.page, code);
  await waitFor(() => reconnected.status.current?.status === 'playing');
  assert.ok(reconnected.status.current.second.x < startB);
  assert.equal((await post(second, '/api/auth/logout', {})).status(), 204);
  await waitFor(() => a.status.current?.status === 'reconnecting');
  assert.deepEqual(errors, []);
  console.log('PASS | guest denied, separate accounts, room limit, authoritative keyboard and touch input, 3D, cached-page return, reconnection and live session revocation');
} finally {
  await browser.close();
}
