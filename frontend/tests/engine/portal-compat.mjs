import assert from 'node:assert/strict';
import { firefox, webkit } from 'playwright-core';
import { contextOptions, origin } from './browser-target.mjs';

const engines = { firefox, webkit };
const requested = process.argv[2] ? [process.argv[2]] : Object.keys(engines);

for (const name of requested) {
  assert.ok(Object.hasOwn(engines, name), 'Select firefox or webkit.');
  const browser = await engines[name].launch({ headless: true });
  try {
    for (const width of [320, 1366]) {
      const page = await browser.newPage({
        ...contextOptions,
        reducedMotion: width === 320 ? 'reduce' : 'no-preference',
        viewport: { width, height: 810 },
        ...(name === 'webkit' && width === 320 ? { isMobile: true, hasTouch: true } : {}),
      });
      try {
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        for (const [path, selector] of [
          ['/', '#hero-title'],
          ['/about', '#about-title'],
          ['/hub', '#hub-arena-title'],
          ['/login', '#auth-form'],
          ['/academy/index.html', '#board'],
          ['/workshop/index.html', '#design'],
          ['/arena/index.html', '#modes .mode-card'],
        ]) {
          assert.equal((await page.goto(origin + path, { waitUntil: 'domcontentloaded' })).status(), 200);
          await page.locator(selector).first().waitFor();
          assert.ok(await page.evaluate(limit => document.documentElement.scrollWidth <= limit + 1, width), name + ' ' + width + ' ' + path);
          if (path === '/') {
            if (await page.locator('#forja-opening').isVisible()) {
              assert.notEqual(width, 320);
              await page.getByRole('button', { name: 'Omitir presentación' }).click();
            }
            if (width === 320) assert.equal(await page.locator('.has-chapter-motion').count(), 0);
            else await page.locator('.has-chapter-motion main').waitFor();
          }
        }
        assert.deepEqual(errors, []);
        console.log('PASS | ' + name + ' portal and game views at ' + width + ' px');
      } finally {
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
}
