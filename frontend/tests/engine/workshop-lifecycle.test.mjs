import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const origin = process.env.FORJA_BROWSER_URL || 'http://127.0.0.1:4200';
const executablePath = process.env.FORJA_CHROMIUM_PATH || '/usr/bin/chromium';

test('Workshop disposes and recreates its 3D preview across ten hub cycles', async () => {
  const browser = await chromium.launch({
    headless: true,
    executablePath,
    args: ['--use-gl=swiftshader', '--enable-webgl', '--no-sandbox'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', error => errors.push(`page: ${error.message}`));
    page.on('console', message => {
      if (message.type() === 'error' && !message.text().includes('401 (Unauthorized)')) errors.push(`console: ${message.text()}`);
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
      assert.equal(await page.locator('#chassis button').count(), 4, `cycle ${cycle}: chassis list was not restored`);
      assert.equal(await page.locator('#slots .slot').count(), 5, `cycle ${cycle}: garage slots were not restored`);
      assert.equal(await page.locator('#model').count(), 1, `cycle ${cycle}: duplicate preview canvas`);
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
