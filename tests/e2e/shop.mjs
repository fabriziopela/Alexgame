// Negozio: acquisti con conferma, doppio tocco, monete insufficienti, effetti in partita, accredito monete.
// Uso: node tests/e2e/shop.mjs [cartellaScreenshot]   (server su http://localhost:8765)
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright');

const out = process.argv[2];
const base = process.env.BASE || 'http://localhost:8765/index.html';
const KEY = 'alex-the-miner/save/v1';
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
await ctx.addInitScript(([k]) => {
  if (!sessionStorage.getItem('seeded')) {
    localStorage.setItem(k, JSON.stringify({ unlocked: 3, best: {}, audio: false, coins: 260, upgrades: { pickaxe: 0, star: 0, boomerang: 0 } }));
    sessionStorage.setItem('seeded', '1');
  }
}, [KEY]);
const page = await ctx.newPage();
const errors = [];
page.on('console', (m) => { if ((m.type() === 'error' || m.type() === 'warning') && !m.text().includes('GL Driver') && !m.text().includes('404')) errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(e.message));
const saved = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
const text = (sel) => page.textContent(sel);
const shot = (n) => out && page.screenshot({ path: `${out}/shop-${n}.png` });

await page.goto(base);
await page.waitForFunction(() => document.querySelector('#screen-title.show'));
assert.match(await text('#title-coins'), /260/);

await page.tap('#btn-shop');
await page.waitForFunction(() => document.querySelector('#screen-shop.show'));
await shot('1-open');
assert.match(await text('#shop-coins'), /260/);

// doppio tocco rapido su COMPRA: chiede conferma ma non compra
await page.$eval('[data-buy="boomerang"]', (b) => { b.click(); });
await page.$eval('[data-buy="boomerang"]', (b) => { b.click(); });
assert.equal((await saved()).coins, 260, 'quick double tap on COMPRA must not buy');
assert.match(await text('[data-buy="boomerang"]'), /CONFERMA/);
await page.waitForTimeout(500);

// primo tocco: chiede conferma, non scala
await page.tap('[data-buy="pickaxe"]');
await page.waitForTimeout(450);
assert.match(await text('[data-buy="pickaxe"]'), /CONFERMA/);
assert.equal((await saved()).coins, 260);
// conferma
await page.tap('[data-buy="pickaxe"]');
assert.equal((await saved()).coins, 210);
assert.equal((await saved()).upgrades.pickaxe, 1);
assert.equal(await page.$$eval('[data-key="pickaxe"] .pip.on', (e) => e.length), 1);

// livello 2 (200): richiesta + doppio tocco rapido sulla conferma → un solo acquisto
await page.waitForTimeout(500);
await page.tap('[data-buy="pickaxe"]');
await page.waitForTimeout(450);
await page.$eval('[data-buy="pickaxe"]', (b) => { b.click(); b.click(); b.click(); });
const s2 = await saved();
assert.equal(s2.upgrades.pickaxe, 2, 'bought level 2 once');
assert.equal(s2.coins, 10, 'charged once');

// invincibilità 30: monete insufficienti
assert.equal(await page.$eval('[data-buy="star"]', (b) => b.disabled), true);
assert.match(await text('[data-key="star"]'), /Ti mancano 20 monete/);
await shot('2-after');

// in partita gli effetti sono attivi
await page.tap('#btn-shop-back');
await page.tap('#btn-play');
await page.waitForFunction(() => window.__game.state === 'intro');
const vp = page.viewportSize();
await page.touchscreen.tap(vp.width / 2, vp.height / 2);
await page.waitForFunction(() => window.__game.state === 'playing');
assert.equal(await page.evaluate(() => window.__game.session.fx.oneHitStone), true);
assert.equal(await page.evaluate(() => window.__game.session.fx.reach), 2);
assert.match(await text('#hud-coins'), /0/);

// monete raccolte e Ricomincia: accredito una sola volta
await page.evaluate(() => { const s = window.__game.session; s.coins = 3; s.score = 450; });
await page.waitForTimeout(100);
assert.match(await text('#hud-coins'), /3/);
await page.tap('#btn-pause');
await page.tap('#btn-restart');
await page.waitForFunction(() => window.__game.state === 'intro');
assert.equal((await saved()).coins, 10 + 3 + 2, 'credited once: 3 from blocks + 2 from score');
await page.touchscreen.tap(vp.width / 2, vp.height / 2);
await page.waitForFunction(() => window.__game.state === 'playing');
await page.tap('#btn-pause');
await page.tap('#btn-pause-levels');
assert.equal((await saved()).coins, 15, 'empty attempt adds nothing');

// fine livello: il risultato mostra le monete guadagnate
await page.tap('#btn-levels-back');
await page.tap('#btn-play');
await page.waitForFunction(() => window.__game.state === 'intro');
await page.touchscreen.tap(vp.width / 2, vp.height / 2);
await page.waitForFunction(() => window.__game.state === 'playing');
await page.evaluate(() => { const s = window.__game.session; s.coins = 4; s.score = 200; s.time = 0.05; });
await page.waitForFunction(() => window.__game.state === 'result', null, { timeout: 5000 });
assert.match(await text('#result-stats'), /Monete guadagnate/);
assert.match(await text('#result-stats'), /5/);
assert.equal((await saved()).coins, 20);
await shot('3-result');

assert.deepEqual(errors, [], 'no console errors');
await browser.close();
console.log('shop: OK');
