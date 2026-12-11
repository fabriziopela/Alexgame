# La piramide e la Regina delle Sabbie — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Boss a tre fasi nella sala della piramide alla fine del livello 4, con regia di telecamera, mezzi cuori, timer fermo e frammento viola da 200 monete alla prima vittoria.

**Architecture:** Segmento `pyramidArena` nel generatore (`level.boss`), entità `SandQueen` in `src/game/boss.js`, nuovi pericoli (`Potion`, `PoisonCloud`, `SandFall`) in `projectiles.js`, stato dello scontro nella `Session` (`bossState`), grafica in `src/render/boss.js`, HUD con mezzi cuori e barra del boss.

**Tech Stack:** come il progetto.

**Spec:** `docs/superpowers/specs/2026-12-11-piramide-boss-design.md`

## Global Constraints

- 15 colpi, fasi ai colpi 5 e 10; colpibile solo a terra (5 s).
- Fase 1: 3 pozioni a 2 s; fase 2: 2 ondate di 3 mummie (1 colpo) a 3 s; fase 3: 3 cadute di sabbia a 2 s con preavviso 0,7 s.
- Ogni danno durante lo scontro: 0,5 cuori. Timer fermo dall'ingresso alla fine del fascio di luce.
- Regia: inquadratura frammento 1 s (comandi fermi), emersione 1,2 s, fascio di luce 2 s.
- Frammento 200 monete solo se `!save.bosses.includes(4)`; piccone livello 3 non uccide il boss in un colpo.
- Livello 4 completabile; bot vince lo scontro; bot 75–95 s di tempo di gioco (timer).
- Versione `0.13.0-beta`; `node tools/update-sw.mjs`.

## Review Focus

1. **Morire durante lo scontro**: il livello ricomincia, boss e cancello tornano allo stato iniziale → test Task 3 (`dying in the fight restarts cleanly`).
2. **Uscire indietro dalla sala durante lo scontro**: l'ingresso resta aperto ma il boss continua; il timer resta fermo → test Task 3 (`leaving the room keeps the fight going`).
3. **Colpi con boomerang o piccone livello 2 mentre vola**: nessun danno → test Task 3 (`flying queen cannot be hit`).
4. **Salvataggio vecchio senza `bosses`** → test Task 1 (`old saves have no bosses`).
5. **Mummie della fase 2 ancora vive alla sconfitta**: spariscono insieme al boss → test Task 3 (`defeat clears summoned mummies`).

---

### Task 1: Mezzi cuori e salvataggio `bosses`

**Files:** Modify `src/game/player.js`, `src/game/session.js`, `src/core/save.js`, `src/ui/hud.js`; Test `tests/boss.test.js`, `tests/save.test.js`

**Interfaces:** `player.hurt(session, fromX, knock, force, amount = 1)`; `session.damageScale` (1 normale, 0,5 nello scontro) usato da `hurtPlayer`; `save.bosses: number[]`, `markBoss(save, id)`; HUD: classi `.heart.half`.

- [ ] **Step 1:** Test: `half-heart damage` (scale 0,5 → 2,5 cuori), `six half hits lose the level`, `heart pickup still heals 1`, `old saves have no bosses`, `bosses round trip and clamp`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implementa. **Step 4:** `npm test` → PASS. **Step 5:** Commit `feat: half hearts and boss save flag`.

### Task 2: Sala della piramide

**Files:** Modify `src/world/tiles.js` (`T.GATE`, `T.PYRAMID` solidi e indistruttibili), `src/world/segments.js`, `src/world/generator.js`, `src/world/validator.js`, `src/world/levels.js`; Test `tests/boss.test.js`

**Interfaces:** `recipe.boss = 'sandQueen'` (livello 4); `level.boss = { type, x0, x1, floor, ceil, entryX, spawnX, pedestalX, gateX }`; sala larga 24, soffitto a `floor+8`, porta d'ingresso alta 3, cancello alto 3 a `gateX`; validatore: `GATE` attraversabile; nessun nemico, trappola, bonus o cassa del tesoro nella sala.

- [ ] **Step 1:** Test: `level 4 has the pyramid and others do not`, `room is 24 wide with a ceiling 8 high`, `entry open and gate closed`, `arena is the last stretch before the exit`, `nothing spawns inside the arena`, `level 4 validates`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implementa. **Step 4:** PASS. **Step 5:** Commit `feat: pyramid arena in level 4`.

### Task 3: Boss e scontro

**Files:** Create `src/game/boss.js`; Modify `src/game/projectiles.js`, `src/game/session.js`, `src/game/bot.js`; Test `tests/boss.test.js`

**Interfaces:** `new SandQueen(levelBoss, recipe)` con `hits`, `phase` (1–3), `state` (`emerge|rise|attack|land|ground|defeated`), `isBoss = true`, `canBeHit()`, `harmful()`, `damage(session, dir)`, `update(dt, session)`; `Potion`, `PoisonCloud`, `SandFall` in `projectiles.js` (con `box` o `null` se non attivo); `new Session(level, fx, { bossLooted })`; `session.bossState`: `idle → intro → waiting → emerge → fight → beam → done`; eventi `cameraFocus {x,y,duration}`, `bossEmerge`, `bossPhase`, `potion`, `summon`, `sandWarn`, `sand`, `bossHit`, `bossDefeated`, `beam`, `gateOpen`, `fragment`; `Pickup('fragment', x, y, 200)`.

- [ ] **Step 1:** Test: `entering shows the fragment for 1 s with input locked`, `looted save skips the fragment shot`, `queen emerges after one step forward`, `timer is frozen during the fight`, `phase 1 throws 3 potions 2 s apart then lands for 5 s`, `phase 2 sends 2 waves of 3 one-hit mummies 3 s apart`, `phase 3 drops sand 3 times after a 0.7 s warning`, `phases change at 5 and 10 hits`, `flying queen cannot be hit`, `one-hit pickaxe removes only one hit`, `defeat clears summoned mummies`, `beam then gate opens and fragment gives 200 coins`, `no fragment when looted`, `leaving the room keeps the fight going`, `dying in the fight restarts cleanly`, `bot defeats the queen`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implementa (bot: si avvicina e colpisce quando è a terra, si sposta dalla sabbia annunciata, colpisce pozioni e mummie). **Step 4:** `npm test` → PASS, bilanciamento compreso. **Step 5:** Commit `feat: sand queen boss fight`.

### Task 4: Grafica, audio, HUD, collegamenti

**Files:** Create `src/render/boss.js`; Modify `src/render/scene.js`, `src/render/textures.js`, `src/core/audio.js`, `src/ui/hud.js`, `index.html`, `css/style.css`, `src/main.js`; Create `tests/e2e/boss.mjs`

**Interfaces:** `makeSandQueen() -> {group, animate(boss, dt)}`; viste per pozione, nube, sabbia, fascio di luce, frammento, facciata e interni della piramide, cancello; telecamera: `cameraFocus` sposta l'inquadratura per la durata indicata; HUD `#boss-bar` con 15 tacche e nome; `main`: `bossLooted` da `save.bosses`, `markBoss` alla raccolta del frammento.

- [ ] **Step 1:** Scrivi `tests/e2e/boss.mjs` (livello 4 con `?level=4&autostart=1`, giocatore portato all'ingresso: inquadratura, emersione, barra del boss visibile, 15 colpi simulati con `damageEnemy` nelle finestre a terra, fascio di luce, cancello aperto, frammento raccolto → monete +200 nel salvataggio a fine livello; nessun errore; screenshot di ogni momento).
- [ ] **Step 2:** Esegui → FAIL. **Step 3:** Implementa. **Step 4:** Esegui → OK; `flow`, `lifecycle` → OK; controlla gli screenshot. **Step 5:** Commit `feat: pyramid and sand queen visuals, sounds and HUD`.

### Task 5: Rilascio

- [ ] **Step 1:** `GAME_VERSION = '0.13.0-beta'`, `node tools/update-sw.mjs`, README (piramide e boss, mezzi cuori).
- [ ] **Step 2:** `npm test`; e2e `boss`, `flow`, `shop`, `offline`, `lifecycle` → OK.
- [ ] **Step 3:** Commit `chore: release 0.13.0-beta`; push; revisione indipendente; ripubblica il link.
