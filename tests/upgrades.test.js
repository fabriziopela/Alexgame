import { test } from 'node:test';
import assert from 'node:assert/strict';
import { UPGRADES, UPGRADE_KEYS, MAX_LEVEL, nextCost, buyUpgrade, upgradeEffects, BASE_FX } from '../src/game/upgrades.js';

const fresh = (coins = 0) => ({ coins, upgrades: { pickaxe: 0, star: 0, boomerang: 0, income: 0 } });

test('costs match the spec', () => {
  assert.deepEqual(UPGRADE_KEYS, ['pickaxe', 'star', 'boomerang', 'income']);
  assert.deepEqual(UPGRADES.pickaxe.map((u) => u.cost), [50, 200, 500]);
  assert.deepEqual(UPGRADES.star.map((u) => u.cost), [30, 300, 500]);
  assert.deepEqual(UPGRADES.boomerang.map((u) => u.cost), [50, 200, 300]);
  for (const k of UPGRADE_KEYS) for (const u of UPGRADES[k]) assert.ok(u.title && u.desc);
});

test('buy in order', () => {
  const s = fresh(1000);
  assert.equal(nextCost(s.upgrades, 'pickaxe'), 50);
  assert.deepEqual(buyUpgrade(s, 'pickaxe'), { ok: true, cost: 50 });
  assert.equal(s.upgrades.pickaxe, 1);
  assert.equal(s.coins, 950);
  assert.equal(nextCost(s.upgrades, 'pickaxe'), 200);
});

test('not enough coins', () => {
  const s = fresh(29);
  assert.deepEqual(buyUpgrade(s, 'star'), { ok: false, reason: 'coins', cost: 30 });
  assert.equal(s.coins, 29);
  assert.equal(s.upgrades.star, 0);
});

test('max level', () => {
  const s = fresh(5000);
  for (let i = 0; i < 3; i++) assert.equal(buyUpgrade(s, 'boomerang').ok, true);
  assert.equal(nextCost(s.upgrades, 'boomerang'), null);
  assert.deepEqual(buyUpgrade(s, 'boomerang'), { ok: false, reason: 'max' });
  assert.equal(s.coins, 5000 - 550);
});

test('buy twice only charges once per level', () => {
  const s = fresh(250);
  assert.equal(buyUpgrade(s, 'pickaxe').ok, true); // 50 → 200 rimaste
  assert.equal(buyUpgrade(s, 'pickaxe').ok, true); // 200 → 0
  assert.deepEqual(buyUpgrade(s, 'pickaxe'), { ok: false, reason: 'coins', cost: 500 });
  assert.equal(s.coins, 0);
  assert.equal(s.upgrades.pickaxe, 2);
});

test('effects per level', () => {
  const fx = (p, st, b) => upgradeEffects({ pickaxe: p, star: st, boomerang: b });
  assert.deepEqual(BASE_FX, fx(0, 0, 0));
  assert.deepEqual(fx(0, 0, 0), { oneHitStone: false, reach: 1, oneHitKill: false, starTime: 5, starBreaksBlocks: false, boomerangRange: 7, boomerangDouble: false, boomerangReturn: 1, incomeBonus: 0 });
  assert.equal(fx(1, 0, 0).oneHitStone, true);
  assert.equal(fx(1, 0, 0).reach, 1);
  assert.equal(fx(2, 0, 0).reach, 2);
  assert.equal(fx(2, 0, 0).oneHitKill, false);
  assert.equal(fx(3, 0, 0).oneHitKill, true);
  assert.equal(fx(3, 0, 0).oneHitStone, true);
  assert.equal(fx(0, 1, 0).starTime, 10);
  assert.equal(fx(0, 2, 0).starTime, 15);
  assert.equal(fx(0, 2, 0).starBreaksBlocks, false);
  assert.equal(fx(0, 3, 0).starBreaksBlocks, true);
  assert.equal(fx(0, 3, 0).starTime, 15);
  assert.equal(fx(0, 0, 1).boomerangRange, 10.5);
  assert.equal(fx(0, 0, 1).boomerangDouble, false);
  assert.equal(fx(0, 0, 2).boomerangDouble, true);
  assert.equal(fx(0, 0, 2).boomerangReturn, 1);
  assert.equal(fx(0, 0, 3).boomerangReturn, 1.6);
  assert.equal(fx(0, 0, 3).boomerangRange, 10.5);
});

test('income costs and percentages', () => {
  assert.deepEqual(UPGRADES.income.map((u) => u.cost), [40, 120, 300, 600, 1000]);
  assert.deepEqual(UPGRADES.income.map((u) => u.pct), [10, 20, 35, 50, 75]);
  assert.deepEqual(MAX_LEVEL, { pickaxe: 3, star: 3, boomerang: 3, income: 5 });
});

test('income goes to level 5 then max', () => {
  const s = fresh(5000);
  for (let i = 0; i < 5; i++) assert.equal(buyUpgrade(s, 'income').ok, true);
  assert.equal(s.upgrades.income, 5);
  assert.equal(nextCost(s.upgrades, 'income'), null);
  assert.deepEqual(buyUpgrade(s, 'income'), { ok: false, reason: 'max' });
  assert.equal(s.coins, 5000 - 2060);
});

test('incomeBonus per level', () => {
  const b = [0, 1, 2, 3, 4, 5].map((l) => upgradeEffects({ pickaxe: 0, star: 0, boomerang: 0, income: l }).incomeBonus);
  assert.deepEqual(b, [0, 0.1, 0.2, 0.35, 0.5, 0.75]);
});
