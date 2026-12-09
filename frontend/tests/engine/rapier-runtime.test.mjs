import assert from 'node:assert/strict';
import { test } from 'node:test';
import { contextOptions, launchBrowser, origin } from './browser-target.mjs';

async function observeMatchStart(page) {
  await page.evaluate(() => {
    const announcement = document.querySelector('#announcement');
    delete announcement.dataset.testMatchStarted;
    const observer = new MutationObserver(() => {
      if (announcement.textContent !== '¡COMBATE!') return;
      announcement.dataset.testMatchStarted = 'true';
      observer.disconnect();
    });
    observer.observe(announcement, { childList: true });
  });
}

async function waitForMatchStart(page) {
  await page.locator('#announcement[data-test-match-started]').waitFor({ state: 'attached' });
}

test('Rapier is opt-in, moves, overturns, recovers at any yaw, and survives arena lifecycles', async () => {
  const browser = await launchBrowser();
  try {
    for (const physics of ['rapier', 'default']) {
      const page = await browser.newPage(contextOptions);
      const errors = [], assets = [];
      let rapierAdapterUrl = '';
      page.on('pageerror', error => errors.push(error.message));
      page.on('response', response => {
        const path = new URL(response.url()).pathname;
        if (path.includes('rapier') || path.endsWith('.wasm')) assets.push({ path, status: response.status() });
        if (path.includes('rapier-adapter')) rapierAdapterUrl = response.url();
      });
      await page.goto(`${origin}/arena/index.html${physics === 'rapier' ? '?physics=rapier' : ''}`, { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => typeof document.querySelector('#quick-practice')?.onclick === 'function');
      await observeMatchStart(page);
      await page.evaluate(() => document.querySelector('#quick-practice').click());
      await waitForMatchStart(page);
      await page.waitForFunction(() => /FPS/.test(document.querySelector('#perf')?.textContent || ''), null, { timeout: 20000 });
      await page.waitForFunction(() => {
        const perf = document.querySelector('#perf');
        return Number(perf?.dataset.drawCalls) > 0 && Number(perf?.dataset.triangles) > 0;
      }, null, { timeout: 5000 });
      await page.locator('#game').click();
      const before = Number(await page.locator('#radar-a').getAttribute('cx'));
      await page.keyboard.down('KeyW');
      try {
        await page.waitForFunction(start => {
          const current = document.querySelector('#radar-a').getAttribute('cx');
          return Math.abs(Number(current) - start) > .8;
        }, before, { timeout: 12000 });
      } finally {
        await page.keyboard.up('KeyW');
      }
      assert.deepEqual(errors, [], `${physics}: browser runtime errors`);
      assert.equal(await page.locator('#game').getAttribute('data-renderer'), 'webgl');
      if (physics === 'rapier') {
        assert.ok(assets.some(asset => asset.path.endsWith('.wasm') && asset.status === 200), 'Rapier WASM did not load');
        const hpBefore = Number(await page.locator('#p2-hud [data-life]').textContent());
        await page.keyboard.down('KeyW');
        await page.keyboard.down('KeyF');
        try {
          await page.waitForFunction(initialLife => {
            const target = document.querySelector('#p2-hud');
            return Number(target.querySelector('[data-life]').textContent) < initialLife
              && target.querySelector('[data-condition]').textContent.includes('VOLCADO');
          }, hpBefore, { timeout: 45000 });
        } finally {
          await page.keyboard.up('KeyW');
          await page.keyboard.up('KeyF');
        }
        const recovery = await page.evaluate(async moduleUrl => {
          const { createRapierAdapter } = await import(moduleUrl);
          const physics = await createRapierAdapter({ obstacles: [] });
          const bot = { i: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, face: 0, flip: 0, roll: 0, m: { kind: 'flipper' } };
          const orientations = [];
          for (const face of [0, Math.PI / 2, -Math.PI / 2]) {
            bot.face = face;
            physics.reset([bot]);
            physics.tip(bot, 1, 0);
            for (let step = 0; step < 24; step++) { physics.step(); physics.sync([bot]); }
            const tilted = Math.hypot(bot.flip, bot.roll);
            physics.recover(bot);
            for (let step = 0; step < 60; step++) { physics.step(); physics.sync([bot]); }
            orientations.push({ tilted, recovered: Math.hypot(bot.flip, bot.roll) });
          }
          physics.dispose();
          return orientations;
        }, rapierAdapterUrl);
        for (const [index, result] of recovery.entries()) {
          assert.ok(result.tilted > 0.2, `Rapier tip impulse did not produce measurable tilt at yaw ${index} (${result.tilted})`);
          assert.ok(result.recovered < 0.1 && result.recovered < result.tilted * 0.25,
            `Rapier recovery did not return the body upright at yaw ${index} (${result.tilted} -> ${result.recovered})`);
        }
        const robotX = await page.locator('#radar-a, #radar-b').evaluateAll(nodes => nodes.map(node => Number(node.getAttribute('cx'))));
        assert.ok(robotX.every(x => x < 203), `a robot crossed the arena wall: ${robotX.join(', ')}`);
        const parentModal = await page.locator('#modal-title').textContent();
        if (!parentModal || await page.locator('#modal').isHidden()) await page.locator('#pause').click();
        const replayParent = await page.locator('#modal-title').textContent();
        await page.locator('#modal-content [data-command="highlight"]').click();
        await page.locator('#replay-canvas').waitFor({ state: 'visible' });
        assert.ok(Number(await page.locator('#replay-range').getAttribute('max')) > 0, 'Rapier impact replay has no duration');
        await page.locator('#modal-content [data-command="back-highlight"]').click();
        assert.equal(await page.locator('#modal-title').textContent(), replayParent);
        for (let replayCycle = 0; replayCycle < 10; replayCycle++) {
          await page.locator('#modal-content [data-command="highlight"]').click();
          await page.locator('#replay-canvas').waitFor({ state: 'visible' });
          await page.locator('#modal-content [data-command="back-highlight"]').click();
          assert.equal(await page.locator('#modal-title').textContent(), replayParent);
        }
        for (let cycle = 0; cycle < 10; cycle++) {
          if (await page.locator('#modal').isHidden()) await page.locator('#pause').click();
          await page.locator('#modal-content [data-command="hangar"]').click();
          await page.waitForFunction(() => document.querySelector('#battle')?.hidden === true);
          await page.evaluate(() => document.querySelector('#quick-practice').click());
          await page.waitForFunction(() => document.querySelector('#game')?.dataset.renderer === 'webgl', null, { timeout: 20000 });
        }
        await page.locator('#pause').click();
        await page.locator('#modal-content [data-command="hangar"]').click();
        await page.waitForFunction(() => document.querySelector('#battle')?.hidden === true);
        await page.locator('[data-mode="local"]').click();
        await page.locator('[data-pilot="1"]').click();
        await page.locator('[data-robot="0"]').click();
        await observeMatchStart(page);
        await page.locator('#start').click();
        await waitForMatchStart(page);
        await page.waitForFunction(() => /FPS/.test(document.querySelector('#perf')?.textContent || ''), null, { timeout: 20000 });
        await page.locator('#game').click();
        const duelKeys = ['KeyW', 'KeyF', 'ArrowUp', 'KeyJ'];
        for (const key of duelKeys) await page.keyboard.down(key);
        try {
          await page.waitForFunction(() => [...document.querySelectorAll('#p1-hud [data-condition], #p2-hud [data-condition]')]
            .every(indicator => indicator.textContent.includes('VOLCADO')), null, { timeout: 45000 });
        } finally {
          for (const key of duelKeys) await page.keyboard.up(key);
        }
        await page.keyboard.down('KeyR');
        await page.waitForTimeout(150);
        await page.keyboard.up('KeyR');
        await page.waitForFunction(() => document.querySelector('#feed')?.textContent.includes('recuperando posición'), null, { timeout: 3000 });
        await page.waitForFunction(() => !document.querySelector('#p1-hud [data-condition]')?.textContent.includes('VOLCADO'), null, { timeout: 3000 });
        await page.keyboard.down('KeyK');
        await page.waitForTimeout(150);
        await page.keyboard.up('KeyK');
        await page.waitForFunction(() => document.querySelector('#feed')?.textContent.includes('recuperando posición'), null, { timeout: 3000 });
        await page.waitForFunction(() => !document.querySelector('#p2-hud [data-condition]')?.textContent.includes('VOLCADO'), null, { timeout: 3000 });
        assert.deepEqual(errors, [], 'Rapier local recovery produced browser runtime errors');
      } else {
        assert.deepEqual(assets, [], 'default physics unexpectedly loaded Rapier');
      }
      await page.close();
    }
  } finally {
    await browser.close();
  }
});
