// Aggiorna sw.js: nome della cache (da GAME_VERSION) e lista dei file del gioco.
// Uso: node tools/update-sw.mjs
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { GAME_VERSION } from '../src/config.js';

const root = new URL('..', import.meta.url).pathname;
const walk = (dir) => readdirSync(join(root, dir)).sort().flatMap((f) => {
  const p = `${dir}/${f}`;
  return statSync(join(root, p)).isDirectory() ? walk(p) : [p];
});
const files = ['./', 'index.html', 'manifest.webmanifest', 'css/style.css', 'vendor/three.module.min.js', ...walk('src'), ...walk('icons')]
  .map((f) => (f === './' ? "  './'," : `  './${f}',`));
let sw = readFileSync(join(root, 'sw.js'), 'utf8');
sw = sw.replace(/const CACHE = '[^']+';/, `const CACHE = 'alex-the-miner-${GAME_VERSION}';`);
sw = sw.replace(/const FILES = \[[\s\S]*?\];/, `const FILES = [\n${files.join('\n')}\n];`);
writeFileSync(join(root, 'sw.js'), sw);
console.log(`sw.js aggiornato: ${files.length} file, cache alex-the-miner-${GAME_VERSION}`);
