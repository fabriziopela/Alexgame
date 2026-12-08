# Negozio, monete, nuovi mostri e trappole — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Aggiungere ad Alex the Miner negozio con potenziamenti a 3 livelli, economia di monete, 6 nuovi tipi di nemico e 7 trappole mobili, mantenendo livelli completabili e di ~2 minuti.

**Architecture:** La logica nuova vive in moduli puri testabili in Node: `src/game/upgrades.js` (tabella e acquisti), `src/game/economy.js` (monete), estensioni di `enemies.js`, nuovi `projectiles.js` e `traps.js`; il generatore piazza trappole, nemici e monete; `Session` riceve gli effetti dei potenziamenti (`fx`). Renderer, audio e UI consumano stato ed eventi come oggi.

**Tech Stack:** come il progetto base (JS ES modules, Three.js 0.187 vendorizzato, Web Audio, `node:test`, Playwright).

**Spec:** `docs/superpowers/specs/2026-12-08-negozio-mostri-trappole-design.md` (si appoggia a `docs/superpowers/specs/2026-11-26-alex-the-miner-design.md`)

## Global Constraints

- Prezzi: Piccone 50/200/500; Invincibilità 30/300/500; Boomerang 50/200/300. Acquisto solo in ordine.
- Effetti: piccone 1 = blocchi da 2 colpi in 1 colpo; piccone 2 = raggio 2 colonne; piccone 3 = mostri uccisi in 1 colpo; invincibilità 10 s / 15 s / distrugge i blocchi rompibili a contatto; boomerang gittata 7→10,5 / due picconi (dritto + diagonale ~25°) / ritorno ×1,6.
- Monete: `floor(punteggio/200)` + monete dai blocchi; accreditate a ogni fine tentativo (vittoria, sconfitta, Ricomincia, uscita), una sola volta; 20–30 monete nascoste per livello.
- Logica in `src/game`, `src/world`, `src/core/{rng,save}.js`, `src/config.js` senza DOM né `three`.
- Testi UI in italiano; nessun elemento riconoscibile di altri giochi.
- Versione `0.10.0-beta`; `CACHE` del service worker `alex-the-miner-0.10.0-beta`.
- Bilanciamento misurato senza potenziamenti: bot 75–95 s (liv. 1–7), 85–100 s (liv. 8–10).
- Peso totale < 2 MB.

## Review Focus

1. **Doppio tocco su Conferma / monete esattamente sufficienti**: un solo acquisto, saldo mai negativo → test in Task 1 (`buy twice only charges once per level`) e Task 10 e2e.
2. **Uscita a metà livello e poi Ricomincia**: monete accreditate una sola volta per tentativo → test in Task 3 (`bankAttempt is idempotent`).
3. **Salvataggio dei tester 0.9 senza campi nuovi**: livelli sbloccati conservati, 0 monete, potenziamenti a 0 → test in Task 1 (`loads a 0.9 save`).
4. **Fantasma trasparente colpito da piccone livello 3 o da due boomerang**: non subisce danni → test in Task 4 (`invisible ghost cannot be hurt even with one-hit pickaxe`).
5. **Trappola che colpisce durante invulnerabilità o invincibilità**: nessun danno → test in Task 5 (`traps respect invuln and star`).

---

### Task 1: Tabella potenziamenti e salvataggio esteso

**Files:**
- Create: `src/game/upgrades.js`
- Modify: `src/core/save.js`, `src/config.js` (`GAME_VERSION = '0.10.0-beta'`)
- Test: `tests/upgrades.test.js`, `tests/save.test.js`

**Interfaces:**
- Produces: `UPGRADE_KEYS = ['pickaxe','star','boomerang']`; `UPGRADES[key] = [{cost, title, desc}×3]` (testi italiani del §5 dello spec); `nextCost(upgrades, key) -> number|null` (null = MAX); `buyUpgrade(save, key) -> {ok:boolean, reason?:'max'|'coins', cost?:number}` (scala `save.coins`, incrementa `save.upgrades[key]`); `upgradeEffects(upgrades) -> Fx` con `Fx = {oneHitStone:bool, reach:1|2, oneHitKill:bool, starTime:5|10|15, starBreaksBlocks:bool, boomerangRange:7|10.5, boomerangDouble:bool, boomerangReturn:1|1.6}`; `BASE_FX = upgradeEffects({pickaxe:0,star:0,boomerang:0})`.
- Produces (save): `loadSave()` restituisce anche `coins:number` (intero ≥ 0) e `upgrades:{pickaxe,star,boomerang}` (interi 0–3, clamp); `creditCoins(save, n)`.

- [ ] **Step 1:** Test upgrades: `costs match the spec` (array dei 9 prezzi); `buy in order`; `not enough coins` → `{ok:false, reason:'coins'}` e saldo invariato; `max level` → reason `'max'`; `buy twice only charges once per level` (2 acquisti con monete per 1 solo → 1 riuscito); `effects per level` (tutti i valori di `Fx` ai livelli 0–3 di ogni chiave).
- [ ] **Step 2:** Test save: `loads a 0.9 save` (`{unlocked:4,best:{},audio:true}` → coins 0, upgrades zero, unlocked 4); `clamps bad coins/upgrades` (coins −5 → 0, pickaxe 9 → 3, star 'x' → 0); round trip con coins e upgrades; `creditCoins` somma interi e ignora negativi.
- [ ] **Step 3:** `npm test` → FAIL. **Step 4:** Implementa. **Step 5:** `npm test` → PASS. **Step 6:** Commit `feat: upgrade table and save with coins`.

### Task 2: Effetti dei potenziamenti nella partita

**Files:**
- Modify: `src/game/session.js`, `src/game/player.js`, `src/game/boomerang.js`, `src/main.js` (solo il passaggio di `fx`)
- Test: `tests/upgrade-effects.test.js`

**Interfaces:**
- Consumes: `Fx`, `BASE_FX` (Task 1).
- Produces: `new Session(level, fx = BASE_FX)`, `session.fx`; `session.boomerangs: Boomerang[]` (sostituisce `session.boomerang`); `boomerangActive()` = `boomerangs.length > 0`; `new Boomerang(player, {range, returnMult, angleDeg})` con `angleDeg` 0 (dritto) o 25 (diagonale su); `player.attackBox(fx)`.
- Piccone: colonne colpite `fx.reach === 2 ? [fx1, fx1 + facing] : [fx1]`; danno per cella `fx.oneHitStone ? 99 : 1` solo su tile con hp 2; riquadro attacco largo `1.3 + (reach-1)`, centrato più avanti di `(reach-1)/2`.
- `damageEnemy(e, dir)`: con `fx.oneHitKill` il nemico muore (rispettando l'eccezione del fantasma trasparente, Task 4).
- Stella: `applyPickup('star')` usa `fx.starTime`; con `fx.starBreaksBlocks`, a ogni passo si rompono i blocchi rompibili nella colonna davanti (righe piedi e busto) e sopra la testa se `vy > 0`.

- [ ] **Step 1:** Test: `stone breaks in one hit with pickaxe 1`; `reach 2 breaks two columns`; `reach 2 hits enemy 1.9 blocks ahead`; `pickaxe 3 kills a 3-hp mummy in one hit`; `star lasts 10 s with star 1 and 15 s with star 2`; `star 3 breaks dirt wall on contact but not bedrock or platform`; `boomerang 1 travels ~10.5`; `boomerang 2 throws two, second rises`; `cannot throw again until both returned`; `boomerang 3 returns faster` (tempo di andata+ritorno minore rispetto a livello 0 con stessa gittata).
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implementa; aggiorna i test esistenti che usano `session.boomerang`. **Step 4:** `npm test` → PASS. **Step 5:** Commit `feat: upgrade effects in gameplay`.

### Task 3: Monete nei blocchi ed economia

**Files:**
- Create: `src/game/economy.js`
- Modify: `src/world/tiles.js` (`T.GOLD = 18`: solid, breakable, hp 2), `src/world/segments.js`, `src/world/generator.js`, `src/world/levels.js` (`coinRate`), `src/game/pickups.js`, `src/game/session.js`
- Test: `tests/economy.test.js`

**Interfaces:**
- Produces: `level.coinLoot: Map<"x,y", number>`; `coinsFromScore(score) = Math.floor(score / 200)`; `session.coins` (monete raccolte); `Pickup` di tipo `'coin'` con `value`, attratto dal giocatore entro 3,5 blocchi dopo 0,3 s, raccolto al contatto (evento `coin` con `value`); `bankAttempt(save, session) -> {fromBlocks, fromScore, total}` (somma a `save.coins`, imposta `session.banked = true`; seconda chiamata → tutti 0).
- Generatore: muri da scavare e piedistalli 1 moneta con prob. 1/6 (casse 1/3); 3 venature `GOLD` per livello (3–5 monete) incastonate nelle facce dei gradini o nei muri, mai sotto i piedi del percorso; RNG dedicato derivato dal seme (non altera il resto del livello).

- [ ] **Step 1:** Test: `every level hides 20-30 coins`; `coin loot only on breakable tiles`; `breaking a coin block spawns a coin that is collected`; `gold vein gives 3-5`; `coinsFromScore(399) === 1`; `bankAttempt credits blocks + score coins`; `bankAttempt is idempotent`; `lost attempt still banks`; validatore ancora ok su tutti i livelli.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implementa. **Step 4:** `npm test` → PASS. **Step 5:** Commit `feat: hidden coins and coin economy`.

### Task 4: Nuovi nemici e proiettili

**Files:**
- Modify: `src/game/enemies.js`, `src/game/session.js`, `src/game/player.js` (il colpo distrugge proiettili)
- Create: `src/game/projectiles.js`
- Test: `tests/enemies2.test.js`

**Interfaces:**
- Produces: `ENEMY_DEFS[type] = {w, h, hp(recipe) , speed(recipe), flying, phasing}` per `zombie, mummy, zombieElite, bat, scorpion, ghost, salamander, golem`; hp: bat 1, scorpion 2, ghost 2, salamander 2, golem 5, zombieElite `recipe.zombieHp + 1`; `enemy.visible` (fantasma); `enemy.canBeHit()` (false se fantasma trasparente o morto).
- Comportamenti (valori dello spec §6.4): bat oscilla (ampiezza 0,6, periodo 1,6 s) e picchia se il giocatore è sotto entro 4 blocchi orizzontali, poi risale; scorpione scatta ×3 per 0,45 s entro 3,5 dopo coda alzata 0,35 s; fantasma vola verso il giocatore a 1,2 b/s attraversando i blocchi, ciclo visibile 2,5 s / trasparente 1,5 s; salamandra a ×0,5 velocità, entro 8 blocchi sputa una palla ogni 2,2 s con preavviso 0,4 s (`state:'windup'`); golem ×0,55, carica come la mummia; élite ×1,15.
- Produces: `class Fireball {x,y,vx,vy,alive; update(dt, session)}` (gravità ×0,5, sparisce contro blocchi solidi); `class Dart {x,y,vx,alive}` (orizzontale, sparisce contro blocchi); `session.projectiles` con danno al contatto; il colpo di piccone e i boomerang distruggono i proiettili nel loro riquadro.
- Contatto con fantasma trasparente: nessun danno in nessuna direzione.

- [ ] **Step 1:** Test: `bat dives when player is below and climbs back`; `scorpion telegraphs then dashes`; `ghost passes through walls`; `ghost hurts only when visible`; `invisible ghost cannot be hurt even with one-hit pickaxe`; `salamander spits after windup and fireball hurts`; `swing destroys fireball`; `golem needs 5 hits`; `elite zombie has one more hp and is faster`; `flying enemies ignore gravity`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implementa. **Step 4:** `npm test` → PASS. **Step 5:** Commit `feat: new enemies and projectiles`.

### Task 5: Trappole mobili

**Files:**
- Create: `src/game/traps.js`
- Modify: `src/game/session.js`, `src/game/player.js` (il colpo rompe tronchi e massi in caduta)
- Test: `tests/traps.test.js`

**Interfaces:**
- Produces: `createTrap(def) -> Trap`, `def = {type, x, y, phase?, ...}` con `type ∈ rock | logs | guillotine | crusher | pendulum | darts | fire`; ogni `Trap` ha `update(dt, session)`, `hurtBoxes() -> AABB[]`, `warning:boolean`, `state:string`, `hittable() -> AABB[]` (solo rock in caduta e tronchi).
- Tempi (spec §6.5): rock: trigger se il giocatore è entro ±1,2 in x sotto l'ancora → `shake` 0,6 s → `fall` → frantuma a terra → riforma dopo 4 s. logs: spawner a +14 blocchi dal giocatore emette un tronco ogni 4 s mentre il giocatore è entro 20; tronco 0,8 alto, 4 b/s verso sinistra, cade nelle buche. guillotine: su 1,6 / cade 0,15 / giù 0,5 / risale 0,8, `warning` negli ultimi 0,3 s di "su". crusher: stesso ciclo ×1,3, largo 2. pendulum: angolo = 1,1·sin(2πt/2,6), raggio 3,5, riquadro 0,9 all'estremità. darts: ogni 2,5 s un `Dart` all'altezza dei piedi verso sinistra, `warning` 0,4 s prima. fire: spento 1,8 s → scintille 0,5 s (`warning`) → fiamma 1,2 s alta 2,5.
- Session: `session.traps` da `level.traps`; trappole aggiornate solo entro 22 blocchi dalla camera; contatto → `hurtPlayer(trap.x)`.

- [ ] **Step 1:** Test: per ogni tipo un test del ciclo (`rock shakes then falls and reforms`, `log rolls left and falls in pits`, `guillotine cycle timing`, `crusher cycle`, `pendulum sweeps through the path`, `darts fire at feet height`, `fire jet warns before burning`); `traps hurt the player`; `traps respect invuln and star`; `swing breaks a log and a falling rock`; `traps far from camera do not update`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implementa. **Step 4:** `npm test` → PASS. **Step 5:** Commit `feat: moving traps`.

### Task 6: Generatore e ricette con nuovi nemici e trappole

**Files:**
- Modify: `src/world/segments.js`, `src/world/generator.js`, `src/world/levels.js`, `src/world/validator.js` (le trappole non bloccano il percorso)
- Test: `tests/generator.test.js`, `tests/review-fixes.test.js` (nemici volanti esclusi da "solido sotto")

**Interfaces:**
- Produces: `level.traps: TrapDef[]`; nuovi segmenti `rockCeiling, logRun, guillotineGate, crusherGate, pendulumHall, dartWall, fireVents` (ognuno con ≥2 colonne piane prima e dopo; `rockCeiling/crusherGate/pendulumHall` solo al chiuso); nemici volanti piazzati a `groundY+3` (bat) o `groundY+2` (ghost).
- Ricette: `enemyMix` e `traps` per livello come nelle tabelle §6.4–6.5 dello spec (tipo presente solo nei livelli indicati).

- [ ] **Step 1:** Test: `enemy types appear only in their levels` (tabella spec); `trap types appear only in their levels`; `every listed type appears at least once in its levels`; `indoor-only traps only indoors`; `traps have clearance`; `all 10 levels validate`; `no ground enemy inside terrain`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implementa. **Step 4:** `npm test` → PASS (i test di bilanciamento possono fallire fino al Task 7). **Step 5:** Commit `feat: generator places new enemies and traps`.

### Task 7: Bot e bilanciamento

**Files:**
- Modify: `src/game/bot.js`, `src/world/levels.js` (lunghezze), `tests/balance.test.js`, `tools/balance-report.mjs`

**Interfaces:**
- Consumes: `session.traps` (stato e `warning`), `session.projectiles`, nuovi nemici.
- Bot: aspetta davanti a ghigliottina/pressa/fuoco finché non sono sicuri; salta tronchi e dardi; colpisce proiettili e nemici bassi; ignora fantasmi trasparenti.

- [ ] **Step 1:** Esegui `node tools/balance-report.mjs`; il report aggiunge colonne "monete nascoste" e "monete da punteggio".
- [ ] **Step 2:** Adegua bot e lunghezze finché `npm test` è verde con le fasce invariate (75–95 / 85–100 s, senza potenziamenti) e i danni medi dei livelli 8–10 superano quelli dei livelli 1–3.
- [ ] **Step 3:** Commit `feat: bot handles traps; rebalance levels`.

### Task 8: Grafica

**Files:**
- Modify: `src/render/textures.js` (`A.GOLD`), `src/render/models.js`, `src/render/scene.js`
- Create: `src/render/traps.js` (modelli e animazione delle trappole)

**Interfaces:**
- Produces: `makeBat()`, `makeScorpion()`, `makeGhost()`, `makeSalamander()`, `makeGolem()`, `makeZombie({elite:true})`, `makeCoin()`, `makeFireball()`, `makeDart()` con la stessa forma `{group, animate(entity, dt)}`; `TrapView` per ogni tipo (`createTrapView(trap) -> {group, update(trap, dt)}`); renderer gestisce `session.boomerangs`, `session.projectiles`, `session.traps`, pickup `coin`; eventi `coin`, `trapHit`, `rockShatter`.
- Fantasma semitrasparente (opacità 0,85 visibile / 0,18 trasparente).

- [ ] **Step 1:** Implementa. **Step 2:** `tests/e2e/render-check.mjs` sui livelli 2, 3, 5, 8, 9, 10 con `BOT=1 WAIT=8000`: nessun errore; ispeziona gli screenshot (mostri e trappole visibili e leggibili). **Step 3:** `tests/e2e/lifecycle.mjs` → OK (nessuna perdita di memoria GPU). **Step 4:** Commit `feat: visuals for new enemies, traps and coins`.

### Task 9: Audio

**Files:**
- Modify: `src/core/audio.js`, `src/main.js` (`SOUND_EVENTS`)

- [ ] **Step 1:** Aggiungi i suoni dello spec §6.7 (`coin, buy, bat, scorpionDash, ghost, fireball, golem, rockShake, rockShatter, log, blade, crusher, pendulum, dart, fire`) agli eventi emessi da sessione, nemici e trappole.
- [ ] **Step 2:** `tests/e2e/render-check.mjs` livelli 8 e 10 con bot: nessun errore. **Step 3:** Commit `feat: sounds for coins, enemies and traps`.

### Task 10: Negozio e interfaccia monete

**Files:**
- Modify: `index.html`, `css/style.css`, `src/ui/screens.js`, `src/ui/hud.js`, `src/main.js`
- Create: `src/ui/shop.js`, `tests/e2e/shop.mjs`

**Interfaces:**
- Consumes: `UPGRADES`, `nextCost`, `buyUpgrade`, `upgradeEffects`, `bankAttempt`, `saveProgress`.
- Produces: schermata `#screen-shop` (3 schede, indicatori livello, descrizione prossimo livello, prezzo, Compra → Conferma, "MAX", "Ti mancano N monete"); pulsante NEGOZIO e saldo nel titolo; HUD `#coins`; risultato con "Monete guadagnate: X (Y dai blocchi + Z dal punteggio)"; `startLevel` crea `Session(level, upgradeEffects(save.upgrades))`; `bankAttempt` chiamato in `finish()`, Ricomincia (pausa e risultato) e uscita verso Livelli/titolo.

- [ ] **Step 1:** Scrivi `tests/e2e/shop.mjs`: salvataggio con 260 monete → titolo mostra 260 → negozio → Compra Piccone (50) senza Conferma non scala → Conferma → 210, indicatore livello 1 → doppio tocco rapido su Conferma del livello 2 (200) → un solo acquisto, saldo 10 → Invincibilità 30 disattivata con "Ti mancano 20 monete" → partita con `session.fx.oneHitStone === true` → raccolta di una moneta → Ricomincia → saldo aumentato una sola volta; nessun errore in console.
- [ ] **Step 2:** Esegui → FAIL. **Step 3:** Implementa. **Step 4:** Esegui → OK; `tests/e2e/flow.mjs` → OK. **Step 5:** Commit `feat: shop screen and coin UI`.

### Task 11: Rilascio

**Files:**
- Modify: `sw.js` (`CACHE` e lista file), `README.md`, `tests/sw.test.js` (invariato, deve passare)

- [ ] **Step 1:** Aggiorna `CACHE` a `alex-the-miner-0.10.0-beta` e la lista dei file. README: negozio, monete, nuovi mostri e trappole, tabella livelli aggiornata.
- [ ] **Step 2:** Verifica finale: `npm test`; e2e `flow`, `offline`, `lifecycle`, `shop`; `render-check` con bot su tutti i 10 livelli senza errori; peso < 2 MB.
- [ ] **Step 3:** Commit `chore: release 0.10.0-beta`; push del branch di sviluppo; ripubblica la pagina con link per il telefono (stesso indirizzo).
