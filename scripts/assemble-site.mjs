// Copies the landing site (site/) into dist/ next to the built game (dist/play).
import { cpSync, existsSync } from 'node:fs';
if (!existsSync('dist/play/index.html')) throw new Error('Build the game first: dist/play is missing.');
cpSync('site', 'dist', { recursive: true });
console.log('Site assembled in dist/ (game in dist/play/).');
