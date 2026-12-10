import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { contextOptions, launchBrowser, origin } from './browser-target.mjs';

const library = '/assets/forja-audio/1.4.0/forja-audio.mjs';
const adapter = '/assets/audio-session.js';
const browser = await launchBrowser();
const page = await browser.newPage({ ...contextOptions, reducedMotion: 'no-preference' });
const errors = [];
page.on('pageerror', error => errors.push(error.message));

async function observeAudio() {
  await page.evaluate(async path => {
    window.readForjaAudio = (await import(path)).audioSession.diagnostics;
  }, adapter);
}

async function open(url) {
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await observeAudio();
}

function waitForAudio(expected) {
  return page.waitForFunction(values => {
    const state = window.readForjaAudio();
    return Object.entries(values).every(([key, value]) => state[key] === value);
  }, expected);
}

try {
  const manifest = await (await page.request.get(origin + library.replace('forja-audio.mjs', 'manifest.json'))).json();
  const module = await page.request.get(origin + library);
  assert.equal(manifest.version, '1.4.0');
  assert.equal(manifest.tracks.length, 9);
  assert.equal(manifest.effects.length, 42);
  assert.equal(module.status(), 200);
  assert.match(module.headers()['content-type'], /javascript/);
  if (process.env.FORJA_TEST_TLS) assert.match(module.headers()['cache-control'], /max-age=31536000, immutable/);
  const bytes = await module.body();
  assert.equal(bytes.length, manifest.bytes);
  assert.equal(createHash('sha256').update(bytes).digest('hex'), manifest.sha256);

  await page.addInitScript(() => {
    document.addEventListener('forja-opening-start', () => { window.openingWasShown = true; }, true);
    window.playedClips = [];
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.context instanceof AudioContext && this.buffer) {
        const channel = this.buffer.getChannelData(0);
        let peak = 0;
        for (let index = 0; index < channel.length; index += 64) peak = Math.max(peak, Math.abs(channel[index]));
        window.playedClips.push({ seconds: this.buffer.duration, at: args[0], peak });
      }
      return start.apply(this, args);
    };
  });
  await page.goto(origin, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.openingWasShown === true);
  const opening = page.locator('#forja-opening[open]');
  if (await opening.isVisible()) await page.keyboard.press('a');
  else await page.locator('#replay-opening').click();
  await observeAudio();
  await page.waitForFunction(() => window.readForjaAudio().sfxCalls >= 1);
  assert.equal(await page.locator('#forja-opening').getByRole('button', { name: 'Activar sonido', includeHidden: true }).count(), 0);
  await opening.waitFor({ state: 'detached' });
  await waitForAudio({ state: 'running', track: 'main-theme', musicSources: 4 });
  const clips = await page.evaluate(() => window.playedClips);
  assert.ok(clips.some(clip => clip.seconds > 1 && clip.seconds < 2 && clip.peak > .01));
  const stems = clips.filter(clip => clip.seconds > 10);
  assert.equal(stems.length, 4);
  assert.equal(new Set(stems.map(clip => clip.at)).size, 1);
  assert.ok(stems.every(clip => clip.peak > .001 && clip.peak < 1));
  await page.getByRole('button', { name: 'Silenciar música' }).click();
  await waitForAudio({ track: null });
  await page.getByRole('button', { name: 'Activar música' }).click();
  await waitForAudio({ track: 'main-theme' });

  const trackRequests = await page.evaluate(() => window.playedClips.filter(clip => clip.seconds > 10).length);
  await page.locator('.hero-actions').getByRole('link', { name: 'Iniciar sesión' }).click();
  await page.waitForURL('**/login');
  await waitForAudio({ track: 'main-theme', musicSources: 4 });
  assert.equal(await page.evaluate(() => window.playedClips.filter(clip => clip.seconds > 10).length), trackRequests);
  await page.getByRole('link', { name: 'Jugar como invitado' }).click();
  await page.waitForURL('**/hub');
  await waitForAudio({ track: 'main-theme', musicSources: 4 });
  assert.equal(await page.evaluate(() => window.playedClips.filter(clip => clip.seconds > 10).length), trackRequests);
  await page.getByRole('link', { name: 'Campaña', exact: true }).click();
  await page.getByRole('dialog').getByRole('heading', { name: 'Acceso de piloto' }).waitFor();
  await page.getByRole('button', { name: 'Seguir como invitado' }).click();

  await open(origin + '/arena/index.html');
  await page.locator('#robots [data-robot="0"]').click();
  await waitForAudio({ track: 'critical', combatMode: false });
  await page.locator('#quick-practice').click();
  await waitForAudio({ track: 'academy', combatMode: true, effectsPrepared: 42, musicSources: 4 });
  await page.waitForFunction(() => !document.querySelector('#announcement').textContent.trim());
  await page.locator('#pause').click();
  await waitForAudio({ track: null, combatMode: false });
  await page.locator('[data-command=resume]').click();
  await waitForAudio({ track: 'academy', combatMode: true, blockedColdRequests: 0 });

  await open(origin + '/workshop/index.html');
  await page.getByRole('button', { name: 'Poner música' }).click();
  await waitForAudio({ track: 'workshop', combatMode: false });
  await page.getByRole('button', { name: 'Silenciar música' }).click();
  await waitForAudio({ track: null });

  // The same Arena adapter receives these values from impact events and fixed-step motion.
  const result = await page.evaluate(async () => {
    const { AudioFX } = await import('/legacy/audio.js');
    const { audioSession } = await import('/assets/audio-session.js');
    const audio = new AudioFX();
    audio.setScene('countdown');
    await new Promise((resolve, reject) => {
      const start = performance.now();
      const wait = setInterval(() => {
        if (audioSession.diagnostics().track === 'arena') { clearInterval(wait); resolve(); }
        else if (performance.now() - start > 25_000) { clearInterval(wait); reject(new Error('Arena track did not start: ' + JSON.stringify(audioSession.diagnostics()))); }
      }, 50);
    });
    const pressure = [0, .55, .87];
    const layers = pressure.map(value => {
      audio.setScene('active', .5, value);
      return [audio.arrangement, audioSession.diagnostics().intensity, audioSession.diagnostics().track];
    });
    audio.setNarrating(true);
    const narration = audioSession.diagnostics().ducking;
    audio.setNarrating(false);
    const restored = audioSession.diagnostics().ducking;
    const shot = audio.play('cannon-launch');
    const impact = audio.play('heavy');
    const rig = audioSession.diagnostics();
    audio.dispose();
    return { layers, narration, restored, shot, impact, rig, released: audioSession.diagnostics() };
  });
  assert.deepEqual(result.layers.map(([name]) => name), ['Ronda', 'Presión', 'Sobrecarga']);
  assert.ok(result.layers.every(([_, intensity, track], index) =>
    track === 'arena' && (!index || intensity > result.layers[index - 1][1])));
  assert.equal(result.narration, .32);
  assert.equal(result.restored, 1);
  assert.ok(result.shot && result.impact);
  assert.equal(result.rig.blockedColdRequests, 0);
  assert.ok(result.rig.activeSfx <= result.rig.maxSfxVoices);
  assert.equal(result.released.track, null);
  assert.deepEqual(errors, []);
  console.log('PASS | native Web Audio 1.4.0 integrity, opening, menu, workshop, Arena, pressure, effects, ducking and pause');
} finally {
  await browser.close();
}
