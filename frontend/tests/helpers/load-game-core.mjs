import { readFile, unlink, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';

const sourcePath = new URL('../../src/app/arena/game-core.ts', import.meta.url);
const source = await readFile(sourcePath, 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
});
const testModulePath = join(dirname(fileURLToPath(sourcePath)), `.game-core-test-${process.pid}-${Date.now()}.mjs`);
await writeFile(testModulePath, compiled.outputText, { flag: 'wx' });
let exports;
try {
  exports = await import(pathToFileURL(testModulePath).href);
} finally {
  await unlink(testModulePath);
}

export const { GameCore, GAME_CORE_STATE_FIELDS } = exports;
