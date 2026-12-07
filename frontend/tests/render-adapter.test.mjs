import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadArenaModule } from './helpers/load-game-core.mjs';

const { adaptRenderAdapter } = await loadArenaModule('render-adapter');
const validAdapter = (overrides = {}) => ({
  kind: 'test', opaque: {}, transparent: [], reset() {}, draw() {}, box() {}, frame() {}, dispose() {}, ...overrides,
});

test('renderer adapter preserves identity and optional capabilities', () => {
  const renderer = validAdapter({ cacheStatic() {}, metrics: () => ({ drawCalls: 3, triangles: 9 }) });
  assert.equal(adaptRenderAdapter(renderer), renderer);
  assert.deepEqual(adaptRenderAdapter(renderer).metrics(), { drawCalls: 3, triangles: 9 });
});

test('renderer adapter rejects missing draw contract methods at the boundary', () => {
  assert.throws(() => adaptRenderAdapter(validAdapter({ frame: undefined })), /missing methods: frame/);
  assert.throws(() => adaptRenderAdapter(null), /must be an object/);
});

test('renderer adapter validates render queues and optional hooks', () => {
  assert.throws(() => adaptRenderAdapter(validAdapter({ transparent: {} })), /transparent queue must be an array/);
  assert.throws(() => adaptRenderAdapter(validAdapter({ cacheStatic: true })), /cacheStatic must be a function/);
});
