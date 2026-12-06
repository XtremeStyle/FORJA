import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';

const origin = process.env.FORJA_BROWSER_URL || 'http://127.0.0.1:4200';
const executablePath = process.env.CHROMIUM_EXECUTABLE_PATH || '/usr/bin/chromium';
const browser = await chromium.launch({ headless: true, executablePath, args: ['--use-gl=swiftshader', '--enable-webgl', '--no-sandbox'] });
const results = [];
try {
  for (const renderer of ['legacy', 'three']) {
    for (const [device, viewport] of [
      ['desktop', { width: 1280, height: 800 }],
      ['mobile', { width: 390, height: 844, isMobile: true, hasTouch: true }],
    ]) {
      const page = await browser.newPage({ viewport });
      const errors = [], failedAssets = [];
      page.on('pageerror', error => errors.push(error.message));
      page.on('response', response => {
        if (response.status() >= 400 && !new URL(response.url()).pathname.startsWith('/api/')) failedAssets.push(`${response.status()} ${response.url()}`);
      });
      await page.goto(`${origin}/arena/index.html?renderer=${renderer}`, { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => typeof document.querySelector('#quick-practice')?.onclick === 'function');
      await page.evaluate(() => document.querySelector('#quick-practice').click());
      const expectedRenderer = renderer === 'three' ? 'three' : 'webgl';
      await page.waitForFunction(value => document.querySelector('#battle canvas')?.dataset.renderer === value, expectedRenderer);
      await page.waitForFunction(() => /FPS/.test(document.querySelector('#perf')?.textContent || ''), { timeout: 15000 });
      const game = await page.evaluate(() => ({
        renderer: document.querySelector('#battle canvas')?.dataset.renderer,
        size: [document.querySelector('#battle canvas')?.clientWidth, document.querySelector('#battle canvas')?.clientHeight],
        performance: document.querySelector('#perf')?.textContent,
      }));
      assert.equal(game.renderer, expectedRenderer, `${device} ${renderer}: wrong adapter`);
      assert.ok(game.size.every(size => size > 0), `${device} ${renderer}: canvas has no visible dimensions`);
      assert.match(game.performance, /\d+ FPS/, `${device} ${renderer}: performance HUD did not update`);
      await page.locator('#pause').click();
      assert.equal(await page.locator('#modal').isVisible(), true, `${device} ${renderer}: pause dialog did not open`);
      await page.locator('#modal-content [data-command="resume"]').click();
      assert.equal(await page.locator('#modal').isHidden(), true, `${device} ${renderer}: resume did not close dialog`);
      assert.deepEqual(errors, [], `${device} ${renderer}: browser errors`);
      assert.deepEqual(failedAssets, [], `${device} ${renderer}: failed static assets`);
      results.push({ device, renderer, ...game });
      await page.close();
    }
  }
} finally {
  await browser.close();
}
const report = { browser: 'Chromium + SwiftShader (software)', passed: results.length, results };
const serialized = JSON.stringify(report, null, 2) + '\n';
if (process.env.FORJA_BROWSER_REPORT) writeFileSync(process.env.FORJA_BROWSER_REPORT, serialized);
console.log(serialized);
