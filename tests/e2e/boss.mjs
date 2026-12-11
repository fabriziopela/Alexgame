// Scontro con la Regina delle Sabbie nel browser: regia, barra del boss, 15 colpi, fascio di luce,
// cancello, frammento da 200 monete e salvataggio. Uso: node tests/e2e/boss.mjs [cartellaScreenshot]
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright');

const out = process.argv[2];
const base = process.env.BASE || 'http://localhost:8765/index.html';
const KEY = 'alex-the-miner/save/v1';
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
await ctx.addInitScript(([k]) => localStorage.setItem(k, JSON.stringify({ unlocked: 5, best: {}, audio: false, coins: 0 })), [KEY]);
const page = await ctx.newPage();
const errors = [];
page.on('console', (m) => { if ((m.type() === 'error' || m.type() === 'warning') && !m.text().includes('GL Driver') && !m.text().includes('404')) errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(e.message));
const shot = (n) => out && page.screenshot({ path: `${out}/boss-${n}.png` });
const g = (fn, arg) => page.evaluate(fn, arg);
const waitFor = (fn, timeout = 20000) => page.waitForFunction(fn, null, { timeout });
const setInput = (keys) => g((k) => { window.__game.bot = { input: () => ({ left: false, right: false, jump: false, jumpPressed: false, hit: false, hitPressed: false, ...k }) }; }, keys);

await page.goto(`${base}?level=4&autostart=1`);
await waitFor(() => window.__game?.state === 'playing');
await g(() => {
  const s = window.__game.session; const b = s.level.boss; const p = s.player.body;
  s.enemies.length = 0; p.x = b.wallX - 2.5; p.y = b.floor; s.player.invuln = 9999; s.player.lastSafe = { x: p.x, y: p.y };
});
await setInput({ right: true });
await waitFor(() => window.__game.session.bossState === 'intro');
await page.waitForTimeout(500);
const focus = await g(() => ({ cam: window.__game.renderer.camX, ped: window.__game.session.level.boss.pedestalX }));
assert.ok(Math.abs(focus.cam - focus.ped) < 4, `camera on the fragment (cam ${focus.cam.toFixed(1)} ped ${focus.ped})`);
await shot('1-intro');
await waitFor(() => window.__game.session.bossState === 'emerge');
await setInput({});
await page.waitForTimeout(400);
await shot('2-emerge');
await waitFor(() => window.__game.session.bossState === 'fight');
assert.equal(await g(() => getComputedStyle(document.getElementById('boss-bar')).display !== 'none'), true, 'boss bar visible');
assert.equal(await g(() => document.querySelectorAll('#boss-bar .seg').length), 15);

// 15 colpi nelle finestre a terra; screenshot di ogni fase in volo
const shots = { 1: false, 2: false, 3: false };
for (let i = 0; i < 15; i++) {
  const phase = await g(() => window.__game.session.queen.phase);
  if (!shots[phase]) {
    await waitFor(() => window.__game.session.queen.state === 'attack', 20000);
    await page.waitForTimeout(phase === 2 ? 1200 : 1600);
    await shot(`3-phase${phase}`);
    shots[phase] = true;
  }
  await waitFor(() => window.__game.session.queen.state === 'ground', 30000);
  await g(() => window.__game.session.damageEnemy(window.__game.session.queen, 1));
}
assert.equal(await g(() => document.querySelectorAll('#boss-bar .seg.lost').length), 15);
await waitFor(() => window.__game.session.bossState === 'beam');
await page.waitForTimeout(800);
await shot('4-beam');
await waitFor(() => window.__game.session.bossState === 'done');
assert.equal(await g(() => { const s = window.__game.session; const b = s.level.boss; return s.grid.get(b.gateX, b.floor); }), 0, 'gate open');
await g(() => { const s = window.__game.session; s.player.body.x = s.level.boss.pedestalX + 0.5; });
await waitFor(() => window.__game.session.coins >= 200);
await shot('5-fragment');
// fine livello: monete accreditate e boss segnato
await g(() => { const s = window.__game.session; s.player.body.x = s.level.exitX + 0.5; s.player.body.y = s.level.colGround[s.level.exitX]; });
await waitFor(() => window.__game.state === 'result');
const saved = await g((k) => JSON.parse(localStorage.getItem(k)), KEY);
assert.ok(saved.coins >= 200, `coins ${saved.coins}`);
assert.deepEqual(saved.bosses, [4]);
assert.deepEqual(errors, [], 'no console errors');
await browser.close();
console.log('boss: OK');
