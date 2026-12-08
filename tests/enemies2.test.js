import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Enemy, ENEMY_DEFS } from '../src/game/enemies.js';
import { Fireball } from '../src/game/projectiles.js';
import { Session } from '../src/game/session.js';
import { upgradeEffects } from '../src/game/upgrades.js';
import { PHYS } from '../src/config.js';
import { T } from '../src/world/tiles.js';
import { flatGrid, inp } from './helpers.js';

const DT = PHYS.DT;
const recipe = { id: 0, time: 120, enemySpeed: 2, zombieHp: 2, mummyHp: 2, indoor: false };
function sess(enemies, fx) {
  const lv = { recipe, grid: flatGrid(80, 20), spawn: { x: 10.5, y: 2 }, exitX: 75, enemies, bonusLoot: new Map(), retractSpikes: [] };
  const s = new Session(lv, fx); s.start();
  return s;
}
const run = (s, secs, i = inp()) => { for (let t = 0; t < secs; t += DT) s.update(DT, i); };

test('all new types are defined', () => {
  for (const t of ['zombie', 'mummy', 'zombieElite', 'bat', 'scorpion', 'ghost', 'salamander', 'golem']) assert.ok(ENEMY_DEFS[t], t);
});

test('bat dives when player is below and climbs back', () => {
  const s = sess([{ type: 'bat', x: 12.5, y: 6 }]);
  s.player.invuln = 99;
  const b = s.enemies[0];
  let minY = 99, sawDive = false;
  for (let t = 0; t < 3; t += DT) { s.update(DT, inp()); minY = Math.min(minY, b.body.y); if (b.state === 'dive') sawDive = true; }
  assert.equal(sawDive, true);
  assert.ok(minY < 4, `minY ${minY}`);
  s.player.body.x = 25; // fuori dal raggio di picchiata ma ancora attivo
  run(s, 3);
  assert.ok(b.body.y > 5, `climbed back y=${b.body.y}`);
});

test('flying enemies ignore gravity', () => {
  const s = sess([{ type: 'bat', x: 30.5, y: 7 }]);
  s.player.body.x = 20.5; // lontano dalla picchiata, ma attivo
  run(s, 1);
  assert.ok(s.enemies[0].body.y > 5.5);
});

test('scorpion telegraphs then dashes', () => {
  const s = sess([{ type: 'scorpion', x: 13.5, y: 2 }]);
  s.player.invuln = 99;
  const sc = s.enemies[0];
  const states = [];
  let maxSpeed = 0;
  for (let t = 0; t < 1.2; t += DT) { s.update(DT, inp()); if (states.at(-1) !== sc.state) states.push(sc.state); maxSpeed = Math.max(maxSpeed, Math.abs(sc.body.vx)); }
  assert.ok(states.indexOf('windup') >= 0 && states.indexOf('dash') > states.indexOf('windup'), states.join(','));
  assert.ok(maxSpeed > 5, `speed ${maxSpeed}`);
});

test('ghost passes through walls', () => {
  const s = sess([{ type: 'ghost', x: 16.5, y: 2.5 }]);
  for (let y = 2; y < 8; y++) s.grid.set(14, y, T.STONE);
  s.player.invuln = 99;
  run(s, 4);
  assert.ok(s.enemies[0].body.x < 14, `x ${s.enemies[0].body.x}`);
});

test('ghost hurts only when visible', () => {
  const s = sess([{ type: 'ghost', x: 10.6, y: 2.2 }]);
  const g = s.enemies[0];
  g.cycle = 2.6; // trasparente
  g.updateVisibility(0);
  assert.equal(g.visible, false);
  s.update(DT, inp());
  assert.equal(s.player.hearts, 3);
  g.cycle = 0; g.updateVisibility(0);
  assert.equal(g.visible, true);
  run(s, 0.4); // dopo la comparsa completa (0,3 s)
  assert.equal(s.player.hearts, 2);
});

test('invisible ghost cannot be hurt even with one-hit pickaxe', () => {
  const s = sess([{ type: 'ghost', x: 11.5, y: 2.2 }], upgradeEffects({ pickaxe: 3, star: 0, boomerang: 0 }));
  const g = s.enemies[0];
  g.cycle = 2.6; g.updateVisibility(0);
  s.damageEnemy(g, 1);
  assert.equal(g.alive, true);
  assert.equal(g.hp, 2);
  g.cycle = 0; g.updateVisibility(0);
  s.damageEnemy(g, 1);
  assert.equal(g.alive, false);
});

test('salamander spits after windup and fireball hurts', () => {
  const s = sess([{ type: 'salamander', x: 16.5, y: 2 }]);
  const sa = s.enemies[0];
  let sawWindup = false, spat = false;
  for (let t = 0; t < 3 && s.player.hearts === 3; t += DT) {
    s.update(DT, inp());
    if (sa.state === 'windup') sawWindup = true;
    if (s.projectiles.length) spat = true;
  }
  assert.equal(sawWindup, true);
  assert.equal(spat, true);
  assert.equal(s.player.hearts, 2);
});

test('swing destroys fireball', () => {
  const s = sess([]);
  const f = new Fireball(11.5, 3, -1, 0);
  s.projectiles.push(f);
  s.update(DT, inp({ hit: true, hitPressed: true }));
  assert.equal(f.alive, false);
  assert.equal(s.player.hearts, 3);
});

test('golem needs 5 hits', () => {
  const s = sess([{ type: 'golem', x: 12, y: 2 }]);
  const g = s.enemies[0];
  for (let i = 0; i < 4; i++) s.damageEnemy(g, 1);
  assert.equal(g.alive, true);
  s.damageEnemy(g, 1);
  assert.equal(g.alive, false);
});

test('elite zombie has one more hp and is faster', () => {
  const z = new Enemy('zombie', 5, 2, recipe), e = new Enemy('zombieElite', 5, 2, recipe);
  assert.equal(e.hp, z.hp + 1);
  assert.ok(e.speed > z.speed);
});
