import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Session } from '../src/game/session.js';
import { upgradeEffects } from '../src/game/upgrades.js';
import { Enemy } from '../src/game/enemies.js';
import { PHYS } from '../src/config.js';
import { T } from '../src/world/tiles.js';
import { flatGrid, inp } from './helpers.js';

const DT = PHYS.DT;
const recipe = { id: 0, time: 120, enemySpeed: 2, zombieHp: 1, mummyHp: 3, indoor: false };
const fx = (p = 0, s = 0, b = 0) => upgradeEffects({ pickaxe: p, star: s, boomerang: b });
function session(f, enemies = []) {
  const lv = { recipe, grid: flatGrid(80, 20), spawn: { x: 5.5, y: 2 }, exitX: 75, enemies, bonusLoot: new Map(), retractSpikes: [] };
  const s = new Session(lv, f); s.start();
  for (let i = 0; i < 10; i++) s.update(DT, inp());
  return s;
}
const swing = (s) => s.update(DT, inp({ hit: true, hitPressed: true }));
const run = (s, secs, i = inp()) => { for (let t = 0; t < secs; t += DT) s.update(DT, i); };

test('stone breaks in one hit with pickaxe 1', () => {
  const s0 = session(fx(0)); s0.grid.set(6, 2, T.STONE); swing(s0);
  assert.equal(s0.grid.get(6, 2), T.STONE);
  const s1 = session(fx(1)); s1.grid.set(6, 2, T.STONE); swing(s1);
  assert.equal(s1.grid.get(6, 2), T.AIR);
});

test('reach 2 breaks two columns', () => {
  const s1 = session(fx(1)); s1.grid.set(6, 2, T.DIRT); s1.grid.set(7, 2, T.DIRT); swing(s1);
  assert.equal(s1.grid.get(7, 2), T.DIRT);
  const s2 = session(fx(2)); s2.grid.set(6, 2, T.DIRT); s2.grid.set(7, 2, T.DIRT); swing(s2);
  assert.equal(s2.grid.get(6, 2), T.AIR);
  assert.equal(s2.grid.get(7, 2), T.AIR);
});

test('reach 2 hits enemy 1.9 blocks ahead', () => {
  const make = (f) => { const s = session(f); const e = new Enemy('zombie', s.player.body.x + 1.9, 2, { ...recipe, zombieHp: 5 }); s.enemies = [e]; return { s, e }; };
  const a = make(fx(1)); swing(a.s); assert.equal(a.e.hp, 5);
  const b = make(fx(2)); swing(b.s); assert.equal(b.e.hp, 4);
});

test('pickaxe 3 kills a 3-hp mummy in one hit', () => {
  const s = session(fx(3));
  const m = new Enemy('mummy', s.player.body.x + 1.0, 2, recipe);
  s.enemies = [m];
  swing(s);
  assert.equal(m.alive, false);
});

test('star lasts 10 s with star 1 and 15 s with star 2', () => {
  for (const [lvl, t] of [[0, 5], [1, 10], [2, 15]]) {
    const s = session(fx(0, lvl));
    s.applyPickup({ kind: 'star', alive: true });
    assert.equal(s.player.star, t);
  }
});

test('star 3 breaks dirt wall on contact but not bedrock or platform', () => {
  const s = session(fx(0, 3));
  for (let y = 2; y < 6; y++) { s.grid.set(8, y, T.DIRT); s.grid.set(12, y, T.BEDROCK); }
  s.grid.set(10, 3, T.PLATFORM);
  s.player.star = 15;
  run(s, 1.5, inp({ right: true }));
  assert.equal(s.grid.get(8, 2), T.AIR);
  assert.equal(s.grid.get(8, 3), T.AIR);
  assert.equal(s.grid.get(10, 3), T.PLATFORM);
  assert.equal(s.grid.get(12, 2), T.BEDROCK);
  assert.ok(s.player.body.x < 12);
  const s0 = session(fx(0, 2));
  s0.grid.set(8, 2, T.DIRT); s0.grid.set(8, 3, T.DIRT);
  s0.player.star = 15;
  run(s0, 1.0, inp({ right: true }));
  assert.equal(s0.grid.get(8, 2), T.DIRT);
});

function throwAndTrack(f) {
  const s = session(f);
  s.player.boomerang = 20;
  swing(s);
  let maxDx = 0, maxRise = 0, t = 0;
  const x0 = s.player.body.x, y0 = s.player.body.y + 1;
  const count = s.boomerangs.length;
  while (s.boomerangs.length && t < 6) {
    for (const b of s.boomerangs) { maxDx = Math.max(maxDx, b.x - x0); maxRise = Math.max(maxRise, b.y - y0); }
    s.update(DT, inp()); t += DT;
  }
  return { s, maxDx, maxRise, t, count };
}

test('boomerang 1 travels ~10.5', () => {
  assert.ok(Math.abs(throwAndTrack(fx(0, 0, 0)).maxDx - 7.4) < 0.6);
  const r = throwAndTrack(fx(0, 0, 1));
  assert.ok(r.maxDx > 10 && r.maxDx < 11.5, `maxDx ${r.maxDx}`);
});

test('boomerang 2 throws two, second rises', () => {
  const r = throwAndTrack(fx(0, 0, 2));
  assert.equal(r.count, 2);
  assert.ok(r.maxRise > 3, `rise ${r.maxRise}`);
});

test('cannot throw again until both returned', () => {
  const s = session(fx(0, 0, 2));
  s.player.boomerang = 20;
  swing(s);
  run(s, 0.5);
  swing(s);
  assert.equal(s.boomerangs.length, 2);
});

test('boomerang 3 returns faster', () => {
  const slow = throwAndTrack(fx(0, 0, 1)).t;
  const fast = throwAndTrack(fx(0, 0, 3)).t;
  assert.ok(fast < slow - 0.2, `slow ${slow} fast ${fast}`);
});

test('session defaults to base effects', () => {
  const lv = { recipe, grid: flatGrid(), spawn: { x: 5.5, y: 2 }, exitX: 50, enemies: [], bonusLoot: new Map(), retractSpikes: [] };
  assert.equal(new Session(lv).fx.reach, 1);
});

test('with boomerang power a block right in front is still dug', () => {
  const s = session(fx(0, 0, 0));
  s.player.boomerang = 20;
  s.grid.set(6, 2, T.DIRT);
  swing(s);
  assert.equal(s.grid.get(6, 2), T.AIR);
  assert.equal(s.boomerangs.length, 0);
  run(s, 0.4);
  swing(s);
  assert.equal(s.boomerangs.length, 1, 'open space: throws');
});
