import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const frontend = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const modules = ['resource-core', 'bot-timers', 'motion-core', 'pilot-simulation', 'combat-core', 'collision-core', 'pickup-core', 'arena-event', 'round-core', 'render-adapter', 'match-step', 'game-core'];
const formatHost = {
  getCurrentDirectory: () => frontend,
  getCanonicalFileName: name => name,
  getNewLine: () => '\n',
};

for (const name of modules) {
  const sourcePath = resolve(frontend, `src/app/arena/${name}.ts`);
  const outputDirectory = name === 'render-adapter' ? 'public/arena' : 'public/legacy';
  const outputPath = resolve(frontend, `${outputDirectory}/${name}.js`);
  const result = ts.transpileModule(readFileSync(sourcePath, 'utf8'), {
    fileName: sourcePath,
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    reportDiagnostics: true,
  });
  const errors = (result.diagnostics || []).filter(diagnostic => diagnostic.category === ts.DiagnosticCategory.Error);
  if (errors.length) throw new Error(ts.formatDiagnosticsWithColorAndContext(errors, formatHost));

  const runtime = result.outputText.replaceAll('../../../public/legacy/', './');
  if (!runtime.includes(`export {`) && !runtime.includes('export function') && !runtime.includes('export class')) {
    throw new Error(`Generated ${name} runtime has no exports`);
  }
  if (runtime.includes('../../../public/legacy/')) throw new Error(`Generated ${name} runtime contains source-tree paths`);
  mkdirSync(dirname(outputPath), { recursive: true });
  writeFileSync(outputPath, runtime);
  process.stdout.write(`Built ${outputDirectory}/${name}.js (${Buffer.byteLength(runtime)} bytes)\n`);
}
