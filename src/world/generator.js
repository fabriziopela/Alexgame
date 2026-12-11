// Generatore guidato: ricetta + seme → livello deterministico.
import { Grid } from './grid.js';
import { T, TILE_INFO } from './tiles.js';
import { createRng } from '../core/rng.js';
import { SEGMENTS, MATERIALS, GRID_H, writeColumn, TRAP_SEGMENTS } from './segments.js';
import { validateLevel } from './validator.js';

const START_COLS = 12;
const END_COLS = 10;
const START_GROUND = 6;

function buildOnce(recipe, seed) {
  const rng = createRng(seed);
  const grid = new Grid(recipe.length, GRID_H);
  // quota di comparsa: i volanti stanno in aria, sotto il soffitto
  const spawnY = (type, x, y) => {
    if (type !== 'bat' && type !== 'ghost') return y;
    let ceil = y + 1;
    while (ceil < grid.h && !grid.isSolid(x, ceil)) ceil++;
    const want = type === 'bat' ? y + 3 : y + 0.5;
    return Math.max(y + 0.3, Math.min(want, ceil - 1.2));
  };
  const level = {
    recipe, grid, spawn: { x: 3.5, y: START_GROUND }, exitX: 0,
    enemies: [], bonusLoot: new Map(), retractSpikes: [], traps: [],
  };
  const ctx = {
    rng, recipe, grid, mat: MATERIALS[recipe.theme], x: 0, groundY: START_GROUND,
    colGround: new Int16Array(recipe.length).fill(-1),
    retractSpikes: level.retractSpikes,
    addEnemy(x, y) {
      const type = rng.weighted(recipe.enemyMix);
      level.enemies.push({ type, x, y: spawnY(type, Math.floor(x), y) });
    },
    addTrap(def) { level.traps.push(def); },
    addEnemyOfType(type, x, y) { level.enemies.push({ type, x, y: spawnY(type, Math.floor(x), y) }); },
    setMine(m) { level.mine = m; },
    setBoss(b) { level.boss = b; },
    addBonus(x, y, loot) {
      grid.set(x, y, T.BONUS);
      level.bonusLoot.set(`${x},${y}`, loot || rng.weighted(recipe.powerTable));
    },
  };

  // Zona iniziale sicura con il bonus tutorial (cuore) a colonna 8.
  for (let i = 0; i < START_COLS; i++) writeColumn(ctx, ctx.x++);
  ctx.addBonus(8, START_GROUND + 2, 'heart');

  const trapWeights = Object.fromEntries(Object.entries(recipe.traps || {}).map(([t, w]) => [TRAP_SEGMENTS[t], w]));
  const weights = Object.fromEntries(Object.entries({ ...recipe.weights, ...trapWeights }).filter(([k]) => SEGMENTS[k]));
  // ogni trappola prevista compare almeno una volta, a intervalli regolari
  const required = Object.keys(recipe.traps || {}).map((t) => TRAP_SEGMENTS[t]);
  if (recipe.weights.retractSpikes) required.push('retractSpikes');
  required.push('bonusNiche', 'bonusNiche', 'bonusNiche');
  // mescola in modo deterministico per non avere sempre lo stesso ordine
  for (let i = required.length - 1; i > 0; i--) { const j = Math.floor(rng.next() * (i + 1)); [required[i], required[j]] = [required[j], required[i]]; }
  const span = recipe.length - START_COLS - END_COLS - 16;
  const forceAt = required.map((_, i) => START_COLS + Math.floor((span * (i + 0.5)) / required.length));
  let last = '';
  let mineDone = !recipe.mine;
  while (ctx.x < recipe.length - END_COLS - 16) {
    let name = rng.weighted(weights);
    if (name === last && name !== 'flat') name = 'flat';
    // i segmenti obbligatori hanno la precedenza (e non vengono mai scartati)
    if (required.length && ctx.x >= forceAt[0]) { name = required.shift(); forceAt.shift(); }
    // livello con miniera: la fossa obbligata a metà percorso ha la precedenza
    if (!mineDone && ctx.x >= recipe.length * 0.45) { if (name !== 'mineDescent') required.unshift(name), forceAt.unshift(ctx.x); name = 'mineDescent'; mineDone = true; }
    // livello con boss: la sala della piramide è l'ultimo tratto prima dell'uscita
    if (recipe.boss && ctx.x >= recipe.length - END_COLS - 16 - 34) { SEGMENTS.pyramidArena(ctx); break; }
    const before = ctx.x;
    SEGMENTS[name](ctx);
    if (name === 'flat' || ctx.x - before > 0) last = name;
    // bonus sparsi sui tratti pianeggianti
    if (name === 'flat' && rng.chance(recipe.bonusRate * 0.5)) ctx.addBonus(ctx.x - 2, ctx.groundY + 2);
  }
  ensureEnemyTypes(level, rng, spawnY, ctx.colGround);
  // Completa con terreno piano fino alla zona finale.
  while (ctx.x < recipe.length - END_COLS) writeColumn(ctx, ctx.x++);
  const endStart = ctx.x;
  while (ctx.x < recipe.length) writeColumn(ctx, ctx.x++);
  level.exitX = endStart + 5;
  for (let y = ctx.groundY; y < ctx.groundY + 3; y++) grid.set(level.exitX, y, T.EXIT);
  level.colGround = ctx.colGround;
  level.coinLoot = placeCoins(level, seed);
  grid.dirtyChunks.clear();
  return level;
}

/** Ogni tipo di nemico previsto dalla ricetta compare almeno una volta. */
function ensureEnemyTypes(level, rng, spawnY, colGround) {
  const mix = level.recipe.enemyMix;
  const want = Object.keys(mix).filter((t) => mix[t] > 0);
  for (const type of want) {
    if (level.enemies.some((e) => e.type === type)) continue;
    // converte un nemico del tipo più frequente
    const counts = {};
    for (const e of level.enemies) counts[e.type] = (counts[e.type] || 0) + 1;
    const donor = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
    if (!donor || donor[1] < 2) continue;
    const candidates = level.enemies.filter((e) => e.type === donor[0]);
    const e = candidates[Math.floor(rng.next() * candidates.length)];
    const groundY = e.type === 'bat' || e.type === 'ghost' ? colGround[Math.floor(e.x)] : e.y;
    e.type = type;
    e.y = spawnY(type, Math.floor(e.x), groundY);
  }
}

/**
 * Monete nascoste: 3 venature d'oro (3-5 monete) e monete singole nei blocchi
 * rompibili sopra il terreno (muri, piedistalli; casse per prime), fino a 20-30 in totale.
 * Usa un RNG dedicato: il resto del livello non cambia.
 */
function placeCoins(level, seed) {
  const rng = createRng(seed * 31 + 7);
  const { grid, colGround } = level;
  const loot = new Map();
  const walls = [], crates = [], faces = [];
  const inBoss = (x) => level.boss && x >= level.boss.wallX - 1 && x <= level.boss.gateX + 1;
  for (let x = START_COLS; x < grid.w - END_COLS; x++) {
    if (inBoss(x)) continue;
    const g = colGround[x];
    for (let y = 1; y < grid.h; y++) {
      const id = grid.get(x, y);
      const info = TILE_INFO[id];
      if (!info.solid || info.bonus || id === T.PLATFORM || id === T.BEDROCK) continue;
      if (info.breakable && g >= 0 && y >= g) (id === T.CRATE ? crates : walls).push([x, y]);
      // faccia esposta di un gradino (aria a sinistra o a destra, sopra il terreno vicino)
      else if (g >= 0 && y < g && y >= g - 2 && y >= 1
        && ((!grid.isSolid(x - 1, y) && colGround[x - 1] >= 0) || (!grid.isSolid(x + 1, y) && colGround[x + 1] >= 0))) faces.push([x, y]);
    }
  }
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng.next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  shuffle(walls); shuffle(crates); shuffle(faces);
  const target = rng.int(22, 28);
  let total = 0;
  // venature d'oro: prima nei muri, poi nelle facce dei gradini
  const goldSpots = [...walls.splice(0, 3), ...faces.splice(0, 3)].slice(0, 3);
  for (const [x, y] of goldSpots) {
    grid.set(x, y, T.GOLD);
    const v = rng.int(3, 5);
    loot.set(`${x},${y}`, v);
    total += v;
  }
  for (const [x, y] of [...crates, ...walls, ...faces]) {
    if (total >= target) break;
    // una faccia di roccia indistruttibile diventa pietra rompibile, per poter contenere la moneta
    if (!TILE_INFO[grid.get(x, y)].breakable) grid.set(x, y, T.STONE);
    loot.set(`${x},${y}`, 1);
    total++;
  }
  // livelli con pochi blocchi rompibili: casse del tesoro sul terreno piano
  if (total < 22) {
    const spots = [];
    for (let x = START_COLS + 2; x < grid.w - END_COLS - 2; x++) {
      const g = colGround[x];
      if (g < 1 || colGround[x - 1] !== g || colGround[x + 1] !== g || inBoss(x)) continue;
      if (grid.get(x, g) !== T.AIR || grid.get(x, g + 1) !== T.AIR || grid.get(x, g + 2) !== T.AIR) continue;
      if (TILE_INFO[grid.get(x, g - 1)].hazard || level.traps.some((t) => Math.abs(t.x - x) < 4)) continue;
      if (level.enemies.some((e) => Math.abs(e.x - x) < 2)) continue;
      spots.push(x);
    }
    shuffle(spots);
    for (const x of spots) {
      if (total >= 22) break;
      if (loot.has(`${x - 1},${colGround[x]}`) || loot.has(`${x + 1},${colGround[x]}`)) continue;
      grid.set(x, colGround[x], T.CRATE);
      const v = Math.min(2, 22 - total);
      loot.set(`${x},${colGround[x]}`, v);
      total += v;
    }
  }
  return loot;
}

/**
 * Genera il livello e ne verifica la completabilità (`validate`, default validateLevel).
 * In caso di esito negativo si riprova con seme+1 (max 20 tentativi).
 */
export function generateLevel(recipe, { validate = validateLevel } = {}) {
  for (let i = 0; i < 20; i++) {
    const level = buildOnce(recipe, recipe.seed + i);
    level.seedUsed = recipe.seed + i;
    if (!validate || validate(level).ok) return level;
  }
  throw new Error(`Livello ${recipe.id}: impossibile generare un percorso valido`);
}
