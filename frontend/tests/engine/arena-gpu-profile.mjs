import { chromium } from 'playwright-core';

const origin = process.env.FORJA_BROWSER_URL || 'http://127.0.0.1:4200';
const executablePath = process.env.FORJA_CHROMIUM_PATH || '/usr/bin/chromium';
const durationSeconds = Math.max(30, Number(process.env.FORJA_ARENA_PROFILE_SECONDS || 30));
const renderers = (process.env.FORJA_PROFILE_RENDERERS || 'legacy,three').split(',').map(value => value.trim()).filter(Boolean);
if (!renderers.length || renderers.some(renderer => !['legacy', 'three'].includes(renderer)) || new Set(renderers).size !== renderers.length) {
  throw new Error('FORJA_PROFILE_RENDERERS accepts unique values from: legacy,three');
}

const browser = await chromium.launch({
  headless: false,
  executablePath,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--ignore-gpu-blocklist', '--disable-software-rasterizer'],
});
try {
  for (const renderer of renderers) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error' && !message.text().includes('status of 401 (Unauthorized)')) errors.push(`console: ${message.text()}`); });
    page.on('response', response => {
      if (response.status() >= 400 && /\.(js|wasm)(\?|$)/.test(response.url())) errors.push(`HTTP ${response.status()}: ${response.url()}`);
    });
    await page.goto(`${origin}/arena/index.html?renderer=${renderer}`, { waitUntil: 'domcontentloaded' });
    await page.bringToFront();
    await page.locator('#quick-practice').waitFor({ state: 'visible' });
    await page.locator('#quick-practice').click();
    await page.waitForFunction(() => /\d+\s+FPS/.test(document.querySelector('#perf')?.textContent || ''), null, { timeout: 30_000 });
    await page.waitForTimeout(15_000);
    const metadata = await page.locator('#game').evaluate(canvas => {
      const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
      const ext = gl?.getExtension('WEBGL_debug_renderer_info');
      return {
        renderer: canvas.dataset.renderer,
        width: canvas.width,
        height: canvas.height,
        glRenderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : null,
        dpr: devicePixelRatio,
      };
    });
    const samples = [];
    for (let second = 0; second < durationSeconds; second++) {
      samples.push(await page.evaluate(() => ({
        atSeconds: Math.round(performance.now() / 1000),
        hud: document.querySelector('#perf')?.textContent || '',
        drawCalls: Number(document.querySelector('#perf')?.dataset.drawCalls),
        triangles: Number(document.querySelector('#perf')?.dataset.triangles),
        heapBytes: performance.memory?.usedJSHeapSize ?? null,
      })));
      await page.waitForTimeout(1000);
    }
    const fps = samples.map(sample => Number(sample.hud.match(/(\d+)\s+FPS/)?.[1])).filter(Number.isFinite).sort((a, b) => a - b);
    const drawCalls = samples.map(sample => sample.drawCalls).filter(Number.isFinite).sort((a, b) => a - b);
    const triangles = samples.map(sample => sample.triangles).filter(Number.isFinite).sort((a, b) => a - b);
    const heaps = samples.map(sample => sample.heapBytes).filter(Number.isFinite);
    const percentile = p => fps[Math.min(fps.length - 1, Math.floor((fps.length - 1) * p))] ?? null;
    const metricSummary = values => ({ median: values[Math.floor((values.length - 1) * .5)] ?? null, p95: values[Math.floor((values.length - 1) * .95)] ?? null, max: values.at(-1) ?? null });
    console.log(JSON.stringify({
      renderer,
      mode: 'quick-practice vs IA',
      durationSeconds,
      metadata,
      samples: samples.length,
      fps: { min: fps[0] ?? null, median: percentile(.5), p10: percentile(.1), p90: percentile(.9), max: fps.at(-1) ?? null },
      renderWork: { drawCalls: metricSummary(drawCalls), triangles: metricSummary(triangles) },
      heapBytes: { min: heaps.length ? Math.min(...heaps) : null, max: heaps.length ? Math.max(...heaps) : null },
      errors,
    }));
    await page.close();
    if (!samples.length || fps.length !== samples.length || drawCalls.length !== samples.length || triangles.length !== samples.length || errors.length) process.exitCode = 1;
  }
} finally {
  await browser.close();
}
