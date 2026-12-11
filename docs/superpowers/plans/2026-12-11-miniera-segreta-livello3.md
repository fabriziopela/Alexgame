# Miniera sotterranea nel livello 3 — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fossa obbligata a metà del livello 3 che porta a una miniera con 10 ori casuali (3–5 monete) e risalita; tesoro disattivato dopo il primo completamento.

**Architecture:** Segmento `mineDescent` nel generatore (forzato a ~metà livello quando `recipe.mine` è vero) che produce `level.mine = {x0, x1, floor, top, shaftX, goldSpots}`; `placeMineTreasure(level, rng)` all'avvio della partita mette 10 `GOLD` con bottino; `save.treasures` ricorda i livelli completati con tesoro.

**Tech Stack:** come il progetto.

**Spec:** `docs/superpowers/specs/2026-12-11-miniera-segreta-livello3-design.md`

## Global Constraints

- Solo livello 3 (`recipe.mine = true`); miniera lunga 24–28 colonne, alta 5 (pavimento y=2, soffitto y=7).
- 10 ori, ciascuno 3–5 monete, posizioni casuali per partita, solo tra i `goldSpots` (soffitto raggiungibile con un salto o sporgenze alte 1).
- Nessun oro se `save.treasures` contiene 3; segno impostato solo vincendo il livello 3.
- Livello completabile (validatore); bot 75–95 s.
- Versione `0.12.0-beta`; `node tools/update-sw.mjs`.

## Review Focus

1. **Cadere nella fossa con l'ultimo cuore o durante l'invulnerabilità**: nessun danno, si atterra nella miniera → test Task 1 (`falling into the shaft costs no heart`).
2. **Ricomparsa dopo un danno dentro la miniera**: si ricompare nella miniera, non in superficie oltre la roccia → test Task 1 (`respawn inside the mine stays in the mine`).
3. **Oro piazzato su un punto che blocca la risalita o irraggiungibile** → test Task 2 (`gold never blocks the path and is reachable`).
4. **Salvataggi vecchi senza `treasures`** → test Task 2 (`old saves have no treasures`).
5. **Perdere il livello 3 dopo aver preso l'oro**: monete tenute, tesoro ancora presente al tentativo successivo → test Task 2 (`losing keeps the treasure available`).

---

### Task 1: Segmento miniera nel generatore

**Files:** Modify `src/world/segments.js`, `src/world/generator.js`, `src/world/levels.js`; Test `tests/mine.test.js`

**Interfaces:**
- Produces: `SEGMENTS.mineDescent(ctx)`; `level.mine = { x0, x1, floor: 2, top: 7, shaftX, goldSpots: [[x,y]...] }` (≥ 20 punti); `recipe.mine: true` sul livello 3; il generatore forza `mineDescent` quando `ctx.x >= length*0.45` (una volta).
- Struttura: superficie alzata a gradini (≤ 2) fino a y≥10 prima della fossa; fossa larga 2 fino al pavimento della miniera; sopra la miniera, roccia indistruttibile fino al soffitto del livello; 3–4 sporgenze di roccia alte 1 sul pavimento; uscita a gradini di 2 fino al terreno successivo; 2–3 pipistrelli dentro.

- [ ] **Step 1:** Test: `level 3 has a mine and others do not`; `mine is 24-28 wide and 5 high`; `surface beyond the shaft is closed`; `exit stairs rise at most 2 per step`; `2-3 bats inside the mine`; `level 3 still validates`; `falling into the shaft costs no heart` (Session: cammina a destra dalla superficie → cuori 3, y≈2 dentro la miniera); `respawn inside the mine stays in the mine`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implementa. **Step 4:** `npm test` → PASS (salvo bilanciamento, Task 3). **Step 5:** Commit `feat: underground mine segment in level 3`.

### Task 2: Tesoro casuale e salvataggio

**Files:** Create `src/world/treasure.js`; Modify `src/core/save.js`, `src/main.js`; Test `tests/mine.test.js`, `tests/save.test.js`

**Interfaces:**
- Produces: `placeMineTreasure(level, rng) -> [[x,y,coins]...]` (10 ori, imposta `T.GOLD` e `level.coinLoot`); `save.treasures: number[]`; `markTreasure(save, levelId)`; `main.startLevel` chiama `placeMineTreasure(level, createRng(Date.now()))` se `level.mine` e `!save.treasures.includes(id)`; `finish()` su vittoria con `level.mine` → `markTreasure`.

- [ ] **Step 1:** Test: `ten gold blocks worth 3-5`; `different seeds give different spots`; `gold never blocks the path and is reachable` (validatore ok dopo il piazzamento; ogni oro su soffitto y=7 o su una sporgenza); `old saves have no treasures`; `treasures round trip and clamp`; `losing keeps the treasure available` (logica pura: `shouldPlaceTreasure(save, level)` true finché non c'è vittoria).
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implementa. **Step 4:** `npm test` → PASS. **Step 5:** Commit `feat: random mine treasure that disappears after completion`.

### Task 3: Grafica, bilanciamento, rilascio

**Files:** Modify `src/render/scene.js` (lanterne nella miniera), `src/world/levels.js` (lunghezza L3), `README.md`, `src/config.js`

- [ ] **Step 1:** Lanterne ogni ~6 colonne sul soffitto della miniera; screenshot del livello 3 alla fossa e dentro la miniera (`tests/e2e/render-check.mjs` + posizionamento), nessun errore.
- [ ] **Step 2:** Ricalibra la lunghezza del livello 3 (bot 75–95 s); `npm test` verde.
- [ ] **Step 3:** `GAME_VERSION = '0.12.0-beta'`, `node tools/update-sw.mjs`, README (miniera nel livello 3); e2e `flow`, `shop`, `offline`, `lifecycle` → OK.
- [ ] **Step 4:** Commit `chore: release 0.12.0-beta`; push; ripubblica il link (stesso indirizzo).
