import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Game } from '../public/legacy/engine.js';
import { FurnaceTrial } from '../public/arena/furnace-trial.js';

const originalOrder = () => new FurnaceTrial(() => .999);

test('scan reveals the next relay once without spending a turn or a relay', () => {
  const trial = originalOrder();
  assert.equal(trial.state.scanned, null);
  assert.equal(trial.scan(), true);
  assert.equal(trial.state.scanned, 'hot');
  assert.equal(trial.scan(), false);
  assert.equal(trial.state.hot, 3);
  assert.equal(trial.state.turn, 0);
  assert.equal(trial.route('rival'), true);
  assert.deepEqual(trial.state.heat, [0, 1]);
  assert.equal(trial.state.scanned, null);
  assert.equal(trial.route('self'), false);
  assert.equal(trial.rivalMove(), true);
});

test('keeping a cold relay retains the turn; resolving a hot relay changes it', () => {
  let shuffle = 0;
  const trial = new FurnaceTrial(() => shuffle++ === 0 ? 0 : .999);
  for (let index = 0; index < 3; index++) {
    assert.equal(trial.route('self'), true);
    assert.equal(trial.state.turn, 0);
    assert.deepEqual(trial.state.heat, [0, 0]);
  }
  assert.equal(trial.route('self'), true);
  assert.equal(trial.state.turn, 1);
  assert.deepEqual(trial.state.heat, [1, 0]);
});

test('the six relays resolve to a bounded local outcome and cannot be replayed', () => {
  const trial = originalOrder();
  for (let index = 0; index < 6 && !trial.outcome; index++) {
    if (trial.state.turn === 0) assert.equal(trial.route('self'), true);
    else assert.equal(trial.rivalMove(), true);
  }
  const { hot, cool, moves, heat, outcome } = trial.state;
  assert.equal(moves.length + hot + cool, 6);
  assert.equal(moves.filter(move => move.chip === 'hot').length, heat[0] + heat[1]);
  assert.equal(outcome, heat[0] < heat[1] ? 'pilot' : heat[1] < heat[0] ? 'rival' : 'draw');
  assert.equal(trial.rivalMove(), false);
  assert.equal(trial.route('rival'), false);
  assert.equal(trial.scan(), false);
});


test('the furnace outcome affects only the disadvantaged pilot in the first boss round', () => {
  const config = { campaignBoss: {}, furnaceOutcome: 'pilot' };
  const firstRound = { config, round: 1 };
  assert.equal(Game.prototype.initialHeat.call(firstRound, 0), 0);
  assert.equal(Game.prototype.initialHeat.call(firstRound, 1), 62);
  assert.equal(Game.prototype.initialHeat.call({ ...firstRound, round: 2 }, 1), 0);
  assert.equal(Game.prototype.initialHeat.call({ ...firstRound, config: { furnaceOutcome: 'pilot' } }, 1), 0);
});
