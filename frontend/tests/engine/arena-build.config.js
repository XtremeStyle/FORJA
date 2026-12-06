import { defineConfig } from 'vite';
import wasm from 'vite-plugin-wasm';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const frontend = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
export default defineConfig({
  plugins: [wasm()],
  optimizeDeps: { exclude: ['@dimforge/rapier3d'] },
  root: frontend,
  base: './',
  publicDir: false,
  build: {
    outDir: resolve(frontend, 'build/arena/runtime'),
    emptyOutDir: true,
    target: 'esnext',
    rollupOptions: {
      input: resolve(frontend, 'public/arena/app.js'),
      output: {
        entryFileNames: 'app.js', chunkFileNames: 'chunks/[name]-[hash].js', assetFileNames: 'assets/[name]-[hash][extname]',
        manualChunks(id) { if (id.includes('/node_modules/three/')) return 'three-core'; },
      },
    },
  },
});
