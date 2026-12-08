import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Session } from '../src/game/session.js';
import { upgradeEffects } from '../src/game/upgrades.js';
import { Enemy } from '../src/game/enemies.js';
import { LEVELS } from '../src/world/levels.js';
import { generateLevel } from '../src/world/generator.js';
import { PHYS } from '../src/config.js';
import { T } from '../src/world/tiles.js';
import { flatGrid, inp } from './helpers.js';

const DT = PHYS.DT;
const recipe = { id: 0, time: 120, enemySpeed: 2, zombieHp: 1, mummyHp: 2, indoor: false };

test('star 3 falling into a pit does not tunnel into the ground and respawns on the surface', () => {
  const holes = [12, 13, 14];
  const grid = flatGrid(60, 20, holes);
  // terreno spesso: superficie a y=6 (si cammina a y=6)
  for (let x = 0; x < 60; x++) if (!holes.includes(x)) for (let y = 2; y < 6; y++) grid.set(x, y, T.DIRT);
  const colGround = new Int16Array(60).map((_, x) => (holes.includes(x) ? -1 : 6));
  const lv = { recipe, grid, colGround, spawn: { x: 8.5, y: 6 }, exitX: 55, enemies: [], bonusLoot: new Map(), retractSpikes: [] };
  const s = new Session(lv, upgradeEffects({ pickaxe: 0, star: 3, boomerang: 0 })); s.start();
  s.player.star = 15;
  const respawns = [];
  for (let t = 0; t < 3; t += DT) { s.update(DT, inp({ right: true })); for (const e of s.drainEvents()) if (e.type === 'respawn') respawns.push(e.y); }
  for (let y = 2; y < 6; y++) assert.equal(grid.get(15, y), T.DIRT, `far pit wall dug at y=${y}`);
  assert.ok(respawns.length >= 1, 'fell into the pit at least once');
  for (const y of respawns) assert.equal(y, 6, `respawned underground at y=${y}`);
});

test('ghost is not harmful until it has been visible for 0.3 s', () => {
  const lv = { recipe, grid: flatGrid(40, 20), spawn: { x: 10.5, y: 2 }, exitX: 35, enemies: [{ type: 'ghost', x: 10.6, y: 2.2 }], bonusLoot: new Map(), retractSpikes: [] };
  const s = new Session(lv); s.start();
  const g = s.enemies[0];
  g.cycle = 3.99; g.updateVisibility(0); // sta per riapparire
  assert.equal(g.visible, false);
  for (let t = 0; t < 0.2; t += DT) s.update(DT, inp());
  assert.equal(g.visible, true);
  assert.equal(s.player.hearts, 3, 'no hit during fade-in');
  for (let t = 0; t < 0.3; t += DT) s.update(DT, inp());
  assert.equal(s.player.hearts, 2);
});

test('pendulum sweep stays over flat ground', () => {
  for (const r of LEVELS) {
    const lv = generateLevel(r);
    for (const t of lv.traps.filter((tr) => tr.type === 'pendulum')) {
      const reach = Math.ceil(Math.max(2, t.top - t.y - 0.9) * Math.sin(1.1) + 0.5);
      for (let dx = -reach; dx <= reach; dx++) assert.equal(lv.colGround[Math.floor(t.x) + dx], t.y, `level ${r.id} pendulum at ${t.x} over uneven ground at dx=${dx}`);
    }
  }
});
