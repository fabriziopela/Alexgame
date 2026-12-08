import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createTrap } from '../src/game/traps.js';
import { Session } from '../src/game/session.js';
import { PHYS } from '../src/config.js';
import { T } from '../src/world/tiles.js';
import { flatGrid, inp } from './helpers.js';

const DT = PHYS.DT;
const recipe = { id: 0, time: 120, enemySpeed: 2, zombieHp: 1, mummyHp: 2, indoor: true };
function sess(traps, { holes = [], ceiling = 9, px = 5.5 } = {}) {
  const grid = flatGrid(80, 20, holes);
  for (let x = 0; x < 80; x++) for (let y = ceiling; y < 20; y++) grid.set(x, y, T.DARKSTONE);
  const lv = { recipe, grid, spawn: { x: px, y: 2 }, exitX: 75, enemies: [], bonusLoot: new Map(), retractSpikes: [], traps };
  const s = new Session(lv); s.start();
  return s;
}
const run = (s, secs, i = inp()) => { for (let t = 0; t < secs; t += DT) s.update(DT, i); };
const statesOf = (s, trap, secs) => { const out = []; for (let t = 0; t < secs; t += DT) { s.update(DT, inp()); if (out.at(-1) !== trap.state) out.push(trap.state); } return out; };

test('rock shakes then falls and reforms', () => {
  const s = sess([{ type: 'rock', x: 10.5, y: 2, top: 9 }], { px: 10.5 });
  s.player.invuln = 99;
  const r = s.traps[0];
  const st = statesOf(s, r, 6);
  assert.deepEqual(st.slice(0, 5), ['shake', 'fall', 'gone', 'idle', 'shake'].slice(0, st.length >= 5 ? 5 : st.length));
  assert.ok(st.includes('fall') && st.indexOf('shake') < st.indexOf('fall'));
});

test('log rolls left and falls in pits', () => {
  const holes = [20, 21, 22];
  const s = sess([{ type: 'logs', x: 40.5, y: 2 }], { holes, px: 28.5 });
  s.player.invuln = 99;
  const tr = s.traps[0];
  run(s, 6);
  assert.ok(tr.spawned >= 2);
  s.player.body.x = 10.5; // lontano, lascia rotolare
  run(s, 8);
  for (const l of tr.logs) assert.ok(l.body.x > 19, `log passed the pit x=${l.body.x}`);
});

test('guillotine cycle timing', () => {
  const s = sess([{ type: 'guillotine', x: 10.5, y: 2, top: 7, phase: 0 }], { px: 30.5 });
  const g = s.traps[0];
  const marks = [];
  for (let t = 0; t < 3.1; t += DT) { s.update(DT, inp()); if (marks.at(-1)?.[0] !== g.state) marks.push([g.state, +t.toFixed(2)]); }
  const names = marks.map((m) => m[0]);
  assert.deepEqual(names.slice(0, 4), ['up', 'falling', 'down', 'rising']);
  const at = (n) => marks.find((m) => m[0] === n)[1];
  assert.ok(Math.abs(at('falling') - 1.6) < 0.05);
  assert.ok(Math.abs(at('down') - 1.75) < 0.05);
  assert.ok(Math.abs(at('rising') - 2.25) < 0.05);
});

test('guillotine warns before falling', () => {
  const s = sess([{ type: 'guillotine', x: 10.5, y: 2, top: 7, phase: 0 }], { px: 30.5 });
  run(s, 1.45);
  assert.equal(s.traps[0].warning, true);
});

test('crusher cycle', () => {
  const s = sess([{ type: 'crusher', x: 10, y: 2, top: 9, phase: 0 }], { px: 30.5 });
  const c = s.traps[0];
  run(s, 2.2);
  assert.ok(['falling', 'down'].includes(c.state));
  assert.ok(c.hurtBoxes().length > 0);
  run(s, 1.0);
  assert.ok(['rising', 'up'].includes(c.state));
});

test('pendulum sweeps through the path', () => {
  const s = sess([{ type: 'pendulum', x: 10.5, y: 2, top: 9 }], { px: 30.5 });
  const p = s.traps[0];
  let minY = 99, minX = 99, maxX = -99;
  for (let t = 0; t < 2.6; t += DT) { s.update(DT, inp()); const [b] = p.hurtBoxes(); minY = Math.min(minY, b.y); minX = Math.min(minX, b.x); maxX = Math.max(maxX, b.x); }
  assert.ok(minY < 3.5, `lowest ${minY}`);
  assert.ok(maxX - minX > 4, `sweep ${maxX - minX}`);
});

test('darts fire at feet height', () => {
  const s = sess([{ type: 'darts', x: 14.5, y: 2 }], { px: 8.5 });
  s.player.invuln = 99;
  let warned = false;
  for (let t = 0; t < 3; t += DT) { s.update(DT, inp()); if (s.traps[0].warning) warned = true; }
  assert.equal(warned, true);
  const darts = s.projectiles.filter((p) => p.kind === 'dart');
  assert.ok(darts.length >= 1 || s.traps[0].fired >= 1);
  assert.ok(s.traps[0].fired >= 1);
  assert.ok(s.traps[0].lastDartY < 2.6);
});

test('fire jet warns before burning', () => {
  const s = sess([{ type: 'fire', x: 10.5, y: 2, phase: 0 }], { px: 30.5 });
  const f = s.traps[0];
  const st = statesOf(s, f, 3.6);
  assert.deepEqual(st.slice(0, 3), ['off', 'warn', 'on']);
});

test('traps hurt the player', () => {
  const s = sess([{ type: 'fire', x: 5.5, y: 2, phase: 2.4 }]);
  run(s, 0.3);
  assert.equal(s.player.hearts, 2);
});

test('traps respect invuln and star', () => {
  const a = sess([{ type: 'fire', x: 5.5, y: 2, phase: 2.4 }]);
  a.player.star = 5;
  run(a, 0.5);
  assert.equal(a.player.hearts, 3);
  const b = sess([{ type: 'fire', x: 5.5, y: 2, phase: 2.4 }]);
  b.player.invuln = 2;
  run(b, 0.5);
  assert.equal(b.player.hearts, 3);
});

test('swing breaks a log and a falling rock', () => {
  const s = sess([{ type: 'logs', x: 20.5, y: 2 }], { px: 10.5 });
  const tr = s.traps[0];
  let t = 0;
  while (!tr.logs.some((l) => l.body.x < 12.4) && t < 10) { s.update(DT, inp()); t += DT; }
  s.update(DT, inp({ hit: true, hitPressed: true }));
  assert.equal(tr.logs.length, 0);
  assert.equal(s.player.hearts, 3);
  const r = sess([{ type: 'rock', x: 6.5, y: 2, top: 9 }], { px: 6.0 });
  const rock = r.traps[0];
  t = 0;
  while (!(rock.state === 'fall' && rock.ry < 3.6) && t < 3) { r.update(DT, inp()); t += DT; }
  r.player.facing = 1;
  r.player.body.x = 5.6;
  r.update(DT, inp({ hit: true, hitPressed: true }));
  assert.equal(rock.state, 'gone');
});

test('traps far from camera do not update', () => {
  const s = sess([{ type: 'fire', x: 60.5, y: 2, phase: 0 }], { px: 5.5 });
  run(s, 3);
  assert.equal(s.traps[0].t, 0);
});
