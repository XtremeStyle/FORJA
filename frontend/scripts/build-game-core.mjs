import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const frontend = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const sourcePath = resolve(frontend, 'src/app/arena/game-core.ts');
const outputPath = resolve(frontend, 'public/legacy/game-core.js');
const source = readFileSync(sourcePath, 'utf8');
const result = ts.transpileModule(source, {
  fileName: sourcePath,
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  reportDiagnostics: true,
});
const errors = (result.diagnostics || []).filter(diagnostic => diagnostic.category === ts.DiagnosticCategory.Error);
if (errors.length) throw new Error(ts.formatDiagnosticsWithColorAndContext(errors, {
  getCurrentDirectory: () => frontend,
  getCanonicalFileName: name => name,
  getNewLine: () => '\n',
}));

const runtime = result.outputText.replaceAll('../../../public/legacy/', './');
if (!runtime.includes('export class GameCore') || runtime.includes('../../../public/legacy/')) {
  throw new Error('Generated GameCore runtime is incomplete or contains source-tree paths');
}
mkdirSync(dirname(outputPath), { recursive: true });
writeFileSync(outputPath, runtime);
process.stdout.write(`Built ${outputPath.slice(frontend.length + 1)} (${Buffer.byteLength(runtime)} bytes)\n`);
