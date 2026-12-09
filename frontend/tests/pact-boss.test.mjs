import assert from 'node:assert/strict';
import test from 'node:test';
import { PACT_BOSS, pactTactics } from '../public/legacy/pact-boss.js';

const boss = { m: PACT_BOSS, hp: PACT_BOSS.hp, x: 0, z: 0, energy: 100, face: 0 };
const opponent = { x: 0, z: 6 };
const input = { throttle: 0, turn: 0, action: false, boost: false };

test('Lucifer pursues and charges even when the fallback AI is idle', () => {
 const tactic = pactTactics(boss, opponent, input, .4);
 assert.equal(tactic.phase, 0);
 assert.equal(tactic.controls.throttle, 1);
 assert.equal(tactic.controls.action, true);
 assert.equal(tactic.controls.boost, true);
 assert.ok(pactTactics(boss, { x: 6, z: 0 }, input, .4).controls.turn > .5);
});

test('Lucifer feints in the third phase and closes more aggressively in the final phase', () => {
 const nearby = { x: 0, z: 2.7 };
 const feint = pactTactics({ ...boss, hp: 69 }, nearby, input, .2);
 assert.equal(feint.phase, 2);
 assert.ok(feint.controls.throttle < 0);
 assert.equal(feint.controls.action, false);
 const final = pactTactics({ ...boss, hp: 30 }, nearby, input, .2);
 assert.equal(final.phase, 3);
 assert.equal(final.controls.boost, true);
 assert.equal(final.controls.action, true);
});
