import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FixedStepClock, interpolatePose } from '../public/legacy/fixed-step.js';

test('fixed clock starts without simulating an artificial first frame', () => {
  const clock = new FixedStepClock(), steps = [];
  assert.deepEqual(clock.advance(1000, step => steps.push(step)), {
    elapsedSeconds: 0, deltaSeconds: 0, steps: 0, alpha: 0,
  });
  assert.deepEqual(steps, []);
});

test('fixed clock accumulates partial frames and emits exact simulation steps', () => {
  const clock = new FixedStepClock(), steps = [];
  clock.advance(0, step => steps.push(step));
  const frame = clock.advance(25, step => steps.push(step));
  assert.equal(frame.steps, 1);
  assert.ok(Math.abs(frame.alpha - 0.5) < 1e-9);
  assert.deepEqual(steps, [1 / 60]);
});

test('long frames clamp time and cap catch-up at nine 60 Hz updates', () => {
  const clock = new FixedStepClock(), steps = [];
  clock.advance(0, step => steps.push(step));
  const frame = clock.advance(5000, step => steps.push(step));
  assert.equal(frame.elapsedSeconds, 5);
  assert.equal(frame.deltaSeconds, 0.15);
  assert.equal(frame.steps, 9);
  assert.equal(steps.length, 9);
  assert.ok(frame.alpha >= 0 && frame.alpha < 1);
});

test('backwards timestamps do not move simulation backwards', () => {
  const clock = new FixedStepClock(), steps = [];
  clock.advance(100, step => steps.push(step));
  const frame = clock.advance(90, step => steps.push(step));
  assert.equal(frame.elapsedSeconds, 0);
  assert.equal(frame.steps, 0);
  assert.equal(steps.length, 0);
});

test('pause can stop catch-up and reset discards stale wall time', () => {
  const clock = new FixedStepClock();
  clock.advance(0, () => {});
  const frame = clock.advance(100, () => {}, () => false);
  assert.equal(frame.steps, 0);
  clock.reset();
  assert.equal(clock.advance(10_000, () => {}).steps, 0);
});

test('presentation pose interpolates positions and follows the shortest yaw arc', () => {
  const previous = { x: 0, y: 2, z: 4, face: Math.PI - 0.1, flip: 0.4, roll: -0.2, hp: 10 };
  const current = { x: 10, y: 4, z: 8, face: -Math.PI + 0.1, flip: -0.4, roll: 0.2, hp: 8 };
  const middle = interpolatePose(previous, current, 0.5);
  assert.equal(middle.x, 5);
  assert.equal(middle.y, 3);
  assert.equal(middle.z, 6);
  assert.equal(middle.hp, 8);
  assert.ok(Math.abs(Math.abs(middle.face) - Math.PI) < 1e-9);
  assert.equal(middle.flip, 0);
  assert.equal(middle.roll, 0);
});

test('presentation interpolation clamps invalid fractions to stable endpoints', () => {
  const previous = { x: 1, y: 0, z: 0, face: 0, flip: 0, roll: 0 };
  const current = { x: 3, y: 0, z: 0, face: 1, flip: 1, roll: 1 };
  assert.equal(interpolatePose(previous, current, -1).x, 1);
  assert.equal(interpolatePose(previous, current, NaN).x, 1);
  assert.equal(interpolatePose(previous, current, 2).x, 3);
});
