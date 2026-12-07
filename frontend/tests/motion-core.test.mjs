import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadArenaModule } from './helpers/load-game-core.mjs';
const { stepChassisMotion } = await loadArenaModule('motion-core');

const bot = (values = {}) => ({
  x: 0, z: 0, y: 0, vx: 0, vz: 0, face: 0, wheel: 0, hp: 100, flipTimer: 0,
  buffs: { nitro: 0 }, m: { hp: 100, speed: 5, scale: 1 }, ...values,
});
const arena = obstacles => ({ obstacles });

test('arcade movement applies fixed-step acceleration, heading and wheel phase', () => {
  const chassis = bot();
  const result = stepChassisMotion(chassis, { throttle: 1, turn: 0 }, 1 / 60, { arena: arena([]), boost: false });
  assert.equal(result.drive, 1);
  assert.equal(result.speed, 5);
  assert.ok(Math.abs(chassis.vz - 5 * (1 / 60) * 3.7) < 1e-12);
  assert.ok(Math.abs(chassis.z - chassis.vz / 60) < 1e-12);
  assert.equal(chassis.wheel, 0.25);
  assert.deepEqual(result.boundaryHits, []);
});

test('boost and nitro preserve the existing speed cap and incapacitated movement rule', () => {
  const chassis = bot({ buffs: { nitro: 1 }, flipTimer: 1 });
  const result = stepChassisMotion(chassis, { throttle: 1, turn: 0 }, 1 / 60, { arena: arena([]), boost: true });
  assert.equal(result.speed, 5 * 1.45);
  assert.equal(result.drive, 0);
  assert.equal(chassis.wheel, 0);
});

test('arcade perimeter clamps and reflects velocity with a bounded impulse', () => {
  const chassis = bot({ x: 9.05, vx: 4, face: Math.PI / 2 });
  const result = stepChassisMotion(chassis, { throttle: 1, turn: 0 }, 1 / 60, { arena: arena([]), boost: false });
  assert.ok(chassis.x <= 10 - chassis.m.scale * 0.94);
  assert.equal(chassis.vx, -(4 + (5 - 4) * ((1 / 60) * 3.7)) * 0.42);
  assert.deepEqual(result.boundaryHits, [{ x: chassis.x, z: chassis.z }]);
});

test('arena obstacle response separates along the shallowest overlap axis', () => {
  const chassis = bot({ x: 0.5, z: 0, vx: -1 });
  stepChassisMotion(chassis, { throttle: 0, turn: 0 }, 1 / 60, { arena: arena([[0, 0, 1, 1]]), boost: false });
  assert.equal(chassis.x, 1.44);
  assert.ok(Math.abs(chassis.vx - (1 - (1 / 60) * 2.8) * 0.5) < 1e-12);
});

test('injected physics receives motion intent and owns positional integration', () => {
  const chassis = bot(), calls = [];
  const physics = { drive: (...args) => calls.push(args) };
  const result = stepChassisMotion(chassis, { throttle: 1, turn: 0 }, 1 / 60, { physics, arena: arena([]), boost: false });
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0].slice(1), [0, 5, (1 / 60) * 3.7]);
  assert.equal(chassis.x, 0);
  assert.equal(chassis.z, 0);
  assert.deepEqual(result.boundaryHits, []);
});
