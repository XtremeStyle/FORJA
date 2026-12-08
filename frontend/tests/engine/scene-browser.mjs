import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';

const origin = process.env.FORJA_BROWSER_URL || 'http://localhost:4200';
const evidence = process.env.FORJA_BROWSER_EVIDENCE_DIR;
const browser = await chromium.launch({
  headless: true,
  executablePath: '/usr/bin/chromium',
  args: ['--use-gl=angle', '--use-angle=' + (process.env.FORJA_BROWSER_ANGLE || 'swiftshader'), '--enable-unsafe-swiftshader'],
});
const screens = [
  ['arena', '/arena/index.html'],
  ['workshop', '/workshop/index.html'],
  ['modules', '/workshop/modules.html'],
  ['academy', '/academy/index.html'],
  ['career', '/career/index.html'],
  ['equipment', '/equipment/index.html'],
  ['championship', '/championship/index.html'],
  ['online', '/online/index.html'],
];

if (evidence) mkdirSync(evidence, { recursive: true });
try {
  for (const reducedMotion of ['no-preference', 'reduce']) {
    const mobile = reducedMotion === 'reduce';
    const context = await browser.newContext({
      reducedMotion,
      viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
      isMobile: mobile,
      hasTouch: mobile,
    });
    const page = await context.newPage();
    for (const [name, path] of screens) {
      const errors = [];
      const captureError = error => errors.push(error.message);
      page.on('pageerror', captureError);
      const response = await page.goto(origin + path);
      assert.equal(response.status(), 200, name);
      const scene = page.locator('main[data-static-motion]');
      await scene.waitFor();
      const target = scene.locator('[data-reveal]').last();
      await target.scrollIntoViewIfNeeded();
      if (mobile) {
        assert.equal(await page.locator('.scroll-progress').count(), 0, name);
        assert.equal(await target.evaluate(element => getComputedStyle(element).opacity), '1', name);
      } else {
        await page.waitForFunction(() => document.querySelector('main')?.classList.contains('motion-enabled'));
        await page.waitForFunction(element => element.classList.contains('revealed'), await target.elementHandle());
        assert.equal(await page.locator('.scroll-progress').count(), 1, name);
        if (await page.evaluate(() => document.documentElement.scrollHeight > innerHeight + 100)) {
          await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
          await page.waitForFunction(() => new DOMMatrix(getComputedStyle(document.querySelector('.scroll-progress')).transform).a > .9);
        }
      }
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true, name);
      if (evidence && ['arena', 'workshop', 'academy'].includes(name)) {
        await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
        await page.screenshot({ path: evidence + '/' + name + (mobile ? '-movil.png' : '-escritorio.png') });
      }
      assert.deepEqual(errors, [], name);
      page.off('pageerror', captureError);
      console.log('PASS | ' + name + (mobile ? ' móvil, movimiento reducido' : ' escritorio, Scroll Motion'));
    }
    await context.close();
  }
} finally {
  await browser.close();
}
