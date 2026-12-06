/** Node's exit status alone does not reject skipped/todo tests. */
import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const counters = ['tests', 'pass', 'fail', 'cancelled', 'skipped', 'todo'];

export function validateTap(output, status) {
  if (status !== 0) throw new Error(`Node test process failed (exit ${status})`);
  const counts = {};
  for (const key of counters) {
    const matches = [...output.matchAll(new RegExp(`^# ${key} (\\d+)\\r?$`, 'gm'))];
    if (matches.length !== 1) throw new Error(`Missing or ambiguous TAP counter: ${key}`);
    counts[key] = Number(matches[0][1]);
    if (!Number.isSafeInteger(counts[key])) throw new Error(`Invalid TAP counter: ${key}`);
  }
  if (counts.tests === 0 || counts.pass !== counts.tests ||
      ['fail', 'cancelled', 'skipped', 'todo'].some(key => counts[key] !== 0)) {
    throw new Error(`Not all tests passed: ${JSON.stringify(counts)}`);
  }
  return counts;
}

function main() {
  const directory = join(here, '../tests');
  const files = process.argv.length > 2 ? process.argv.slice(2) :
    readdirSync(directory).filter(name => name.endsWith('.test.mjs')).sort().map(name => join(directory, name));
  if (!files.length) throw new Error('No test files found');
  const result = spawnSync(process.execPath, ['--test', '--test-reporter=tap', ...files], {
    encoding: 'utf8', maxBuffer: 16 * 1024 * 1024,
  });
  process.stdout.write(result.stdout ?? '');
  process.stderr.write(result.stderr ?? '');
  if (result.error) throw result.error;
  const counts = validateTap(result.stdout ?? '', result.status);
  console.log(`QUALITY PASS: ${counts.pass}/${counts.tests}; zero failures, cancellations, skips or TODOs.`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { main(); } catch (error) { console.error(`QUALITY FAIL: ${error.message}`); process.exitCode = 1; }
}
