import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PACT_BOSS, pactTactics } from '../public/legacy/pact-boss.js';

test('pact rival transitions through four visible tactics without changing base combat resources', () => {
  const input = { throttle: 1, turn: 0, action: true, boost: true, recover: true };
  const opponent = { x: 1, z: 0, charge: .8 };
  const rival = { x: 0, z: 0, hp: PACT_BOSS.hp, m: PACT_BOSS, flipTimer: 0 };
  assert.equal(pactTactics(rival, opponent, input, 0).controls.boost, false);
  const feint = pactTactics({ ...rival, hp: PACT_BOSS.hp * .75 }, opponent, input, 0);
  assert.equal(feint.phase, 1);
  assert.ok(feint.controls.throttle < 0);
  const pulse = { ...rival, hp: PACT_BOSS.hp * .5 };
  assert.equal(pactTactics(pulse, opponent, input, 1).controls.action, false);
  assert.equal(pactTactics(pulse, opponent, input, 2).controls.action, true);
  const final = pactTactics({ ...rival, hp: PACT_BOSS.hp * .25 }, opponent, input, 0);
  assert.equal(final.phase, 3);
  assert.deepEqual(final.controls, input);
});
