import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { contextOptions, launchBrowser, origin } from './browser-target.mjs';

const browser = await launchBrowser();
const evidence = process.env.FORJA_BROWSER_EVIDENCE_DIR;
if (evidence) mkdirSync(evidence, { recursive: true });

try {
  const context = await browser.newContext({ ...contextOptions, reducedMotion: 'reduce' });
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
    await page.goto(origin + '/arena/index.html?mode=campaign');
    await page.locator('[data-mode=campaign][aria-pressed=true]').waitFor();
    try {
      await page.waitForFunction(() => document.querySelector('#cup-plan').textContent.includes('5/6'));
    } catch (error) {
      const state = await page.evaluate(() => [document.querySelector('#cup-plan')?.textContent, document.querySelector('#story-status')?.textContent]);
      throw new Error(JSON.stringify({state, errors}), {cause: error});
    }
    await page.locator('#start').click();
    await page.locator(`[data-command=${choice}]`).click();
    if (choice === 'pact-sign') {
      const trial = page.locator('[data-trial]');
      await trial.waitFor();
      const desktop = page.viewportSize();
      await page.setViewportSize({ width: 390, height: 844 });
      assert.ok(await trial.evaluate(node => node.scrollWidth <= node.clientWidth + 1));
      await page.setViewportSize(desktop);
      await trial.getByRole('button', { name: 'Leer un relé' }).click();
      assert.match(await trial.locator('[data-relay]').textContent(), /Lectura del relé/);
      assert.equal(await trial.getByRole('button', { name: 'Leer un relé' }).isDisabled(), true);
      for (let turn = 0; turn < 6 && await trial.locator('[data-route=rival]').isVisible(); turn++) {
        await trial.locator('[data-route=rival]').click();
      }
      await trial.locator('[data-continue]').waitFor();
      if (evidence) await page.screenshot({ path: evidence + '/mesa-reles.png' });
      await trial.locator('[data-continue]').click();
    }
    await page.locator('#battle').waitFor({ state: 'visible' });
    await page.waitForFunction(name => document.querySelector('#p2-hud [data-name]').textContent === name, rival);
  }
  assert.deepEqual(errors, []);
  console.log('PASS | campaign resumes at chapter six and both contract choices lead to the correct rival after the optional relay trial');
} finally {
  await browser.close();
}
