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
  assert.equal((await post('/api/auth/login', { identifier: handle + '@example.invalid', password })).status(), 200);
  const profile = await context.request.get(origin + '/api/story');
  assert.equal(profile.status(), 200);
  const { pilot } = await profile.json();
  for (let chapter = 1; chapter <= 5; chapter++) {
    assert.equal((await post('/api/story', { chapter: String(chapter), expectedPilot: pilot })).status(), 200);
  }
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));

  for (const [choice, rival] of [['pact-decline', 'ATLAS'], ['pact-sign', 'LUCIFER / FUNDICIÓN IX']]) {
    await page.goto(origin + '/arena/index.html?mode=campaign');
    await page.locator('[data-mode=campaign][aria-pressed=true]').waitFor();
    try {
      await page.waitForFunction(() => document.querySelector('#cup-plan').textContent.includes('5/6'));
    } catch (error) {
      const state = await page.evaluate(() => [document.querySelector('#cup-plan')?.textContent, document.querySelector('#story-status')?.textContent]);
      throw new Error(JSON.stringify({state, errors}), {cause: error});
    }
    if (choice === 'pact-sign') {
      await page.locator('.service-terminal summary').click();
      await page.locator('#service-phrase').fill('GHOST');
      await page.locator('#service-code button').click();
    }
    await page.locator('#start').click();
    if (choice === 'pact-decline') assert.equal(await page.locator('[data-command=pact-sign]').count(), 0);
    else {
      await page.getByRole('heading', { name: 'Contrato de reencarnación' }).waitFor();
      assert.match(await page.locator('.pact-cover').textContent(), /caja negra/i);
      const size = page.viewportSize();
      await page.setViewportSize({ width: 390, height: 720 });
      const action = await page.locator('[data-command=pact-sign]').boundingBox();
      assert.ok(action.y >= 0 && action.y + action.height <= 720, 'signature remains visible on a short phone');
      await page.setViewportSize(size);
      const recording = await (await context.request.get(origin + '/assets/vendor/contract-recording.json')).json();
      if (recording.included) await page.waitForFunction(() => performance.getEntriesByType('resource').some(entry =>
        new URL(entry.name).pathname === '/assets/pact-score.mp3'));

      if (evidence) await page.screenshot({ path: evidence + '/contrato-ix.png' });
    }
    await page.locator(`[data-command=${choice}]`).click();
    if (choice === 'pact-sign') {
      const ceremony = page.locator('[data-ceremony]');
      await ceremony.waitFor();
      assert.equal(await ceremony.locator('[data-sign]').isDisabled(), true);
      await ceremony.locator('[data-signature-text]').fill('Piloto de prueba');
      await ceremony.locator('[data-sign]').click();
      await ceremony.locator('[data-stamp]').click();
      assert.equal(await ceremony.locator('.wax-seal-mark').textContent(), 'Ⅸ');
      await ceremony.locator('[data-continue]').click();
      const trial = page.locator('[data-trial]');
      await trial.waitFor();
      const desktop = page.viewportSize();
      await page.setViewportSize({ width: 390, height: 720 });
      assert.ok(await trial.evaluate(node => node.scrollWidth <= node.clientWidth + 1));
      await page.setViewportSize(desktop);
      await trial.locator('[data-scan]').click();
      assert.match(await trial.locator('[data-relay]').textContent(), /Lectura del relé/);
      for (let turn = 0; turn < 6; turn++) {
        const result = trial.locator('[data-continue]:visible');
        const send = trial.locator('[data-route=rival]:enabled:visible');
        await result.or(send).first().waitFor();
        if (await result.isVisible()) break;
        await send.click();
      }
      if (evidence) await page.screenshot({ path: evidence + '/mesa-reles.png' });
      await trial.locator('[data-continue]').click();
    }
    await page.locator('#battle').waitFor({ state: 'visible' });
    await page.waitForFunction(name => document.querySelector('#p2-hud [data-name]').textContent === name, rival);
    if (choice === 'pact-sign') {
      await page.waitForFunction(() => {
        const marker = document.querySelector('#radar-b');
        const x = Number(marker.getAttribute('cx'));
        const y = Number(marker.getAttribute('cy'));
        return x > 0 && y > 0 && Math.hypot(x - 167, y - 89) > 5;
      });
      await page.evaluate(async () => {
        const { audioSession } = await import('/assets/audio-session.js');
        window.readBossAudio = audioSession.diagnostics;
      });
      await page.waitForFunction(() => window.readBossAudio().track === 'boss');
    }
  }
  assert.deepEqual(errors, []);
  console.log('PASS | campaign resumes at chapter six and both contract choices lead to the correct rival after the optional signing and seal ceremony');
} finally {
  await browser.close();
}
