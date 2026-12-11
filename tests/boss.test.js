import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Session } from '../src/game/session.js';
import { PHYS } from '../src/config.js';
import { flatGrid, inp } from './helpers.js';

const DT = PHYS.DT;
const recipe = { id: 0, time: 120, enemySpeed: 2, zombieHp: 1, mummyHp: 2, indoor: false };
const plain = () => { const s = new Session({ recipe, grid: flatGrid(40, 20), spawn: { x: 5.5, y: 2 }, exitX: 35, enemies: [], bonusLoot: new Map(), retractSpikes: [] }); s.start(); return s; };

test('half-heart damage', () => {
  const s = plain();
  s.damageScale = 0.5;
  s.hurtPlayer(10);
  assert.equal(s.player.hearts, 2.5);
});

test('six half hits lose the level', () => {
  const s = plain();
  s.damageScale = 0.5;
  for (let i = 0; i < 6; i++) { s.player.invuln = 0; s.hurtPlayer(10); }
  assert.equal(s.player.hearts, 0);
  assert.equal(s.status, 'lost');
});

test('heart pickup still heals 1', () => {
  const s = plain();
  s.player.hearts = 1.5;
  s.applyPickup({ kind: 'heart', alive: true });
  assert.equal(s.player.hearts, 2.5);
  s.player.hearts = 2.5;
  s.applyPickup({ kind: 'heart', alive: true });
  assert.equal(s.player.hearts, 3);
});

import { LEVELS } from '../src/world/levels.js';
import { generateLevel } from '../src/world/generator.js';
import { validateLevel } from '../src/world/validator.js';
import { T } from '../src/world/tiles.js';

const levels = LEVELS.map((r) => generateLevel(r));
const l4 = levels[3];

test('level 4 has the pyramid and others do not', () => {
  assert.ok(l4.boss && l4.boss.type === 'sandQueen');
  levels.forEach((lv) => { if (lv.recipe.id !== 4) assert.equal(lv.boss, undefined, `level ${lv.recipe.id}`); });
});

test('room is 24 wide with a ceiling 8 high', () => {
  const b = l4.boss;
  assert.equal(b.x1 - b.x0, 24);
  assert.equal(b.ceil - b.floor, 8);
  for (let x = b.x0; x < b.x1; x++) {
    assert.equal(l4.colGround[x], b.floor);
    assert.equal(l4.grid.get(x, b.ceil), T.PYRAMID);
    for (let y = b.floor; y < b.ceil; y++) assert.equal(l4.grid.isSolid(x, y), false, `air at ${x},${y}`);
  }
});

test('entry open and gate closed', () => {
  const b = l4.boss;
  for (let y = b.floor; y < b.floor + 3; y++) {
    assert.equal(l4.grid.isSolid(b.wallX, y), false, 'door');
    assert.equal(l4.grid.get(b.gateX, y), T.GATE, 'gate');
  }
  assert.equal(l4.grid.get(b.wallX, b.floor + 3), T.PYRAMID);
});

test('arena is the last stretch before the exit', () => {
  const b = l4.boss;
  assert.ok(b.gateX < l4.exitX && l4.exitX - b.gateX < 30, `gate ${b.gateX} exit ${l4.exitX}`);
  assert.ok(b.pedestalX > b.spawnX && b.pedestalX < b.x1);
});

test('nothing spawns inside the arena', () => {
  const b = l4.boss;
  const inside = (x) => x >= b.wallX && x <= b.gateX;
  assert.equal(l4.enemies.some((e) => inside(e.x)), false, 'enemies');
  assert.equal(l4.traps.some((t) => inside(t.x)), false, 'traps');
  assert.equal([...l4.coinLoot.keys()].some((k) => inside(+k.split(',')[0])), false, 'coins');
  assert.equal([...l4.bonusLoot.keys()].some((k) => inside(+k.split(',')[0])), false, 'bonus');
});

test('level 4 validates', () => {
  assert.equal(validateLevel(l4).ok, true);
});
