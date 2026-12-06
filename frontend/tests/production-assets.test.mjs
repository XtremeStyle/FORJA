import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync, mkdtempSync, mkdirSync, copyFileSync, rmSync } from 'node:fs';
import { join, dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { auditPublish, LEGACY_RUNTIME } from '../scripts/audit-publish.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const assets = JSON.parse(readFileSync(join(root, 'angular.json'), 'utf8')).projects.forja.architect.build.options.assets;
function list(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => entry.isDirectory() ? list(join(dir, entry.name)) : [join(dir, entry.name)]);
}
function stage(t) {
  const dir = mkdtempSync(join(tmpdir(), 'forja-production-assets-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (const file of list(join(root, 'public'))) {
    const name = relative(join(root, 'public'), file).replaceAll('\\', '/');
    if (name.endsWith('/package.json') || name === 'package.json') continue;
    if (name.startsWith('legacy/') && !LEGACY_RUNTIME.includes(name.slice(7))) continue;
    const target = join(dir, name); mkdirSync(dirname(target), { recursive: true }); copyFileSync(file, target);
  }
  const arenaRuntime = join(root, 'build/arena/runtime');
  if (existsSync(arenaRuntime)) for (const file of list(arenaRuntime)) {
    const name = relative(arenaRuntime, file), target = join(dir, 'arena/runtime', name);
    mkdirSync(dirname(target), { recursive: true }); copyFileSync(file, target);
  }
  return dir;
}
test('Angular asset declaration matches the production runtime allowlist', () => {
  assert.deepEqual(assets[0], {glob:'**/*',input:'public',output:'/',ignore:['legacy/**','**/package.json']});
  assert.deepEqual(assets[1], {glob:'**/*',input:'build/arena/runtime',output:'/arena/runtime'});
  assert.deepEqual(assets.slice(2).map(e=>e.glob).sort(), [...LEGACY_RUNTIME].sort());
  assert.ok(assets.slice(2).every(e=>e.input==='public/legacy'&&e.output==='/legacy/'));
});
test('staged production assets keep the shared renderer and exclude obsolete UI', t => {
  const dir=stage(t);
  assert.deepEqual(readdirSync(join(dir,'legacy')).sort(), [...LEGACY_RUNTIME].sort());
  assert.ok(existsSync(join(dir,'arena/index.html')));
  assert.ok(existsSync(join(dir,'workshop/modules.html')));
  assert.deepEqual(auditPublish(dir,{production:true}).failures,[]);
});
test('staged JS static relative imports resolve without the standalone legacy UI', t => {
  const dir=stage(t);
  for (const file of list(dir).filter(f=>f.endsWith('.js'))) {
    const content=readFileSync(file,'utf8');
    const imports=content.matchAll(/(?:^|;|\n)\s*(?:import|export)\s+[^;\n]*?\sfrom\s*['"](\.[^'"]+)['"]/g);
    for (const match of imports) assert.ok(existsSync(resolve(dirname(file),match[1])), `${relative(dir,file)} -> ${match[1]}`);
  }
});
