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

test('mine is 24-28 wide and 5 high, around the middle of the level', () => {
  const m = l3.mine;
  const w = m.x1 - m.x0;
  assert.ok(w >= 24 && w <= 28, `width ${w}`);
  assert.equal(m.floor, 2);
  assert.equal(m.top, 7);
  for (let x = m.x0; x < m.x1; x++) {
    assert.equal(l3.colGround[x], 2, `floor at ${x}`);
    assert.equal(l3.grid.isSolid(x, 7), true, `ceiling at ${x}`);
    for (const y of [3, 4, 5, 6]) assert.equal(l3.grid.isSolid(x, y), false, `cave air at ${x},${y}`);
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
