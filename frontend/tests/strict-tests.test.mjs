import test from 'node:test';
import assert from 'node:assert/strict';
import { validateTap } from '../scripts/strict-tests.mjs';

const report = (updates = {}) => Object.entries({ tests: 3, pass: 3, fail: 0, cancelled: 0, skipped: 0, todo: 0, ...updates })
  .map(([key, value]) => `# ${key} ${value}`).join('\n');

test('strict TAP gate accepts only a complete green suite', () => assert.equal(validateTap(report(), 0).pass, 3));
test('strict TAP gate rejects a skipped test despite successful exit', () => assert.throws(() => validateTap(report({ pass: 2, skipped: 1 }), 0)));
test('strict TAP gate rejects TODO even if the process exits successfully', () => assert.throws(() => validateTap(report({ pass: 2, todo: 1 }), 0)));
test('strict TAP gate rejects failures and cancellations', () => {
  assert.throws(() => validateTap(report({ pass: 2, fail: 1 }), 0));
  assert.throws(() => validateTap(report({ pass: 2, cancelled: 1 }), 0));
});
test('strict TAP gate rejects incomplete summaries or unsuccessful exit', () => {
  assert.throws(() => validateTap(report().replace('# skipped 0\n', ''), 0));
  assert.throws(() => validateTap(report() + '\n# tests 3', 0));
  assert.throws(() => validateTap(report(), 1));
});
test('strict TAP gate rejects an empty suite', () => assert.throws(() => validateTap(report({ tests: 0, pass: 0 }), 0)));
