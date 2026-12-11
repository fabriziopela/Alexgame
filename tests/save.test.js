import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSave, saveProgress, recordResult, SAVE_KEY } from '../src/core/save.js';

const mem = (init = {}) => {
  const d = { ...init };
  return { getItem: (k) => (k in d ? d[k] : null), setItem: (k, v) => { d[k] = String(v); }, data: d };
};
const DEF = { unlocked: 1, best: {}, audio: true, coins: 0, upgrades: { pickaxe: 0, star: 0, boomerang: 0, income: 0 }, treasures: [], bosses: [] };
const throwing = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };

test('defaults when empty', () => {
  assert.deepEqual(loadSave(mem()), DEF);
});
test('save: corrupt json falls back', () => {
  assert.deepEqual(loadSave(mem({ [SAVE_KEY]: '{not json' })), DEF);
  assert.deepEqual(loadSave(mem({ [SAVE_KEY]: '{"unlocked":"x","best":5}' })), DEF);
});
test('storage throwing falls back', () => {
  assert.deepEqual(loadSave(throwing), DEF);
  assert.doesNotThrow(() => saveProgress({ unlocked: 2, best: {}, audio: true }, throwing));
});
test('missing storage falls back', () => {
  assert.deepEqual(loadSave(undefined), DEF);
});
test('round trip', () => {
  const st = mem();
  saveProgress({ unlocked: 4, best: { 1: { time: 90.5, score: 1200 } }, audio: false }, st);
  assert.deepEqual(loadSave(st), { ...DEF, unlocked: 4, best: { 1: { time: 90.5, score: 1200 } }, audio: false });
});
test('recordResult unlocks next and keeps best time', () => {
  const s = DEF;
  let r = recordResult(s, 1, 100, 1000);
  assert.equal(s.unlocked, 2);
  assert.equal(r.newRecord, true);
  r = recordResult(s, 1, 110, 1500);
  assert.equal(s.best[1].time, 100);
  assert.equal(s.best[1].score, 1500);
  assert.equal(r.newRecord, false);
  recordResult(s, 10, 100, 1);
  assert.equal(s.unlocked, 10);
});

import { creditCoins } from '../src/core/save.js';

test('loads a 0.9 save', () => {
  const s = loadSave(mem({ [SAVE_KEY]: JSON.stringify({ unlocked: 4, best: {}, audio: true }) }));
  assert.equal(s.unlocked, 4);
  assert.equal(s.coins, 0);
  assert.deepEqual(s.upgrades, { pickaxe: 0, star: 0, boomerang: 0, income: 0 });
});

test('clamps bad coins/upgrades', () => {
  const s = loadSave(mem({ [SAVE_KEY]: JSON.stringify({ unlocked: 2, coins: -5, upgrades: { pickaxe: 9, star: 'x', boomerang: 2 } }) }));
  assert.equal(s.coins, 0);
  assert.deepEqual(s.upgrades, { pickaxe: 3, star: 0, boomerang: 2, income: 0 });
});

test('coins and upgrades round trip', () => {
  const st = mem();
  const s = loadSave(st);
  s.coins = 123; s.upgrades.star = 2;
  saveProgress(s, st);
  const r = loadSave(st);
  assert.equal(r.coins, 123);
  assert.equal(r.upgrades.star, 2);
});

test('creditCoins adds whole coins and ignores negatives', () => {
  const s = loadSave(mem());
  creditCoins(s, 12.7);
  creditCoins(s, -4);
  assert.equal(s.coins, 12);
});

test('clamps income to 0-5', () => {
  const a = loadSave(mem({ [SAVE_KEY]: JSON.stringify({ unlocked: 1, coins: 5, upgrades: { pickaxe: 1, income: 9 } }) }));
  assert.equal(a.upgrades.income, 5);
  const b = loadSave(mem({ [SAVE_KEY]: JSON.stringify({ unlocked: 1, upgrades: { pickaxe: 1 } }) }));
  assert.equal(b.upgrades.income, 0);
});

test('old saves have no treasures', () => {
  const s = loadSave(mem({ [SAVE_KEY]: JSON.stringify({ unlocked: 5, coins: 30 }) }));
  assert.deepEqual(s.treasures, []);
});

test('treasures round trip and clamp', () => {
  const st = mem({ [SAVE_KEY]: JSON.stringify({ unlocked: 5, treasures: [3, 3, 'x', 99, -1, 2.5] }) });
  const s = loadSave(st);
  assert.deepEqual(s.treasures, [3]);
  s.treasures.push(7);
  saveProgress(s, st);
  assert.deepEqual(loadSave(st).treasures, [3, 7]);
});

import { markBoss } from '../src/core/save.js';

test('old saves have no bosses', () => {
  assert.deepEqual(loadSave(mem({ [SAVE_KEY]: JSON.stringify({ unlocked: 5 }) })).bosses, []);
});

test('bosses round trip and clamp', () => {
  const st = mem({ [SAVE_KEY]: JSON.stringify({ unlocked: 5, bosses: [4, 4, 'x', 99] }) });
  const s = loadSave(st);
  assert.deepEqual(s.bosses, [4]);
  markBoss(s, 4); markBoss(s, 9);
  saveProgress(s, st);
  assert.deepEqual(loadSave(st).bosses, [4, 9]);
});
