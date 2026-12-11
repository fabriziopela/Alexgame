// Regressione: un nemico eliminato deve sparire dallo schermo (non restare fermo e visibile).
// Uso: node tests/e2e/enemy-death.mjs   (server su http://localhost:8765)
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright');

const base = process.env.BASE || 'http://localhost:8765/index.html';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 844, height: 390 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));

for (const [lvl, type] of [[1, 'zombie'], [4, 'mummy'], [3, 'bat']]) {
  await page.goto(`${base}?level=${lvl}&autostart=1`);
  await page.waitForFunction(() => window.__game?.state === 'playing');
  await page.evaluate((t) => {
    const g = window.__game, s = g.session;
    const e = s.enemies.find((en) => en.type === t);
    window.__target = e;
    const p = s.player.body;
    p.x = e.body.x - 3; p.y = s.level.colGround[Math.floor(p.x)]; s.player.invuln = 999;
    g.bot = { input: () => ({ left: false, right: false, jump: false, jumpPressed: false, hit: false, hitPressed: false }) };
  }, type);
  await page.waitForTimeout(300);
  // elimina il nemico come farebbe il piccone
  await page.evaluate(() => { const s = window.__game.session, e = window.__target; e.hp = 1; s.damageEnemy(e, 1); });
  await page.waitForTimeout(300);
  const st = await page.evaluate(() => {
    const e = window.__target, v = window.__game.renderer.enemyViews.get(e);
    return { alive: e.alive, visible: v.group.visible };
  });
  assert.equal(st.alive, false, `${type} should be dead`);
  assert.equal(st.visible, false, `${type} must disappear when killed (visible=${st.visible})`);
}
assert.deepEqual(errors, []);
await browser.close();
console.log('enemy-death: OK');
