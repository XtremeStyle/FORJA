import assert from 'node:assert/strict';
import { test } from 'node:test';
import { resolvePlayerControls } from '../public/legacy/input-core.js';

const request = (i, values = {}) => ({ pilot: { i }, mode: 'local', keys: new Set(), ...values });

test('keyboard mapping produces the existing P1 and P2 directions and actions', () => {
  assert.deepEqual(resolvePlayerControls(request(0, { keys: new Set(['KeyW', 'KeyA', 'KeyF', 'KeyR', 'KeyQ']) })), {
    throttle: 1, turn: 1, action: true, recover: true, boost: true,
  });
  assert.deepEqual(resolvePlayerControls(request(1, { keys: new Set(['ArrowDown', 'ArrowRight', 'KeyJ', 'KeyK', 'KeyL']) })), {
    throttle: -1, turn: -1, action: true, recover: true, boost: true,
  });
});

test('one-frame pressed keys still register actions without allocating merged key state', () => {
  assert.deepEqual(resolvePlayerControls(request(0, { pressed: new Set(['KeyF', 'KeyQ']) })), {
    throttle: 0, turn: 0, action: true, recover: false, boost: true,
  });
});

test('gamepad deadzone, axis signs, button mapping and external input stay bounded', () => {
  const controls = resolvePlayerControls(request(0, {
    gamepads: [{ axes: [0.17, -0.8], buttons: [{ pressed: true }, , { pressed: true }, , , , , { pressed: true }] }],
    external: { throttle: 0.7, turn: -0.6 },
  }));
  assert.deepEqual(controls, { throttle: 1, turn: -0.6, action: true, recover: true, boost: false });
  assert.equal(resolvePlayerControls(request(0, { gamepads: [{ axes: [0.16, 0.16] }] })).throttle, 0);
});

test('training keeps P2 neutral and non-training AI pilots remain delegated', () => {
  assert.deepEqual(resolvePlayerControls(request(1, { mode: 'training' })), {
    throttle: 0, turn: 0, action: false, recover: false, boost: false,
  });
  assert.equal(resolvePlayerControls(request(1, { mode: 'career' })), null);
});

test('missing devices and external controls return safe neutral or clamped input', () => {
  assert.deepEqual(resolvePlayerControls(request(0)), {
    throttle: 0, turn: 0, action: false, recover: false, boost: false,
  });
  assert.deepEqual(resolvePlayerControls(request(0, { external: { throttle: 8, turn: -8, action: 1 } })), {
    throttle: 1, turn: -1, action: true, recover: false, boost: false,
  });
});
