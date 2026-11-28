import { defineConfig } from 'vite';

// The game builds into dist/play; scripts/assemble-site.mjs copies the
// landing site (site/) into dist/ around it.
export default defineConfig({
  base: './',
  build: { outDir: 'dist/play', emptyOutDir: true },
});
