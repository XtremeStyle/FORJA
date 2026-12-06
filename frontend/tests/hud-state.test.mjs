import test from 'node:test';
import assert from 'node:assert/strict';
import { combatCondition } from '../public/arena/hud-state.js';

test('combat HUD reports the most urgent real robot state first', () => {
  assert.deepEqual(combatCondition({ hp: 0, flipTimer: 1, damageStage: 3, charge: 1 }), { label: 'BAJA', state: 'critical' });
  assert.deepEqual(combatCondition({ hp: 20, flipTimer: .5, damageStage: 3, charge: 1 }), { label: 'VOLCADO · RECUPÉRATE', state: 'warning' });
  assert.deepEqual(combatCondition({ hp: 20, flipTimer: 0, damageStage: 2, charge: 1 }), { label: 'SISTEMA CRÍTICO', state: 'critical' });
  assert.deepEqual(combatCondition({ hp: 20, flipTimer: 0, damageStage: 1, charge: .8 }), { label: 'BLINDAJE DAÑADO', state: 'warning' });
  assert.deepEqual(combatCondition({ hp: 20, flipTimer: 0, damageStage: 0, charge: .8 }), { label: 'MECANISMO LISTO', state: 'ready' });
  assert.deepEqual(combatCondition({ hp: 20, flipTimer: 0, damageStage: 0, charge: .2 }), { label: '', state: 'normal' });
});
