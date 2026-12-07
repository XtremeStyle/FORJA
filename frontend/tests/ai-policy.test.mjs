import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ArenaAIPolicy } from '../public/legacy/ai-policy.js';

const pilot = (values = {}) => ({
  x: 0, z: 0, vx: 0, vz: 0, face: 0, hp: 100, energy: 100, charge: 0.5, flipTimer: 0,
  m: { hp: 100 }, ...values,
});
const context = (simTime = 1, pickups = []) => ({ simTime, pickups, canCollect: () => true });

test('AI policies return the stable control contract and reset their intent', () => {
  const policy = new ArenaAIPolicy('normal'), self = pilot(), opponent = pilot({ x: 5 });
  const first = policy.decide(self, opponent, context());
  assert.deepEqual(Object.keys(first).sort(), ['action', 'boost', 'recover', 'throttle', 'turn']);
  assert.equal(typeof first.throttle, 'number');
  assert.equal(typeof first.turn, 'number');
  assert.equal(first.recover, true);
  policy.reset();
  assert.deepEqual(policy.decide(self, opponent, context()), first);
});

test('easy AI leaves pickups alone and has a deliberate recovery cadence', () => {
  const policy = new ArenaAIPolicy('easy'), self = pilot({ flipTimer: 1 });
  const opponent = pilot({ x: 4 });
  assert.equal(policy.decide(self, opponent, context(Math.PI / 6)).recover, true);
  assert.equal(policy.decide(self, opponent, context(Math.PI / 2)).recover, false);
  self.flipTimer = 0;
  const controls = policy.decide(self, opponent, context(2, [{ x: 0, z: 0, cooldown: 0, type: { id: 'repair' } }]));
  assert.equal(controls.boost, false);
  assert.equal(controls.recover, true);
});

test('normal AI targets a valuable repair pickup when damaged', () => {
  const policy = new ArenaAIPolicy('normal');
  const self = pilot({ x: 0, z: 0, hp: 20 }), opponent = pilot({ x: 7, z: 0 });
  const repair = { x: 2, z: 4, cooldown: 0, type: { id: 'repair' } };
  const controls = policy.decide(self, opponent, context(1, [repair]));
  assert.equal(controls.action, false);
  assert.equal(controls.boost, false);
  assert.ok(controls.turn > 0);
});

test('hard AI anticipates opponent velocity while choosing a duel line', () => {
  const policy = new ArenaAIPolicy('hard');
  const self = pilot({ x: -6, face: 0 }), opponent = pilot({ x: 2, z: 0, vx: 0, vz: 3 });
  const controls = policy.decide(self, opponent, context());
  assert.ok(controls.turn > 0);
  assert.equal(controls.action, true);
  assert.equal(controls.recover, true);
});

test('AI ignores unavailable pickups and clamps every movement command', () => {
  const policy = new ArenaAIPolicy('normal'), self = pilot({ x: -7, face: Math.PI }), opponent = pilot({ x: 7 });
  const pickups = [{ x: -7, z: 0, cooldown: 4, type: { id: 'repair' } }];
  const controls = policy.decide(self, opponent, context(1, pickups));
  assert.ok(controls.throttle >= 0 && controls.throttle <= 1);
  assert.ok(controls.turn >= -1 && controls.turn <= 1);
  assert.equal(controls.action, true);
});

test('AI cools its turbo before overheat and waits for the reset threshold', () => {
  const policy = new ArenaAIPolicy('hard');
  const self = pilot({ face: 0, heat: 69 });
  const opponent = pilot({ z: 6 });
  assert.equal(policy.decide(self, opponent, context()).boost, true);
  self.heat = 70;
  assert.equal(policy.decide(self, opponent, context(1.1)).boost, false);
  self.heat = 43;
  assert.equal(policy.decide(self, opponent, context(1.2)).boost, false);
  self.heat = 42;
  assert.equal(policy.decide(self, opponent, context(1.3)).boost, true);
  policy.reset();
  assert.equal(policy.decide(self, opponent, context(1.4)).boost, true);
});
