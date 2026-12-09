import assert from 'node:assert/strict';
import { test } from 'node:test';
import { contextOptions, launchBrowser, origin } from './browser-target.mjs';

test('legacy and optional Three renderers satisfy the live render adapter boundary', async () => {
  const browser = await launchBrowser();
  try {
    for (const renderer of ['legacy', 'three']) {
      const page = await browser.newPage(contextOptions);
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
