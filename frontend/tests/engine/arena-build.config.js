import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const frontend = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
export default defineConfig({
  root: frontend,
  base: './',
  publicDir: false,
  build: {
    outDir: resolve(frontend, 'public/arena/runtime'),
    emptyOutDir: true,
    target: 'es2020',
    rollupOptions: {
      input: resolve(frontend, 'public/arena/app.js'),
      output: {
        entryFileNames: 'app.js', chunkFileNames: 'chunks/[name]-[hash].js', assetFileNames: 'assets/[name]-[hash][extname]',
        manualChunks(id) { if (id.includes('/node_modules/three/')) return 'three-core'; },
      },
    },
  },
});
