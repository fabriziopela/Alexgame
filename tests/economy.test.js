import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from '../src/world/levels.js';
import { generateLevel } from '../src/world/generator.js';
import { validateLevel } from '../src/world/validator.js';
import { Session } from '../src/game/session.js';
import { coinsFromScore, bankAttempt } from '../src/game/economy.js';
import { T, TILE_INFO } from '../src/world/tiles.js';
import { PHYS } from '../src/config.js';
import { flatGrid, inp } from './helpers.js';

const DT = PHYS.DT;
const levels = LEVELS.map((r) => generateLevel(r));
const total = (lv) => [...lv.coinLoot.values()].reduce((a, b) => a + b, 0);

test('every level hides 20-30 coins', () => {
  for (const lv of levels) assert.ok(total(lv) >= 20 && total(lv) <= 30, `level ${lv.recipe.id}: ${total(lv)}`);
});

test('coin loot only on breakable tiles', () => {
  for (const lv of levels) for (const k of lv.coinLoot.keys()) {
    const [x, y] = k.split(',').map(Number);
    const info = TILE_INFO[lv.grid.get(x, y)];
    assert.ok(info.breakable && info.solid && !info.bonus, `level ${lv.recipe.id} ${k}`);
  }
});

test('each level has 3 gold veins worth 3-5', () => {
  for (const lv of levels) {
    const golds = [...lv.coinLoot.entries()].filter(([k]) => { const [x, y] = k.split(',').map(Number); return lv.grid.get(x, y) === T.GOLD; });
    assert.equal(golds.length, 3, `level ${lv.recipe.id}`);
    for (const [, v] of golds) assert.ok(v >= 3 && v <= 5);
  }
});

test('levels still validate with gold veins', () => {
  for (const lv of levels) assert.equal(validateLevel(lv).ok, true, `level ${lv.recipe.id}`);
});

const recipe = { id: 0, time: 120, enemySpeed: 2, zombieHp: 1, mummyHp: 2, indoor: false };
function coinSession(id = T.DIRT, value = 1) {
  const lv = { recipe, grid: flatGrid(60, 20), spawn: { x: 5.5, y: 2 }, exitX: 50, enemies: [], bonusLoot: new Map(), retractSpikes: [], coinLoot: new Map([['6,2', value]]) };
  lv.grid.set(6, 2, id);
  const s = new Session(lv); s.start();
  for (let i = 0; i < 5; i++) s.update(DT, inp());
  return s;
}

test('breaking a coin block spawns a coin that is collected', () => {
  const s = coinSession();
  s.update(DT, inp({ hit: true, hitPressed: true }));
  assert.equal(s.pickups.filter((p) => p.kind === 'coin').length, 1);
  for (let t = 0; t < 2; t += DT) s.update(DT, inp());
  assert.equal(s.coins, 1);
  assert.ok(s.drainEvents().some((e) => e.type === 'coin'));
});

test('gold vein gives 3-5', () => {
  const s = coinSession(T.GOLD, 4);
  s.update(DT, inp({ hit: true, hitPressed: true }));
  for (let t = 0; t < 0.4; t += DT) s.update(DT, inp());
  s.update(DT, inp({ hit: true, hitPressed: true }));
  for (let t = 0; t < 2.5; t += DT) s.update(DT, inp());
  assert.equal(s.coins, 4);
});

test('coinsFromScore', () => {
  assert.equal(coinsFromScore(399), 1);
  assert.equal(coinsFromScore(400), 2);
  assert.equal(coinsFromScore(0), 0);
});

const save = (income = 0) => ({ coins: 10, upgrades: { pickaxe: 0, star: 0, boomerang: 0, income } });

test('bankAttempt credits blocks + score coins', () => {
  const s = coinSession(); s.coins = 7; s.score = 1250;
  const sv = save();
  assert.deepEqual(bankAttempt(sv, s), { fromBlocks: 7, fromScore: 6, bonus: 0, total: 13 });
  assert.equal(sv.coins, 23);
});

test('bankAttempt is idempotent', () => {
  const s = coinSession(); s.coins = 3; s.score = 400;
  const sv = save();
  bankAttempt(sv, s);
  assert.deepEqual(bankAttempt(sv, s), { fromBlocks: 0, fromScore: 0, bonus: 0, total: 0 });
  assert.equal(sv.coins, 15);
});

test('lost attempt still banks', () => {
  const s = coinSession(); s.coins = 2; s.score = 600;
  s.lose('time');
  const sv = save();
  assert.equal(bankAttempt(sv, s).total, 5);
});

test('bankAttempt applies income bonus', () => {
  const s = coinSession(); s.coins = 22; s.score = 1650;
  const sv = save(3);
  assert.deepEqual(bankAttempt(sv, s), { fromBlocks: 22, fromScore: 8, bonus: 10, total: 40 });
  assert.equal(sv.coins, 50);
});

test('bonus rounds down', () => {
  const s = coinSession(); s.coins = 1; s.score = 0;
  const sv = save(5);
  assert.deepEqual(bankAttempt(sv, s), { fromBlocks: 1, fromScore: 0, bonus: 0, total: 1 });
});

test('bankAttempt with bonus is idempotent', () => {
  const s = coinSession(); s.coins = 10; s.score = 0;
  const sv = save(5);
  assert.equal(bankAttempt(sv, s).total, 17);
  assert.equal(bankAttempt(sv, s).total, 0);
  assert.equal(sv.coins, 27);
});
