// Audit only the deployable tree, never the historical evidence archive.
import { readdirSync, readFileSync, lstatSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const root = fileURLToPath(new URL('../', import.meta.url));
const forbidden = /(^|\/)(evidence|tests?|docs|node_modules|\.git|\.local|preview)(\/|$)|(^|\/)\.(?:env(?:\.|$)|npmrc$|netrc$)|\.(?:zip|jar|log|sql|pem|key|map|sqlite3?|db|bak|class|p12|pfx|jks)$/i;
// Keep the old standalone UI in the local preview only; the arena imports these modules.
export const LEGACY_RUNTIME = Object.freeze(['ai-policy.js', 'audio.js', 'arena-event.js', 'bot-timers.js', 'collision-core.js', 'combat-core.js', 'data.js', 'engine.js', 'fixed-step.js', 'game-core.js', 'input-core.js', 'motion-core.js', 'pact-boss.js', 'pickup-core.js', 'pilot-simulation.js', 'match-step.js', 'render3d.js', 'replay.js', 'resource-core.js', 'round-core.js', 'three-renderer.js']);
const privateHandoff = /(^|\/)(?:AGENTS\.md|CODEX_START_HERE\.md|CODEX_HANDOFF\.md|DEVELOPER_CONTEXT\.md|MANIFEST\.sha256|PROMPT_CODEX\.md|TRANSFER_AUDIT\.md|package(?:-lock)?\.json)$/i;
const evidenceMedia = /(^|\/)(?:forja[_-].*(?:preview|stage\d+)|intro-frame-\d+|\d{2}-(?:bienvenida|login|registro|mobile|hub))\.(?:png|gif|wav|mp4|webm)$/i;

export function auditPublish(directory, { production = false } = {}) {
  const limits = { total: (production ? 6 * 1024 : 1536) * 1024, single: (production ? 1024 : 512) * 1024 };
  const entries = [], failures = [];
  function walk(dir) {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, e.name), name = relative(directory, p).replaceAll('\\', '/');
      if (e.isSymbolicLink()) { failures.push(`Symlink: ${name}`); continue; }
      if (forbidden.test(name) || evidenceMedia.test(name)) { failures.push(`Forbidden: ${name}`); continue; }
      if (production && (privateHandoff.test(name) || (name.startsWith('legacy/') && !LEGACY_RUNTIME.includes(name.slice('legacy/'.length))))) {
        failures.push(`Review-only asset in production: ${name}`); continue;
      }
      if (e.isDirectory()) walk(p);
      else if (e.isFile()) {
        const raw = lstatSync(p).size;
        // Rapier's opt-in physics runtime is one WASM module; keep its exception
        // bounded and retain the aggregate production budget.
        if (raw > limits.single && !(production && name.startsWith('arena/runtime/assets/rapier_wasm3d_bg-') && name.endsWith('.wasm') && raw <= 3.5 * 1024 * 1024)) {
          failures.push(`File exceeds budget: ${name}`); entries.push({ path: name, raw, gzip: null }); continue;
        }
        entries.push({ path: name, raw, gzip: gzipSync(readFileSync(p)).length });
      } else failures.push(`Unsupported file: ${name}`);
    }
  }
  if (lstatSync(directory).isSymbolicLink()) throw Error('Publish root must not be a symlink');
  walk(directory);
  const raw = entries.reduce((n, e) => n + e.raw, 0);
  if (!entries.length) failures.push('Empty publish directory');
  if (raw > limits.total) failures.push('Total size exceeds budget');
  return { tree: production ? 'dist/forja/browser' : 'public', fileCount: entries.length, raw,
    gzipEstimate: entries.some(e => e.gzip === null) ? null : entries.reduce((n, e) => n + e.gzip, 0),
    limits, largest: entries.sort((a, b) => b.raw - a.raw).slice(0, 6), failures };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const production = process.argv.includes('--dist');
    const report = auditPublish(join(root, production ? 'dist/forja/browser' : 'public'), { production });
    console.log(JSON.stringify(report, null, 2));
    if (report.failures.length) process.exitCode = 1;
  } catch (error) { console.error(`Publish audit failed: ${error.message}`); process.exitCode = 1; }
}
