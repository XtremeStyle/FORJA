import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { chromium } from 'playwright-core';

const origin = process.env.FORJA_BROWSER_URL || 'http://localhost:4200';
const browser = await chromium.launch({
  executablePath: '/usr/bin/chromium',
  headless: true,
  args: ['--use-gl=angle', '--use-angle=' + (process.env.FORJA_BROWSER_ANGLE || 'swiftshader'), '--enable-unsafe-swiftshader'],
});

try {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  const handle = 'Story' + randomUUID().replaceAll('-', '').slice(0, 12);
  const password = 'Story-' + randomUUID();
  const post = (path, data) => context.request.post(origin + path, {
    data,
    headers: { Origin: origin, 'X-Forja-Client': '1' },
  });
  assert.equal((await post('/api/auth/register', { handle, password, email: handle + '@example.invalid' })).status(), 201);
  assert.equal((await post('/api/auth/login', { identifier: handle, password })).status(), 200);
  const profile = await context.request.get(origin + '/api/story');
  assert.equal(profile.status(), 200);
  const { pilot } = await profile.json();
  for (let chapter = 1; chapter <= 5; chapter++) {
    assert.equal((await post('/api/story', { chapter: String(chapter), expectedPilot: pilot })).status(), 200);
  }
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));

  for (const [choice, rival] of [['pact-decline', 'ATLAS'], ['pact-sign', 'SOMBRA DE LA FUNDICIÓN']]) {
    await page.goto(origin + '/arena/index.html');
    await page.locator('[data-mode=campaign]').click();
    try {
      await page.waitForFunction(() => document.querySelector('#cup-plan').textContent.includes('5/6'));
    } catch (error) {
      const state = await page.evaluate(() => [document.querySelector('#cup-plan')?.textContent, document.querySelector('#story-status')?.textContent]);
      throw new Error(JSON.stringify({state, errors}), {cause: error});
    }
    await page.locator('#start').click();
    await page.locator(`[data-command=${choice}]`).click();
    await page.locator('#battle').waitFor({ state: 'visible' });
    await page.waitForFunction(name => document.querySelector('#p2-hud [data-name]').textContent === name, rival);
  }
  assert.deepEqual(errors, []);
  console.log('PASS | campaign resumes at chapter six and both contract choices lead to the correct rival');
} finally {
  await browser.close();
}
