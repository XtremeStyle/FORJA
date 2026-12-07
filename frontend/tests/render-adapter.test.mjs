import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadArenaModule } from './helpers/load-game-core.mjs';

const { adaptRenderAdapter, createRenderFrame } = await loadArenaModule('render-adapter');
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

const pose = (x, z, face = 0) => ({ x, y: 0, z, face, flip: 0, roll: 0 });
const frameInput = overrides => ({
  bots: [pose(-2, 0), pose(2, 0, Math.PI)],
  previous: [pose(-3, 0), pose(3, 0, Math.PI - 0.2)],
  current: [pose(-1, 0), pose(1, 0, -Math.PI + 0.2)],
  alpha: 0.5, shared: true, mode: 'local', viewport: { width: 1600, height: 900 },
  motion: false, time: 1, shake: 0.4, arena: { accent: [0.95, 0.45, 0.15] },
  surge: { phase: 'warning' }, quality: 'auto', renderScale: 0.8, ...overrides,
});

test('render frame interpolates visuals and wraps heading without mutating pilot state', () => {
  const bots = [pose(-2, 0), pose(2, 0, Math.PI)];
  const frame = createRenderFrame(frameInput({ bots }));
  assert.equal(frame.poses[0].x, -2);
  assert.ok(Math.abs(Math.abs(frame.poses[1].face) - Math.PI) < 1e-12);
  assert.equal(bots[0].x, -2);
  assert.deepEqual(frame.fog, [0.035, 0.055, 0.075]);
  assert.equal(frame.quality, 0.8);
});

test('render frame preserves shared and split camera modes and camera overrides', () => {
  const shared = createRenderFrame(frameInput());
  assert.equal(shared.cameras.length, 1);
  assert.equal(shared.cameras[0].fov, 0.91);
  const split = createRenderFrame(frameInput({ shared: false }));
  assert.equal(split.cameras.length, 2);
  const solo = createRenderFrame(frameInput({ shared: false, mode: 'solo' }));
  assert.equal(solo.cameras.length, 1);
  const override = [{ eye: [0, 2, 4], at: [0, 0, 0], fov: 0.8 }];
  assert.equal(createRenderFrame(frameInput({ cameraOverride: override })).cameras, override);
});

test('render frame carries surge presentation and reduced-motion pulse values', () => {
  const warning = createRenderFrame(frameInput({ motion: false })).surge;
  assert.deepEqual(warning, {
    outerColor: [1, 0.48, 0.17], outerRadius: 12.4, innerRadius: 10.7,
    alpha: 0.7010000000000001, glow: 0.35, innerAlpha: 0.252,
  });
  const active = createRenderFrame(frameInput({ surge: { phase: 'active' }, motion: false })).surge;
  assert.equal(active.alpha, 0.573);
  assert.equal(createRenderFrame(frameInput({ surge: { phase: 'idle' } })).surge, null);
});
