import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from '../src/world/levels.js';
import { generateLevel } from '../src/world/generator.js';
import { validateLevel } from '../src/world/validator.js';
import { Session } from '../src/game/session.js';
import { PHYS } from '../src/config.js';
import { inp } from './helpers.js';

const DT = PHYS.DT;
const levels = LEVELS.map((r) => generateLevel(r));
const l3 = levels[2];

test('level 3 has a mine and others do not', () => {
  assert.ok(l3.mine, 'level 3 mine');
  levels.forEach((lv) => { if (lv.recipe.id !== 3) assert.equal(lv.mine, undefined, `level ${lv.recipe.id}`); });
});

test('mine is 24-28 wide and 4 high, around the middle of the level', () => {
  const m = l3.mine;
  const w = m.x1 - m.x0;
  assert.ok(w >= 24 && w <= 28, `width ${w}`);
  assert.equal(m.floor, 2);
  assert.equal(m.top, 6);
  for (let x = m.x0; x < m.x1; x++) {
    assert.equal(l3.colGround[x], 2, `floor at ${x}`);
    assert.equal(l3.grid.isSolid(x, 6), true, `ceiling at ${x}`);
    for (const y of [3, 4, 5]) assert.equal(l3.grid.isSolid(x, y), false, `cave air at ${x},${y}`);
  }
  const mid = m.shaftX / l3.grid.w;
  assert.ok(mid > 0.35 && mid < 0.65, `shaft at ${(mid * 100).toFixed(0)}%`);
});

test('surface beyond the shaft is closed', () => {
  const m = l3.mine;
  const surface = l3.colGround[m.shaftX - 1];
  assert.ok(surface >= 10, `surface ${surface}`);
  // la colonna subito dopo la fossa è roccia piena all'altezza della superficie
  for (let y = surface; y < surface + 4; y++) assert.equal(l3.grid.isSolid(m.shaftX + 2, y), true, `wall at y=${y}`);
  // la fossa scende fino al pavimento
  for (let y = 3; y < surface; y++) assert.equal(l3.grid.isSolid(m.shaftX, y), false, `shaft open at y=${y}`);
});

test('exit stairs rise at most 2 per step', () => {
  const m = l3.mine;
  let prev = 2;
  for (let x = m.x1; x < m.x1 + 12; x++) {
    const g = l3.colGround[x];
    if (g < 0) break;
    assert.ok(g - prev <= 2, `step at ${x}: ${prev}→${g}`);
    prev = g;
  }
  assert.ok(prev >= 4, 'stairs climb out of the mine');
});

test('2-3 bats inside the mine', () => {
  const m = l3.mine;
  const bats = l3.enemies.filter((e) => e.type === 'bat' && e.x >= m.x0 && e.x < m.x1);
  assert.ok(bats.length >= 2 && bats.length <= 3, `bats ${bats.length}`);
});

test('mine has enough gold spots', () => {
  assert.ok(l3.mine.goldSpots.length >= 20);
});

test('level 3 still validates', () => {
  assert.equal(validateLevel(l3).ok, true);
});

function sessionAtShaft() {
  const lv = generateLevel(LEVELS[2]);
  const s = new Session(lv); s.start();
  const m = lv.mine;
  const b = s.player.body;
  b.x = m.shaftX - 2.5; b.y = lv.colGround[m.shaftX - 3]; b.vx = 0; b.vy = 0;
  lv.enemies.length = 0; s.enemies = [];
  return { s, m };
}

test('falling into the shaft costs no heart', () => {
  const { s, m } = sessionAtShaft();
  s.player.hearts = 1;
  for (let t = 0; t < 2.5; t += DT) s.update(DT, inp({ right: true }));
  assert.equal(s.player.hearts, 1);
  assert.equal(s.status, 'playing');
  assert.ok(Math.abs(s.player.body.y - 2) < 0.01, `y=${s.player.body.y}`);
  assert.ok(s.player.body.x > m.shaftX && s.player.body.x < m.x1);
});

test('respawn inside the mine stays in the mine', () => {
  const { s, m } = sessionAtShaft();
  for (let t = 0; t < 2.5; t += DT) s.update(DT, inp({ right: true }));
  s.respawn();
  assert.ok(s.player.body.y < 3 && s.player.body.x > m.shaftX, `respawn at ${s.player.body.x},${s.player.body.y}`);
});

import { placeMineTreasure, shouldPlaceTreasure } from '../src/world/treasure.js';
import { createRng } from '../src/core/rng.js';
import { T } from '../src/world/tiles.js';
import { markTreasure } from '../src/core/save.js';

const fresh3 = () => generateLevel(LEVELS[2]);

test('ten gold blocks worth 3-5', () => {
  const lv = fresh3();
  const before = lv.coinLoot.size;
  const placed = placeMineTreasure(lv, createRng(1));
  assert.equal(placed.length, 10);
  for (const [x, y, coins] of placed) {
    assert.equal(lv.grid.get(x, y), T.GOLD);
    assert.equal(lv.coinLoot.get(`${x},${y}`), coins);
    assert.ok(coins >= 3 && coins <= 5);
  }
  assert.equal(lv.coinLoot.size, before + 10);
});

test('different seeds give different spots', () => {
  const a = placeMineTreasure(fresh3(), createRng(1)).map(([x, y]) => `${x},${y}`).sort().join(' ');
  const b = placeMineTreasure(fresh3(), createRng(2)).map(([x, y]) => `${x},${y}`).sort().join(' ');
  assert.notEqual(a, b);
});

test('gold never blocks the path and is reachable', () => {
  for (let seed = 1; seed <= 15; seed++) {
    const lv = fresh3();
    const placed = placeMineTreasure(lv, createRng(seed));
    assert.equal(validateLevel(lv).ok, true, `seed ${seed}`);
    for (const [x, y] of placed) {
      const onOutcrop = y === lv.mine.floor, onCeiling = y === lv.mine.top;
      assert.ok(onOutcrop || onCeiling, `gold at ${x},${y}`);
      assert.ok(x >= lv.mine.x0 && x < lv.mine.x1);
    }
  }
});

test('ceiling gold can be broken with a jump and a swing', () => {
  const lv = fresh3();
  lv.enemies.length = 0;
  const m = lv.mine;
  const x = m.x0 + 3;
  lv.grid.set(x, m.top, T.GOLD);
  lv.coinLoot.set(`${x},${m.top}`, 4);
  const s = new Session(lv); s.start();
  const b = s.player.body;
  b.x = x + 0.5; b.y = m.floor; b.vx = 0; b.vy = 0;
  for (let t = 0; t < 0.2; t += DT) s.update(DT, inp());
  s.update(DT, inp({ jump: true, jumpPressed: true }));
  let swung = false;
  for (let t = 0; t < 1; t += DT) {
    const atApex = !swung && b.vy <= 0.5;
    s.update(DT, inp({ jump: true, hit: atApex, hitPressed: atApex }));
    if (atApex) swung = true;
  }
  for (let t = 0; t < 0.5; t += DT) s.update(DT, inp());
  s.update(DT, inp({ jump: true, jumpPressed: true }));
  swung = false;
  for (let t = 0; t < 1; t += DT) {
    const atApex = !swung && b.vy <= 0.5;
    s.update(DT, inp({ jump: true, hit: atApex, hitPressed: atApex }));
    if (atApex) swung = true;
  }
  assert.equal(lv.grid.get(x, m.top), T.AIR, 'gold (2 hits) broken by two jump-swings');
});

test('treasure is placed until level 3 is completed once', () => {
  const save = { treasures: [] };
  const lv = fresh3();
  assert.equal(shouldPlaceTreasure(save, lv), true);
  assert.equal(shouldPlaceTreasure(save, generateLevel(LEVELS[0])), false);
  markTreasure(save, 3);
  assert.equal(shouldPlaceTreasure(save, lv), false);
});

test('losing keeps the treasure available', () => {
  const save = { treasures: [] };
  // una sconfitta non segna il tesoro: solo markTreasure (chiamato alla vittoria) lo fa
  assert.equal(shouldPlaceTreasure(save, fresh3()), true);
});

import { runBot } from '../src/game/bot.js';
import { levelHint } from '../src/world/treasure.js';

test('ceiling gold is reachable with a short jump (held 0.15 s)', () => {
  const lv = fresh3();
  lv.enemies.length = 0;
  const m = lv.mine;
  const x = m.x0 + 3;
  lv.grid.set(x, m.top, T.GOLD);
  const s = new Session(lv); s.start();
  const b = s.player.body;
  b.x = x + 0.5; b.y = m.floor; b.vx = 0; b.vy = 0;
  for (let t = 0; t < 0.2; t += DT) s.update(DT, inp());
  s.update(DT, inp({ jump: true, jumpPressed: true }));
  let t = 0, swung = false;
  while (t < 1) {
    const hold = t < 0.15;
    const doHit = !swung && t > 0.15;
    s.update(DT, inp({ jump: hold, hit: doHit, hitPressed: doHit }));
    if (doHit) swung = true;
    t += DT;
  }
  assert.equal(lv.grid.damage.get(lv.grid.key(x, m.top)), 1, 'gold chipped by a short jump-swing');
});

test('level 3 leaves at least 25 s for the treasure', () => {
  const res = runBot(generateLevel(LEVELS[2]), Session, { hearts: 99 });
  assert.equal(res.won, true);
  assert.ok(res.time * 1.22 + 25 <= 120, `bot ${res.time.toFixed(1)} s → human ~${(res.time * 1.22).toFixed(0)} s + 25 s of gold`);
});

test('level 3 hint mentions the gold only while the treasure is there', () => {
  const r = LEVELS[2];
  assert.match(levelHint(r, { treasures: [] }), /oro/);
  assert.doesNotMatch(levelHint(r, { treasures: [3] }), /oro/);
  assert.equal(levelHint(LEVELS[0], { treasures: [] }), LEVELS[0].hint);
});
