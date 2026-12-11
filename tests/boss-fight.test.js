import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from '../src/world/levels.js';
import { generateLevel } from '../src/world/generator.js';
import { Session } from '../src/game/session.js';
import { upgradeEffects, BASE_FX } from '../src/game/upgrades.js';
import { runBot } from '../src/game/bot.js';
import { T } from '../src/world/tiles.js';
import { PHYS } from '../src/config.js';
import { inp } from './helpers.js';

const DT = PHYS.DT;

function arena({ looted = false, fx = BASE_FX } = {}) {
  const lv = generateLevel(LEVELS[3]);
  lv.enemies.length = 0;
  const s = new Session(lv, fx, { bossLooted: looted });
  s.start();
  const b = lv.boss;
  const p = s.player.body;
  p.x = b.wallX - 1.5; p.y = b.floor; p.vx = 0; p.vy = 0;
  s.player.lastSafe = { x: p.x, y: p.y };
  s.player.invuln = 999;
  return { s, lv, b };
}
const run = (s, secs, i = inp()) => { const ev = []; for (let t = 0; t < secs; t += DT) { s.update(DT, i); ev.push(...s.drainEvents().map((e) => ({ ...e, t }))); } return ev; };
function toFight(opts) {
  const a = arena(opts);
  run(a.s, 0.6, inp({ right: true }));        // entra
  run(a.s, 1.1);                                // inquadratura
  run(a.s, 0.4, inp({ right: true }));        // un passo avanti
  run(a.s, 1.4);                                // emersione
  return a;
}
const queen = (s) => s.queen;
function untilState(s, st, max = 12) { let t = 0; while (queen(s).state !== st && t < max) { s.update(DT, inp()); t += DT; } return t; }

test('entering shows the fragment for 1 s with input locked', () => {
  const { s, b } = arena();
  const ev = run(s, 0.6, inp({ right: true }));
  assert.equal(s.bossState, 'intro');
  const focus = ev.find((e) => e.type === 'cameraFocus');
  assert.ok(focus && Math.abs(focus.x - (b.pedestalX + 0.5)) < 0.01 && focus.duration === 1);
  const x = s.player.body.x;
  run(s, 0.8, inp({ right: true }));
  assert.ok(Math.abs(s.player.body.x - x) < 0.3, 'input locked during the shot');
  run(s, 0.4);
  assert.equal(s.bossState, 'waiting');
});

test('looted save skips the fragment shot', () => {
  const { s } = arena({ looted: true });
  const ev = run(s, 0.6, inp({ right: true }));
  assert.equal(ev.some((e) => e.type === 'cameraFocus'), false);
  assert.ok(['waiting', 'emerge'].includes(s.bossState));
});

test('queen emerges after one step forward', () => {
  const { s } = arena();
  run(s, 0.6, inp({ right: true }));
  run(s, 1.1);
  assert.equal(s.queen, null);
  const ev = run(s, 0.4, inp({ right: true }));
  assert.ok(ev.some((e) => e.type === 'bossEmerge'));
  assert.ok(s.queen);
  run(s, 1.4);
  assert.equal(s.bossState, 'fight');
});

test('timer is frozen during the fight', () => {
  const { s } = arena();
  run(s, 0.6, inp({ right: true }));
  const t0 = s.time;
  run(s, 1.1); run(s, 0.4, inp({ right: true })); run(s, 6);
  assert.equal(s.time, t0);
});

test('phase 1 throws 3 potions 2 s apart then lands for 5 s', () => {
  const { s } = toFight();
  const ev = run(s, 7);
  const pots = ev.filter((e) => e.type === 'potion').map((e) => e.t);
  assert.equal(pots.length, 3);
  assert.ok(Math.abs(pots[1] - pots[0] - 2) < 0.05 && Math.abs(pots[2] - pots[1] - 2) < 0.05);
  untilState(s, 'land');
  untilState(s, 'ground');
  let t = 0; while (queen(s).state === 'ground' && t < 8) { s.update(DT, inp()); t += DT; }
  assert.ok(Math.abs(t - 5) < 0.1, `ground for ${t.toFixed(2)} s`);
});

test('phase 2 sends 2 waves of 3 one-hit mummies 3 s apart', () => {
  const { s } = toFight();
  queen(s).hits = 5; queen(s).beginRise();
  const ev = run(s, 6);
  const waves = ev.filter((e) => e.type === 'summon').map((e) => e.t);
  assert.equal(waves.length, 2);
  assert.ok(Math.abs(waves[1] - waves[0] - 3) < 0.05);
  const mummies = s.enemies.filter((e) => e.summoned);
  assert.equal(mummies.length, 6);
  for (const m of mummies) assert.equal(m.maxHp, 1);
});

test('phase 3 drops sand 3 times after a 0.7 s warning', () => {
  const { s } = toFight();
  queen(s).hits = 10; queen(s).beginRise();
  const ev = run(s, 7);
  const warns = ev.filter((e) => e.type === 'sandWarn').map((e) => e.t);
  const falls = ev.filter((e) => e.type === 'sand').map((e) => e.t);
  assert.equal(warns.length, 3);
  assert.ok(Math.abs(warns[1] - warns[0] - 2) < 0.05);
  assert.equal(falls.length, 3);
  assert.ok(Math.abs(falls[0] - warns[0] - 0.7) < 0.05);
});

function hitOnGround(s, n) {
  for (let i = 0; i < n; i++) { untilState(s, 'ground', 20); s.damageEnemy(queen(s), 1); }
}

test('phases change at 5 and 10 hits', () => {
  const { s } = toFight();
  hitOnGround(s, 4);
  assert.equal(queen(s).phase, 1);
  hitOnGround(s, 1);
  assert.equal(queen(s).phase, 2);
  assert.equal(queen(s).state, 'rise');
  hitOnGround(s, 5);
  assert.equal(queen(s).phase, 3);
});

test('flying queen cannot be hit', () => {
  const { s } = toFight();
  untilState(s, 'attack');
  s.damageEnemy(queen(s), 1);
  assert.equal(queen(s).hits, 0);
});

test('one-hit pickaxe removes only one hit', () => {
  const { s } = toFight({ fx: upgradeEffects({ pickaxe: 3, star: 0, boomerang: 0, income: 0 }) });
  hitOnGround(s, 1);
  assert.equal(queen(s).hits, 1);
  assert.equal(queen(s).alive, true);
});

test('each hit taken in the fight costs half a heart', () => {
  const { s } = toFight();
  s.player.invuln = 0;
  s.hurtPlayer(s.player.body.x + 1);
  assert.equal(s.player.hearts, 2.5);
});

test('defeat clears summoned mummies', () => {
  const { s } = toFight();
  queen(s).hits = 5; queen(s).beginRise();
  run(s, 1.5);
  assert.ok(s.enemies.some((e) => e.summoned && e.alive));
  queen(s).hits = 14;
  hitOnGround(s, 1);
  run(s, 0.1);
  assert.equal(s.enemies.some((e) => e.summoned && e.alive), false);
  assert.equal(s.bossState, 'beam');
});

test('beam then gate opens and fragment gives 200 coins', () => {
  const { s, b, lv } = toFight();
  queen(s).hits = 14; hitOnGround(s, 1);
  const t0 = s.time;
  const ev = run(s, 2.2);
  assert.ok(ev.some((e) => e.type === 'beam'));
  assert.ok(ev.some((e) => e.type === 'gateOpen'));
  assert.equal(s.bossState, 'done');
  for (let y = b.floor; y < b.floor + 3; y++) assert.equal(lv.grid.get(b.gateX, y), T.AIR);
  const coins0 = s.coins;
  s.player.body.x = b.pedestalX + 0.5;
  const ev2 = run(s, 1.5);
  assert.ok(ev2.some((e) => e.type === 'fragment'));
  assert.equal(s.coins - coins0, 200);
  assert.ok(s.time < t0, 'timer runs again');
});

test('no fragment when looted', () => {
  const { s, b } = toFight({ looted: true });
  queen(s).hits = 14; hitOnGround(s, 1);
  run(s, 2.2);
  assert.equal(s.pickups.some((p) => p.kind === 'fragment'), false);
  s.player.body.x = b.pedestalX + 0.5;
  run(s, 1);
  assert.equal(s.coins, 0);
});

test('leaving the room keeps the fight going', () => {
  const { s, b } = toFight();
  const t0 = s.time;
  s.player.body.x = b.wallX - 4;
  run(s, 3);
  assert.equal(s.bossState, 'fight');
  assert.equal(s.time, t0);
});

test('dying in the fight restarts cleanly', () => {
  const { s } = toFight();
  s.player.invuln = 0; s.player.hearts = 0.5;
  s.hurtPlayer(s.player.body.x + 1);
  assert.equal(s.status, 'lost');
  const fresh = generateLevel(LEVELS[3]);
  assert.equal(fresh.grid.get(fresh.boss.gateX, fresh.boss.floor), T.GATE);
});

test('bot defeats the queen', () => {
  const res = runBot(generateLevel(LEVELS[3]), Session, { hearts: 99 });
  assert.equal(res.won, true, `stopped at x=${res.x}`);
  assert.equal(res.session.bossState, 'done');
});

test('mummies never spawn on top of Alex and emerge harmlessly', () => {
  for (const spot of ['left', 'right']) {
    const { s, b } = toFight();
    const p = s.player.body;
    p.x = spot === 'left' ? b.x0 + 2.3 : b.x1 - 1.6;
    s.player.invuln = 0;
    queen(s).hits = 5; queen(s).beginRise();
    let hurtAtSpawn = false;
    for (let t = 0; t < 2.0; t += DT) {
      const before = s.player.hearts;
      s.update(DT, inp());
      const fresh = s.enemies.filter((e) => e.summoned);
      if (fresh.length && s.player.hearts < before) hurtAtSpawn = true;
    }
    assert.ok(s.enemies.some((e) => e.summoned), 'a wave was summoned');
    for (const m of s.enemies.filter((e) => e.summoned)) assert.ok(Math.abs(m.body.x - p.x) >= 2.5, `${spot}: mummy at ${m.body.x.toFixed(1)}, Alex at ${p.x.toFixed(1)}`);
    assert.equal(hurtAtSpawn, false, `${spot}: hurt on spawn`);
  }
});

test('leaving the room before the fight starts unfreezes the timer and keeps full damage', () => {
  const { s, b } = arena();
  run(s, 0.6, inp({ right: true }));
  run(s, 1.1);
  assert.equal(s.bossState, 'waiting');
  s.player.body.x = b.wallX - 20; s.player.body.y = s.level.colGround[b.wallX - 20];
  const t0 = s.time;
  run(s, 2);
  assert.ok(s.time < t0 - 1.5, 'timer runs outside the pyramid');
  s.player.invuln = 0;
  s.hurtPlayer(s.player.body.x + 1);
  assert.equal(s.player.hearts, 2, 'full heart outside the fight');
});

test('half damage applies only inside the room during the fight', () => {
  const { s, b } = toFight();
  s.player.body.x = b.wallX - 10;
  s.player.invuln = 0;
  s.hurtPlayer(s.player.body.x + 1);
  assert.equal(s.player.hearts, 2);
});
