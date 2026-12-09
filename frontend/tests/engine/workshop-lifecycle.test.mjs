import test from 'node:test';
import assert from 'node:assert/strict';
import { contextOptions, launchBrowser, origin } from './browser-target.mjs';

test('Workshop disposes and recreates its 3D preview across ten hub cycles', async () => {
  const browser = await launchBrowser();
  try {
    const page = await browser.newPage({ ...contextOptions, viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', error => errors.push(`page: ${error.message}`));
    page.on('console', message => {
      if (message.type() !== 'error') return;
      // The response observer below classifies HTTP failures by status and endpoint.
      if (!message.text().startsWith('Failed to load resource: the server responded with a status of ')) {
        errors.push(`console: ${message.text()}`);
      }
    });
    page.on('response', response => {
      const path = new URL(response.url()).pathname;
      const expectedGuestRejection = response.status() === 401 && ['/api/auth/me', '/api/workshop'].includes(path);
      if (response.status() >= 400 && !expectedGuestRejection) errors.push(`HTTP ${response.status()}: ${response.url()}`);
    });

    await page.goto(`${origin}/hub`, { waitUntil: 'domcontentloaded' });
    await page.locator('a[href="/workshop/index.html"]').first().waitFor({ state: 'visible' });
    await page.waitForTimeout(220);
    for (let cycle = 1; cycle <= 10; cycle++) {
      await page.locator('a[href="/workshop/index.html"]').first().click();
      await page.waitForURL('**/workshop/index.html');
      await page.locator('#session-title').waitFor({ state: 'visible' });
      await page.waitForFunction(() => ['MODELO 3D', 'ILUSTRACIÓN DE RESPALDO'].includes(document.querySelector('#renderer')?.textContent));
      assert.equal(await page.locator('#chassis button').count(), 10, `cycle ${cycle}: chassis list was not restored`);
      assert.equal(await page.locator('#slots .slot').count(), 5, `cycle ${cycle}: garage slots were not restored`);
      assert.equal(await page.locator('#model').count(), 1, `cycle ${cycle}: duplicate preview canvas`);
      if (cycle === 1) {
        for (const selector of ['[data-chassis="lynx"]', '[data-paint="aurora"]']) {
          const option = page.locator(selector);
          await option.press('Space');
          assert.equal(await option.getAttribute('aria-pressed'), 'true');
          assert.ok(await option.evaluate(button => button === document.activeElement));
        }
      }
      await page.locator('header nav a[href="/hub"]').click();
      await page.waitForURL('**/hub');
      await page.locator('a[href="/workshop/index.html"]').first().waitFor({ state: 'visible' });
      await page.waitForTimeout(220);
    }
    assert.deepEqual(errors, [], `Workshop lifecycle browser errors: ${errors.join('; ')}`);
  } finally {
    await browser.close();
  }
});
