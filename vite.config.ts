import { defineConfig } from 'vite';

// The game builds into dist/play; scripts/assemble-site.mjs copies the
// landing site (site/) into dist/ around it.
// Relative base so the game works from any folder, including a GitHub Pages
// project site such as https://tinymana.github.io/dinkordie/play/.
export default defineConfig({
  base: './',
  build: { outDir: 'dist/play', emptyOutDir: true },
});
