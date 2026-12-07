import { readFile, unlink, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';

export async function loadArenaModule(name) {
  const sourcePath = new URL(`../../src/app/arena/${name}.ts`, import.meta.url);
  const source = await readFile(sourcePath, 'utf8');
  const compiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  });
  const runtime = compiled.outputText
    .replaceAll("from './arena-event.js'", "from '../../../public/legacy/arena-event.js'")
    .replaceAll("from './bot-timers.js'", "from '../../../public/legacy/bot-timers.js'")
    .replaceAll("from './collision-core.js'", "from '../../../public/legacy/collision-core.js'")
    .replaceAll("from './match-step.js'", "from '../../../public/legacy/match-step.js'")
    .replaceAll("from './pickup-core.js'", "from '../../../public/legacy/pickup-core.js'")
    .replaceAll("from './render-adapter.js'", "from '../../../public/arena/render-adapter.js'")
    .replaceAll("from './round-core.js'", "from '../../../public/legacy/round-core.js'")
    .replaceAll("from './pilot-simulation.js'", "from '../../../public/legacy/pilot-simulation.js'")
    .replaceAll("from './motion-core.js'", "from '../../../public/legacy/motion-core.js'")
    .replaceAll("from './combat-core.js'", "from '../../../public/legacy/combat-core.js'")
    .replaceAll("from './resource-core.js'", "from '../../../public/legacy/resource-core.js'");
  const testModulePath = join(dirname(fileURLToPath(sourcePath)), `.${name}-test-${process.pid}-${Date.now()}.mjs`);
  await writeFile(testModulePath, runtime, { flag: 'wx' });
  try {
    return await import(pathToFileURL(testModulePath).href);
  } finally {
    await unlink(testModulePath);
  }
}
