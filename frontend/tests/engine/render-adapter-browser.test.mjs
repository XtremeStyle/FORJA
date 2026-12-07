import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chromium } from 'playwright-core';

const origin = process.env.FORJA_BROWSER_URL || 'http://127.0.0.1:4200';
const executablePath = process.env.CHROMIUM_EXECUTABLE_PATH || '/usr/bin/chromium';

test('legacy and optional Three renderers satisfy the live render adapter boundary', async () => {
  const browser = await chromium.launch({ headless: true, executablePath,
    args: ['--use-gl=swiftshader', '--enable-webgl', '--no-sandbox'] });
  try {
    for (const renderer of ['legacy', 'three']) {
      const page = await browser.newPage();
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      const adapterResponse = await page.request.get(new URL('/arena/render-adapter.js', origin).href);
      assert.equal(adapterResponse.status(), 200, `${renderer}: render adapter module response`);
      await page.goto(`${origin}/arena/index.html${renderer === 'three' ? '?renderer=three' : ''}`, { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => typeof document.querySelector('#quick-practice')?.onclick === 'function');
      await page.evaluate(() => document.querySelector('#quick-practice').click());
      await page.waitForFunction(() => /FPS/.test(document.querySelector('#perf')?.textContent || ''), { timeout: 20000 });
      assert.equal(await page.locator('#game').getAttribute('data-renderer'), renderer === 'three' ? 'three' : 'webgl');
      assert.deepEqual(errors, [], `${renderer}: browser runtime errors`);
      await page.close();
    }
  } finally {
    await browser.close();
  }
});
