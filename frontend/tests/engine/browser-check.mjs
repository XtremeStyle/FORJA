import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { contextOptions, launchBrowser, origin } from './browser-target.mjs';

const browser = await launchBrowser();
const results = [];
const evidenceDir = resolve(process.env.FORJA_BROWSER_EVIDENCE_DIR || '../docs/evidence/0.16/browser');
mkdirSync(evidenceDir, { recursive: true });
try {
  for (const renderer of ['legacy', 'three']) {
    for (const [device, viewport] of [
      ['desktop', { width: 1280, height: 800 }],
      ['mobile-portrait', { width: 390, height: 844, isMobile: true, hasTouch: true }],
      ['mobile-landscape', { width: 844, height: 390, isMobile: true, hasTouch: true }],
    ]) {
      const page = await browser.newPage({ ...contextOptions, viewport });
      const touchSession = device.startsWith('mobile') ? await page.context().newCDPSession(page) : null;
      if (touchSession) await touchSession.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
      const errors = [], failedAssets = [];
      page.on('pageerror', error => errors.push(error.message));
      page.on('response', response => {
        if (response.status() >= 400 && !new URL(response.url()).pathname.startsWith('/api/')) failedAssets.push(`${response.status()} ${response.url()}`);
      });
      await page.goto(`${origin}/arena/index.html?renderer=${renderer}`, { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => typeof document.querySelector('#quick-practice')?.onclick === 'function');
      const compactTelemetry = viewport.width <= 600;
      assert.equal(await page.locator('#battle-hud-details').getAttribute('data-telemetry'), compactTelemetry ? 'collapsed' : 'expanded', `${device} ${renderer}: incorrect initial telemetry density`);
      assert.equal(await page.locator('#telemetry').getAttribute('aria-expanded'), compactTelemetry ? 'false' : 'true', `${device} ${renderer}: telemetry control state not announced`);
      if (device === 'desktop') {
        await page.setViewportSize({ width: 390, height: 844 });
        await page.locator('#battle-hud-details[data-telemetry=collapsed]').waitFor({ state: 'attached' });
        await page.setViewportSize(viewport);
        await page.locator('#battle-hud-details[data-telemetry=expanded]').waitFor({ state: 'attached' });
      }
      if (device.startsWith('mobile')) {
        await page.locator('#settings').click();
        await page.locator('[data-setting="touch.layout"]').selectOption('left');
        await page.locator('[data-setting="touch.style"]').selectOption('floating');
        await page.locator('#modal-content [data-command="resume"]').click();
        const savedTouch = await page.evaluate(() => JSON.parse(localStorage.getItem('forja.arena02.settings')).touch);
        assert.equal(savedTouch.layout, 'left', `${device} ${renderer}: touch layout was not persisted`);
        assert.equal(savedTouch.style, 'floating', `${device} ${renderer}: joystick anchoring was not persisted`);
      }
      const captureExpandedTelemetry = device === 'mobile-portrait' && renderer === 'legacy';
      if (captureExpandedTelemetry) {
        await page.evaluate(() => {
          const announcement = document.querySelector('#announcement');
          const observer = new MutationObserver(() => {
            if (announcement.textContent !== '¡COMBATE!') return;
            announcement.dataset.combatAnnounced = 'true';
            observer.disconnect();
          });
          observer.observe(announcement, { childList: true });
        });
      }
      await page.evaluate(() => document.querySelector('#quick-practice').click());
      await page.locator('#telemetry').click();
      assert.equal(await page.locator('#battle-hud-details').getAttribute('data-telemetry'), compactTelemetry ? 'expanded' : 'collapsed', `${device} ${renderer}: telemetry did not toggle`);
      assert.equal(await page.locator('#telemetry').getAttribute('aria-expanded'), String(compactTelemetry), `${device} ${renderer}: toggled state not announced`);
      const detailDisplayAfterToggle = await page.locator('#p1-hud .meter-labels').evaluate(node => getComputedStyle(node).display);
      assert.equal(detailDisplayAfterToggle, compactTelemetry ? 'grid' : 'none', `${device} ${renderer}: telemetry visual state did not follow the toggle`);
      await page.locator('#telemetry').click();
      assert.equal(await page.locator('#battle-hud-details').getAttribute('data-telemetry'), compactTelemetry ? 'collapsed' : 'expanded', `${device} ${renderer}: telemetry did not restore its initial state`);
      assert.equal(await page.locator('#p1-hud .meter-labels').evaluate(node => getComputedStyle(node).display), compactTelemetry ? 'none' : 'grid', `${device} ${renderer}: restored telemetry visibility is incorrect`);
      const expectedRenderer = renderer === 'three' ? 'three' : 'webgl';
      await page.waitForFunction(value => document.querySelector('#battle canvas')?.dataset.renderer === value, expectedRenderer);
      await page.waitForFunction(() => /FPS/.test(document.querySelector('#perf')?.textContent || ''), null, { timeout: 15000 });
      const game = await page.evaluate(() => ({
        renderer: document.querySelector('#battle canvas')?.dataset.renderer,
        size: [document.querySelector('#battle canvas')?.clientWidth, document.querySelector('#battle canvas')?.clientHeight],
        performance: document.querySelector('#perf')?.textContent,
      }));
      assert.equal(game.renderer, expectedRenderer, `${device} ${renderer}: wrong adapter`);
      assert.ok(game.size.every(size => size > 0), `${device} ${renderer}: canvas has no visible dimensions`);
      assert.match(game.performance, /\d+ FPS/, `${device} ${renderer}: performance HUD did not update`);
      if (captureExpandedTelemetry) {
        await page.waitForFunction(() => {
          const announcement = document.querySelector('#announcement');
          return announcement.dataset.combatAnnounced === 'true' && announcement.textContent === '';
        }, null, { timeout: 10000 });
        await page.locator('#telemetry').click();
        assert.equal(await page.locator('#p1-hud .meter-labels').evaluate(node => getComputedStyle(node).display), 'grid', 'mobile expanded telemetry should be visible');
        await page.screenshot({ path: resolve(evidenceDir, 'mobile-telemetry-expanded.png'), fullPage: true });
        await page.locator('#telemetry').click();
      }
      if (device.startsWith('mobile')) {
        assert.equal(await page.locator('#touch-deck').isVisible(), true, `${device} ${renderer}: touch deck hidden`);
        await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
        const controlSizes = await page.locator('#touch-deck .touch-button').evaluateAll(nodes => nodes.map(node => {
          const rect = node.getBoundingClientRect();
          return { width: Math.round(rect.width), height: Math.round(rect.height) };
        }));
        assert.ok(controlSizes.every(size => size.width >= 42 && size.height >= 44), `${device} ${renderer}: touch targets too small ${JSON.stringify(controlSizes)}`);
        assert.equal(await page.locator('#touch-deck').getAttribute('data-layout'), 'left', `${device} ${renderer}: handedness setting not applied`);
        const stick = await page.locator('.stick').boundingBox();
        const action = await page.locator('[data-touch="action"]').boundingBox();
        assert.ok(stick.x > action.x + action.width / 2, `${device} ${renderer}: right-hand joystick layout was not applied`);
        await touchSession.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [
          { id: 31, x: stick.x + stick.width / 2, y: stick.y + stick.height / 2, radiusX: 8, radiusY: 8, force: 1 },
          { id: 32, x: action.x + action.width / 2, y: action.y + action.height / 2, radiusX: 8, radiusY: 8, force: 1 },
        ] });
        await page.waitForTimeout(50);
        assert.equal(await page.locator('.stick').evaluate(node => node.classList.contains('held')), true, `${device} ${renderer}: joystick pointer not captured`);
        assert.equal(await page.locator('[data-touch="action"]').evaluate(node => node.classList.contains('held')), true, `${device} ${renderer}: simultaneous action pointer not captured`);
        await touchSession.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
        await page.waitForTimeout(30);
        assert.equal(await page.locator('#touch-deck .held').count(), 0, `${device} ${renderer}: cancelled touch remained held`);
        const currentStick = await page.locator('.stick').boundingBox();
        await touchSession.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ id: 33, x: currentStick.x + currentStick.width / 2, y: currentStick.y + currentStick.height / 2, radiusX: 8, radiusY: 8, force: 1 }] });
        await page.waitForTimeout(30);
        assert.equal(await page.locator('.stick').evaluate(node => node.classList.contains('held')), true, `${device} ${renderer}: orientation lifecycle pointer did not begin`);
        await page.evaluate(() => window.dispatchEvent(new Event('orientationchange')));
        assert.equal(await page.locator('#touch-deck .held').count(), 0, `${device} ${renderer}: orientation change left input active`);
        await touchSession.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ id: 34, x: currentStick.x + currentStick.width / 2, y: currentStick.y + currentStick.height / 2, radiusX: 8, radiusY: 8, force: 1 }] });
        await page.waitForTimeout(30);
        assert.equal(await page.locator('.stick').evaluate(node => node.classList.contains('held')), true, `${device} ${renderer}: blur lifecycle pointer did not begin`);
        await page.evaluate(() => window.dispatchEvent(new Event('blur')));
        assert.equal(await page.locator('#touch-deck .held').count(), 0, `${device} ${renderer}: blur left input active`);
        assert.equal(await page.locator('#modal').isVisible(), true, `${device} ${renderer}: blur did not pause the match`);
        await page.locator('#modal-content [data-command="resume"]').click();
        await touchSession.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ id: 35, x: currentStick.x + currentStick.width / 2, y: currentStick.y + currentStick.height / 2, radiusX: 8, radiusY: 8, force: 1 }] });
        await page.waitForTimeout(30);
        assert.equal(await page.locator('.stick').evaluate(node => node.classList.contains('held')), true, `${device} ${renderer}: visibility lifecycle pointer did not begin`);
        await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, value: true }); document.dispatchEvent(new Event('visibilitychange')); });
        assert.equal(await page.locator('#touch-deck .held').count(), 0, `${device} ${renderer}: hidden document left input active`);
        assert.equal(await page.locator('#modal').isVisible(), true, `${device} ${renderer}: hidden document did not pause the match`);
        await page.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); });
        await page.locator('#modal-content [data-command="resume"]').click();
        await touchSession.detach();
      }
      await page.locator('#pause').click();
      assert.equal(await page.locator('#modal').isVisible(), true, `${device} ${renderer}: pause dialog did not open`);
      await page.locator('#modal-content [data-command="resume"]').click();
      assert.equal(await page.locator('#modal').isHidden(), true, `${device} ${renderer}: resume did not close dialog`);
      assert.deepEqual(errors, [], `${device} ${renderer}: browser errors`);
      assert.deepEqual(failedAssets, [], `${device} ${renderer}: failed static assets`);
      if (renderer === 'legacy') {
        const screenshot = `${device}.png`;
        await page.screenshot({ path: resolve(evidenceDir, screenshot), fullPage: true });
        game.screenshot = screenshot;
      }
      if (device === 'desktop' && renderer === 'legacy') {
        await page.evaluate(() => {
          dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }));
          dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
        });
        await page.locator('#hangar').waitFor();
        assert.equal(await page.locator('#battle').isHidden(), true);
        assert.equal(await page.locator('.scroll-progress').count(), 1);
        assert.deepEqual(errors, []);
      }
      results.push({ device, renderer, ...game });
      await page.close();
    }
  }
} finally {
  await browser.close();
}
const angle = process.env.FORJA_BROWSER_ANGLE || 'swiftshader';
const report = { origin, browser: 'Chromium', angle, passed: results.length, results };
const serialized = JSON.stringify(report, null, 2) + '\n';
if (process.env.FORJA_BROWSER_REPORT) writeFileSync(process.env.FORJA_BROWSER_REPORT, serialized);
console.log(serialized);
