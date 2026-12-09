import assert from 'node:assert/strict';
import { test } from 'node:test';
import { combatArrangement } from '../public/legacy/audio.js';
import { MECHS } from '../public/legacy/data.js';
import { robot } from '../public/legacy/render3d.js';
import { CHALLENGES, simulate } from '../public/academy/challenges.js';

test('score changes tiers with hysteresis when the fight heats up and cools down', () => {
  assert.equal(combatArrangement(0, .34), 0);
  assert.equal(combatArrangement(0, .45), 1);
  assert.equal(combatArrangement(1, .35), 1);
  assert.equal(combatArrangement(1, .8), 2);
  assert.equal(combatArrangement(2, .65), 2);
  assert.equal(combatArrangement(2, .5), 1);
  assert.equal(combatArrangement(1, .15), 0);
});

test('every mechanism changes its drawing with a charge and with contact', () => {
  function matrices(model, state) {
    const draws = [];
    robot({ draw: (shape, matrix) => draws.push([shape, Array.from(matrix)]) }, { m: model, ...state }, 0);
    return draws;
  }
  for (const model of MECHS) {
    const rest = matrices(model, { charge: 0, spinAngle: 0 });
    const charged = matrices(model, { charge: .95, actionHeld: true, spinAngle: 1.4 });
    const contact = matrices(model, { active: .8, spinAngle: 2 });
    assert.notDeepEqual(rest, charged, model.id);
    assert.notDeepEqual(rest, contact, model.id);
  }
});

test('academy pinpoints the instruction and cell of a failed step', () => {
  const trial = simulate(CHALLENGES[0], ['F', 'F', 'F']);
  assert.equal(trial.reason, 'collision');
  assert.equal(trial.failedIndex, 2);
  assert.deepEqual(trial.blocked, [0, 1]);
});
