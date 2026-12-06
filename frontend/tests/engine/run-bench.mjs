import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { resolve } from 'node:path';

const root = resolve(new URL('../..', import.meta.url).pathname);
const profile = process.env.FORJA_BENCH_PROFILE || 'swiftshader';
if (!['swiftshader', 'hardware'].includes(profile)) throw new Error('FORJA_BENCH_PROFILE must be swiftshader or hardware');
const seconds = Math.max(60, Number(process.env.FORJA_BENCH_SECONDS || 60));
const warmup = Math.max(15, Number(process.env.FORJA_BENCH_WARMUP_SECONDS || 15));
const repetitions = Math.max(1, Number(process.env.FORJA_BENCH_REPETITIONS || 3));
const candidates = [
  ['playcanvas', 'rapier'],
  ['playcanvas', 'ammo'],
  ['three', 'rapier'],
  ['babylon', 'havok'],
];
const requestedCandidates = process.env.FORJA_BENCH_CANDIDATES?.split(',').filter(Boolean);
const selectedCandidates = requestedCandidates
  ? candidates.filter(([renderer, physics]) => requestedCandidates.includes(`${renderer}+${physics}`))
  : candidates;
if (!selectedCandidates.length) throw new Error('No valid engine candidates selected');
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--config', 'tests/engine/vite.config.js'], { cwd: root, stdio: 'ignore' });
let browser;
try {
  let ready = false;
  for (let i = 0; i < 80; i++) {
    try { const r = await fetch('http://127.0.0.1:4173'); if (r.ok) { ready = true; break; } } catch {}
    await delay(250);
  }
  if (!ready) throw new Error('Engine lab dev server failed to start');
  const browserArgs = profile === 'hardware'
    ? ['--no-sandbox', '--disable-dev-shm-usage', '--ignore-gpu-blocklist', '--disable-software-rasterizer']
    : ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
  browser = await chromium.launch({ executablePath: '/usr/bin/chromium', headless: profile !== 'hardware', args: browserArgs });
  const results = [];
  for (const [renderer, physics] of selectedCandidates) {
    for (let repetition = 1; repetition <= repetitions; repetition++) {
      const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
      const errors = [];
      let moduleBytes = 0;
      page.on('pageerror', e => errors.push(String(e)));
      page.on('console', message => { if (message.type() === 'error') errors.push(`console: ${message.text()}`); });
      page.on('requestfailed', request => errors.push(`request failed: ${request.url()} (${request.failure()?.errorText || 'unknown'})`));
      page.on('response', async response => {
        if (response.status() >= 400) errors.push(`HTTP ${response.status()}: ${response.url()}`);
        if (/\.(js|wasm)(\?|$)/.test(response.url())) try { moduleBytes += (await response.body()).byteLength; } catch {}
      });
      const startedAt = Date.now();
      await page.goto(`http://127.0.0.1:4173/?renderer=${renderer}&physics=${physics}&seconds=${seconds}&warmup=${warmup}`, { waitUntil: 'domcontentloaded' });
      if (profile === 'hardware') await page.bringToFront();
      try {
        await page.waitForFunction(() => window.__BENCH_RESULT__ || window.__BENCH_ERROR__, null, { timeout: (seconds + warmup + 90) * 1000 });
      } catch (error) {
        const diagnostics = await page.evaluate(() => ({
          readyState: document.readyState,
          visibility: document.visibilityState,
          loading: document.querySelector('#loading')?.textContent,
          benchmarkError: window.__BENCH_ERROR__ || null,
          canvas: (() => { const c = document.querySelector('canvas'); return c ? { width: c.width, height: c.height, rect: c.getBoundingClientRect().toJSON(), webgl2: !!c.getContext('webgl2') } : null; })(),
        })).catch(e => ({ evaluationError: String(e) }));
        throw new Error(`${error.message}; benchmark diagnostics: ${JSON.stringify(diagnostics)}; browser errors: ${JSON.stringify(errors)}`);
      }
      const result = await page.evaluate(() => window.__BENCH_RESULT__ || { error: window.__BENCH_ERROR__ });
      result.renderer = renderer;
      result.physics = physics;
      result.repetition = repetition;
      result.errors = errors;
      result.moduleBytes = moduleBytes;
      result.wallSeconds = (Date.now() - startedAt) / 1000;
      results.push(result);
      await page.close();
      console.log(JSON.stringify(result));
    }
  }
  const report = {
    generatedAt: new Date().toISOString(),
    machine: { platform: process.platform, arch: process.arch },
    browser: profile === 'hardware' ? 'Chromium headed WebGL2 (renderer reported per candidate)' : 'Chromium SwiftShader WebGL2 (software renderer)',
    viewport: { width: 1280, height: 720, deviceScaleFactor: 1 },
    warmupSeconds: warmup,
    measuredSeconds: seconds,
    repetitions,
    artifacts: 'stdout only; no screenshots or videos written',
    candidates: results,
  };
  console.log(JSON.stringify(report, null, 2));
  if (results.length !== selectedCandidates.length * repetitions || results.some(r => r.error || r.disposeError || r.errors?.length)) process.exitCode = 1;
} finally {
  await browser?.close();
  server.kill('SIGTERM');
}
