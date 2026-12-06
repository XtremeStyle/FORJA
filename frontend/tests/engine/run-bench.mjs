import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const root = resolve(new URL('../..', import.meta.url).pathname);
const out = resolve(root, '../evidence/engine-bench');
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--config', 'tests/engine/vite.config.js'], { cwd: root, stdio: 'ignore' });
let browser;
try {
  await mkdir(out, { recursive: true });
  let ready = false;
  for (let i = 0; i < 80; i++) {
    try { const r = await fetch('http://127.0.0.1:4173'); if (r.ok) { ready = true; break; } } catch {}
    await delay(250);
  }
  if (!ready) throw new Error('Engine lab dev server failed to start');
  browser = await chromium.launch({ executablePath: '/usr/bin/chromium', headless: true, args: ['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
  const results=[];
  for (const candidate of [['playcanvas','rapier'],['playcanvas','ammo'],['three','rapier']]) {
    const [renderer,physics]=candidate;
    const page=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1});
    const errors=[];let moduleBytes=0;page.on('pageerror',e=>errors.push(String(e)));page.on('response',async response=>{if(/\.(js|wasm)(\?|$)/.test(response.url()))try{moduleBytes+=(await response.body()).byteLength}catch{}});
    await page.goto(`http://127.0.0.1:4173/?renderer=${renderer}&physics=${physics}&seconds=10`,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.__BENCH_RESULT__||window.__BENCH_ERROR__,{timeout:45000});
    const result=await page.evaluate(()=>window.__BENCH_RESULT__||{error:window.__BENCH_ERROR__});
    result.errors=errors;
    result.moduleBytes=moduleBytes;
    if(!result.error){await page.locator('#hud').evaluate(el=>el.style.display='none');await page.screenshot({path:resolve(out,`${renderer}-${physics}.png`)});}
    results.push(result);await page.close();
  }
  const report={generatedAt:new Date().toISOString(),machine:{platform:process.platform,arch:process.arch},browser:'Chromium SwiftShader WebGL2 (software renderer)',candidates:results};
  await writeFile(resolve(out,'results.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify(report,null,2));
  if(results.some(r=>r.error||r.errors?.length))process.exitCode=1;
} finally { await browser?.close(); server.kill('SIGTERM'); }
