import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, symlinkSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { auditPublish } from '../scripts/audit-publish.mjs';

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'forja-publish-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}
test('publish accepts lightweight application assets', t => {
  const dir = fixture(t); writeFileSync(join(dir, 'index.html'), '<h1>FORJA</h1>');
  const result = auditPublish(dir); assert.equal(result.fileCount, 1); assert.equal(result.raw, 14); assert.deepEqual(result.failures, []);
});
test('publish rejects evidence, secrets and compiled review artifacts', t => {
  const dir = fixture(t); writeFileSync(join(dir, 'index.html'), 'ok');
  mkdirSync(join(dir, 'docs')); writeFileSync(join(dir, 'docs', 'private.md'), 'private');
  for (const name of ['.env.local', 'review.jar', 'data.db', 'FORJA_Audio_Preview.wav', 'intro-frame-51.png', 'main.js.map']) writeFileSync(join(dir, name), 'fixture');
  assert.equal(auditPublish(dir).failures.length, 7);
});
test('publish refuses links without reading the target', t => {
  const dir = fixture(t); writeFileSync(join(dir, 'index.html'), 'ok');
  symlinkSync(join(dir, 'index.html'), join(dir, 'link.html'));
  assert.match(auditPublish(dir).failures.join(' '), /Symlink/);
});
test('publish refuses an oversized individual asset', t => {
  const dir = fixture(t); writeFileSync(join(dir, 'huge.bin'), Buffer.alloc(512 * 1024 + 1));
  const result = auditPublish(dir); assert.match(result.failures.join(' '), /File exceeds budget/); assert.equal(result.gzipEstimate, null);
});
test('publish refuses total size beyond budget even with small individual files', t => {
  const dir = fixture(t); for (let i = 0; i < 4; i++) writeFileSync(join(dir, `file${i}.bin`), Buffer.alloc(400 * 1024));
  assert.match(auditPublish(dir).failures.join(' '), /Total size exceeds budget/);
});
test('publish refuses empty tree', t => assert.match(auditPublish(fixture(t)).failures.join(' '), /Empty/));
test('production audit has its own explicit budget', t => {
  const dir = fixture(t); writeFileSync(join(dir, 'bundle.js'), Buffer.alloc(600 * 1024));
  assert.deepEqual(auditPublish(dir, { production: true }).failures, []);
});
test('production permits only the bounded lazy Rapier WASM exception', t => {
  const dir = fixture(t); mkdirSync(join(dir, 'arena', 'runtime', 'assets'), { recursive: true });
  const wasm = join(dir, 'arena', 'runtime', 'assets', 'rapier_wasm3d_bg-a1b2c3d4.wasm');
  writeFileSync(wasm, Buffer.alloc(3 * 1024 * 1024));
  assert.deepEqual(auditPublish(dir, { production: true }).failures, []);
  assert.match(auditPublish(dir).failures.join(' '), /File exceeds budget/);
  writeFileSync(join(dir, 'arena', 'runtime', 'assets', 'other.wasm'), Buffer.alloc(2 * 1024 * 1024));
  assert.match(auditPublish(dir, { production: true }).failures.join(' '), /File exceeds budget/);
  writeFileSync(wasm, Buffer.alloc(3.6 * 1024 * 1024));
  const oversized = auditPublish(dir, { production: true });
  assert.match(oversized.failures.join(' '), /File exceeds budget/);
});

test('production refuses the obsolete standalone login and review UI', t => {
  const dir = fixture(t); mkdirSync(join(dir, 'legacy'));
  writeFileSync(join(dir, 'index.html'), 'ok');
  writeFileSync(join(dir, 'legacy', 'engine.js'), 'runtime');
  for (const name of ['index.html', 'auth.js', 'app.js', 'shell.html']) writeFileSync(join(dir, 'legacy', name), 'review-only');
  assert.deepEqual(auditPublish(dir).failures, []);
  const result = auditPublish(dir, { production: true });
  assert.equal(result.failures.length, 4);
  assert.ok(result.failures.every(x => x.includes('Review-only asset')));
});
test('production refuses private handoff files even outside docs', t => {
  const dir = fixture(t); writeFileSync(join(dir, 'index.html'), 'ok');
  for (const name of ['DEVELOPER_CONTEXT.md', 'AGENTS.md', 'CODEX_START_HERE.md', 'MANIFEST.sha256', 'package.json']) writeFileSync(join(dir, name), 'fixture');
  assert.equal(auditPublish(dir, { production: true }).failures.length, 5);
});
