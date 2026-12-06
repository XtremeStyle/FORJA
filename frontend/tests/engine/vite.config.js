import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import wasm from 'vite-plugin-wasm';

const here = dirname(fileURLToPath(import.meta.url));
export default defineConfig({
  plugins: [wasm()],
  root: here,
  define: { __AMMO_SCRIPT_URL__: JSON.stringify('/@fs' + resolve(here, '../../node_modules/ammojs-typed/ammo/ammo.js')) },
  optimizeDeps: { exclude: ['@babylonjs/havok'] },
  assetsInclude: ['**/*.wasm'],
  server: { host: '127.0.0.1', port: 4173, strictPort: true },
  build: { outDir: resolve(here, '../../../dist/engine-lab'), emptyOutDir: true },
});
