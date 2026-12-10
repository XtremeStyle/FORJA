import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { contextOptions, launchBrowser, origin } from './browser-target.mjs';

const browser = await launchBrowser();
const evidence = process.env.FORJA_BROWSER_EVIDENCE_DIR;
try {
  const context = await browser.newContext({ ...contextOptions, reducedMotion: 'reduce' });
  const handle = 'Circuit' + randomUUID().slice(0, 8);
  const password = 'Circuit-' + randomUUID();
  const request = (route, data) => context.request.post(origin + route, {
    headers: { Origin: origin, 'X-Forja-Client': '1' }, data,
  });
  assert.equal((await request('/api/auth/register', { handle, email: handle + '@example.invalid', password })).status(), 201);
  assert.equal((await request('/api/auth/login', { identifier: handle + '@example.invalid', password })).status(), 200);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(origin + '/academy/index.html');
  await page.getByText('Tu progreso se conserva en SQL.').waitFor();
  const add = async (...program) => {
    for (const command of program) await page.locator(`#commands [data-command="${command}"]`).click();
  };
  await add('F', 'F', 'F');
  await page.locator('#step').click();
  assert.match(await page.locator('#board').getAttribute('aria-label'), /fila 4/);
  await page.locator('#step').click();
  await page.locator('#message').getByText(/El bloque 3/).waitFor();
  assert.equal(await page.locator('#sequence .block.active').getAttribute('data-index'), '2');
  if (evidence) await page.screenshot({ path: evidence + '/laboratorio-bloque.png', fullPage: true });
  await page.locator('#challenges [data-challenge=route]').click();
  assert.equal(await page.locator('#challenges [data-challenge=first]').getAttribute('aria-pressed'), 'true');
  const locked = await request('/api/academy/complete', { challenge: 'route', program: 'F' });
  assert.equal(locked.status(), 409);
  assert.equal((await locked.json()).code, 'CHALLENGE_LOCKED');
  assert.equal(await page.locator('#sequence .block').count(), 3);
  await page.reload();
  assert.equal(await page.locator('#sequence .block').count(), 3);
  await page.locator('#clear').click();
  await add('F', 'F', 'R', 'F', 'F', 'L', 'F');
  await page.locator('#run').click();
  await page.locator('#message').getByText(/Circuito verificado/).waitFor();
  const saved = await context.request.get(origin + '/api/academy');
  assert.deepEqual((await saved.json()).completed, ['first']);
  await page.locator('#challenges [data-challenge=route]').click();
  assert.equal(await page.locator('#challenges [data-challenge=route]').getAttribute('aria-pressed'), 'true');
  await page.locator('#challenges [data-challenge=first]').click();
  assert.equal(await page.locator('#sequence .block').count(), 7);
  await page.goto(origin + '/arena/index.html?mode=training');
  await page.locator('.service-terminal summary').click();
  await page.locator('#service-phrase').fill('GHOST');
  await page.locator('#service-code button').click();
  await page.locator('#ghost-practice').click();
  await page.locator('#battle').waitFor();
  await page.waitForFunction(() => document.querySelector('#p2-hud [data-name]').textContent.includes('ECO DE MANTENIMIENTO'));
  for (const letter of 'GHOST') await page.keyboard.press('Key' + letter);
  assert.match(await page.locator('#feed').textContent(), /MODO GHOST ACTIVADO/);
  assert.deepEqual(errors, []);
  console.log('PASS | Academy step debugging and saved drafts, real PostgreSQL progress and GHOST archive and Echo sparring');
} finally {
  await browser.close();
}
