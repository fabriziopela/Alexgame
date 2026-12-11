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
