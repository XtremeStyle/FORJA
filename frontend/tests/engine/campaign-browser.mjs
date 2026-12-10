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

  for (const [choice, rival] of [['pact-decline', 'ATLAS'], ['lucifer', 'LUCIFER / FUNDICIÓN IX']]) {
    await page.goto(origin + '/arena/index.html?mode=campaign');
    await page.locator('[data-mode=campaign][aria-pressed=true]').waitFor();
    try {
      await page.waitForFunction(() => document.querySelector('#cup-plan').textContent.includes('5/6'));
    } catch (error) {
      const state = await page.evaluate(() => [document.querySelector('#cup-plan')?.textContent, document.querySelector('#story-status')?.textContent]);
      throw new Error(JSON.stringify({state, errors}), {cause: error});
    }
    if (choice === 'lucifer') {
      await page.locator('.service-terminal summary').click();
      await page.locator('#service-phrase').fill('GHOST');
      await page.locator('#service-code button').click();
    }
    await page.locator('#start').click();
    const stamp = page.locator('[data-stamp]');
    if (choice === 'pact-decline') {
      assert.equal(await stamp.count(), 0);
      await page.locator('[data-command=pact-decline]').click();
    } else {
      const ceremony = page.locator('[data-ceremony]');
      await page.getByRole('heading', { name: 'Contrato de reencarnación' }).waitFor();
      assert.match(await ceremony.textContent(), /caja negra/i);
      assert.equal(await stamp.isDisabled(), true);

      const size = page.viewportSize();
      await page.setViewportSize({ width: 390, height: 720 });
      const action = await stamp.boundingBox();
      assert.ok(action.y >= 0 && action.y + action.height <= 720, 'seal remains visible on a short phone');
      await ceremony.locator('[data-signature-text]').fill('Piloto de prueba');
      assert.equal(await stamp.isEnabled(), true);
      await ceremony.locator('[data-clear]').click();
      assert.equal(await stamp.isDisabled(), true);
      await page.setViewportSize(size);

      const signature = ceremony.locator('[data-signature]');
      await signature.scrollIntoViewIfNeeded();
      const pad = await signature.boundingBox();
      await page.mouse.move(pad.x + 14, pad.y + 16);
      await page.mouse.down();
      await page.mouse.move(pad.x + 60, pad.y + 37, { steps: 4 });
      await page.mouse.up();
      assert.equal(await stamp.isEnabled(), true);

      const recording = await (await context.request.get(origin + '/assets/vendor/contract-recording.json')).json();
      if (recording.included) await page.waitForFunction(() => performance.getEntriesByType('resource').some(entry =>
        new URL(entry.name).pathname === '/assets/pact-score.mp3'));
      if (evidence) await page.screenshot({ path: evidence + '/contrato-ix.png' });

      await stamp.click();
      await ceremony.locator('.wax-seal-mark').waitFor({ state: 'visible' });
    }
    await page.locator('#battle').waitFor({ state: 'visible' });
    await page.waitForFunction(name => document.querySelector('#p2-hud [data-name]').textContent === name, rival);
    if (choice === 'lucifer') {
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
  console.log('PASS | campaign resumes at chapter six and the signature and seal lead directly to Lucifer');
} finally {
  await browser.close();
}
