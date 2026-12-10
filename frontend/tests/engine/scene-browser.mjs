import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { contextOptions, launchBrowser, origin } from './browser-target.mjs';

const evidence = process.env.FORJA_BROWSER_EVIDENCE_DIR;
const browser = await launchBrowser();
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

async function checkPortalMotion() {
  const page = await browser.newPage({
    ...contextOptions,
    reducedMotion: 'no-preference',
    viewport: { width: 1280, height: 800 },
  });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    const response = await page.goto(origin + '/about');
    assert.equal(response.status(), 200);
    const section = page.locator('#projects-title');
    await section.waitFor();
    const progress = page.locator('.scroll-progress');
    await progress.waitFor({ state: 'attached' });
    assert.equal(await progress.count(), 1);
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: 'Saltar al contenido' });
    assert.ok(await skip.evaluate(link => link === document.activeElement));
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.activeElement?.id === 'main');
    assert.equal(new URL(page.url()).pathname, '/about');

    const projectSection = page.locator('.project-note').first();
    await projectSection.scrollIntoViewIfNeeded();
    await page.locator('.project-note:first-of-type.revealed').waitFor();
    assert.equal(await page.locator('.project-note a[href^="https://github.com/XtremeStyle/"]').count(), 4);
    const portrait = await page.locator('.profile-photo img').elementHandle();
    await page.waitForFunction(image => image.complete && image.naturalWidth > 0, portrait);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await progress.waitFor({ state: 'detached' });
    await page.waitForFunction(node => {
      const style = getComputedStyle(node);
      return style.opacity === '1' && style.transform === 'none';
    }, await projectSection.elementHandle(), { timeout: 1000 });
    if (evidence) {
      await page.evaluate(() => {
        document.activeElement?.blur();
        scrollTo({ top: 0, behavior: 'instant' });
      });
      await page.screenshot({ path: evidence + '/perfil-escritorio.png', fullPage: true });
    }

    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await progress.waitFor({ state: 'attached' });
    await page.getByRole('link', { name: 'Explorar', exact: true }).first().click();
    await page.waitForURL('**/hub#modos');
    await page.waitForFunction(() => document.activeElement?.id === 'modos');
    const heading = page.locator('#modes-title');
    assert.ok(await heading.evaluate(node => {
      const top = node.getBoundingClientRect().top;
      return top >= document.querySelector('header').getBoundingClientRect().bottom && top < innerHeight;
    }));
    assert.equal(await progress.count(), 1);
    await page.locator('.has-chapter-motion .chapter-workshop').waitFor();
    const chapter = page.locator('.chapter-workshop');
    await page.evaluate(node => window.scrollBy(0, node.getBoundingClientRect().top - innerHeight * .64), await chapter.elementHandle());
    await page.waitForFunction(node => node.style.getPropertyValue('--art-wipe') !== '', await chapter.elementHandle());
    const entry = await chapter.evaluate(node => node.style.getPropertyValue('--art-wipe'));
    await page.evaluate(node => window.scrollBy(0, node.getBoundingClientRect().top - innerHeight * .15), await chapter.elementHandle());
    await page.waitForFunction(({ node, entry }) => Number.parseFloat(node.style.getPropertyValue('--art-wipe')) > Number.parseFloat(entry),
      { node: await chapter.elementHandle(), entry });
    if (evidence) await page.screenshot({ path: evidence + '/scroll-taller.png' });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.locator('.has-chapter-motion').waitFor({ state: 'detached' });
    assert.equal(await chapter.locator('img').evaluate(node => getComputedStyle(node).transform), 'none');
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto(origin);
    const intro = page.locator('#forja-opening');
    if (await intro.isVisible()) await page.keyboard.press('Escape');
    await intro.waitFor({ state: 'hidden' });
    const opening = page.locator('#replay-opening');
    await opening.click();
    await page.locator('#forja-opening[open]').waitFor();
    await page.keyboard.press('Escape');
    await page.locator('#forja-opening').waitFor({ state: 'hidden' });
    assert.ok(await opening.evaluate(node => document.activeElement === node));
    const fresh = await browser.newPage({ ...contextOptions, reducedMotion: 'no-preference' });
    try {
      await fresh.goto(origin);
      await fresh.locator('#forja-opening[open]').waitFor();
      await fresh.keyboard.press('Escape');
      await fresh.locator('#forja-opening').waitFor({ state: 'hidden' });
      await fresh.reload({ waitUntil: 'domcontentloaded' });
      await fresh.locator('#forja-opening[open]').waitFor();
      await fresh.keyboard.press('Escape');
    } finally { await fresh.close(); }
    await page.getByRole('link', { name: 'Jugar como invitado' }).click();
    await page.waitForURL('**/hub');
    await page.locator('main.motion-enabled').waitFor();
    assert.equal(await progress.count(), 1);
    await page.getByRole('link', { name: 'Iniciar sesión', exact: true }).click();
    await page.waitForURL('**/login');
    await progress.waitFor({ state: 'detached' });

    const mobile = await browser.newPage({
      ...contextOptions,
      reducedMotion: 'reduce',
      viewport: { width: 320, height: 720 },
      isMobile: true,
      hasTouch: true,
    });
    mobile.on('pageerror', error => errors.push(error.message));
    try {
      assert.equal((await mobile.goto(origin + '/about')).status(), 200);
      await mobile.locator('#about-title').waitFor();
      assert.ok(await mobile.evaluate(() => document.documentElement.scrollWidth <= 321 && innerWidth <= 321));
      assert.equal(await mobile.locator('.scroll-progress').count(), 0);
      if (evidence) await mobile.screenshot({ path: evidence + '/perfil-movil.png', fullPage: true });
    } finally {
      await mobile.close();
    }
    assert.deepEqual(errors, []);
    console.log('PASS | portal motion lifecycle, keyboard skip link, section links, scroll-driven art and responsive developer profile');
  } finally {
    await page.close();
  }
}

try {
  await checkPortalMotion();
  for (const reducedMotion of ['no-preference', 'reduce']) {
    const mobile = reducedMotion === 'reduce';
    const context = await browser.newContext({
      ...contextOptions,
      reducedMotion,
      viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
      isMobile: mobile,
      hasTouch: mobile,
    });
    const uid = 'Scene' + randomUUID().replaceAll('-', '').slice(0, 12);
    const password = 'Scene-' + randomUUID();
    const headers = { Origin: origin, 'X-Forja-Client': '1' };
    const protectedPage = await context.request.get(origin + '/career/index.html', { maxRedirects: 0 });
    assert.equal(protectedPage.status(), 302);
    assert.equal(protectedPage.headers().location, '/login?destino=career');
    assert.equal((await context.request.post(origin + '/api/auth/register', {
      headers, data: { handle: uid, email: uid + '@example.invalid', password },
    })).status(), 201);
    assert.equal((await context.request.post(origin + '/api/auth/login', {
      headers, data: { identifier: uid + '@example.invalid', password },
    })).status(), 200);
    const page = await context.newPage();
    for (const [name, path] of screens) {
      const errors = [];
      const captureError = error => errors.push(error.message);
      page.on('pageerror', captureError);
      const response = await page.goto(origin + path);
      assert.equal(response.status(), 200, name);
      const scene = page.locator('main[data-static-motion]');
      await scene.waitFor();
      if (name === 'workshop' && !mobile) {
        const model = page.locator('#model[data-orbit-yaw]');
        await model.waitFor();
        const initial = await model.getAttribute('data-orbit-yaw');
        await model.focus();
        await page.keyboard.press('ArrowRight');
        await page.waitForFunction(start => document.querySelector('#model').dataset.orbitYaw !== start, initial);
        const beforeDrag = await model.getAttribute('data-orbit-yaw');
        const box = await model.boundingBox();
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
        await page.mouse.down();
        await page.mouse.move(box.x + box.width * .71, box.y + box.height * .55, { steps: 4 });
        await page.mouse.up();
        await page.waitForFunction(start => document.querySelector('#model').dataset.orbitYaw !== start, beforeDrag);
        assert.ok(Math.abs((await model.boundingBox()).height - box.height) <= 1);
      }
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
