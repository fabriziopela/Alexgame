# Potenziamento "Guadagno" — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Quarto potenziamento del negozio, "Guadagno", a 5 livelli, che aumenta le monete accreditate a fine tentativo.

**Architecture:** Nuova voce `income` nella tabella `UPGRADES` (`src/game/upgrades.js`); `bankAttempt` (`src/game/economy.js`) applica la percentuale; negozio e risultato mostrano livello e bonus.

**Tech Stack:** come il progetto (JS ES modules, `node:test`, Playwright).

**Spec:** `docs/superpowers/specs/2026-12-11-potenziamento-guadagno-design.md`

## Global Constraints

- Livelli e prezzi: +10% (40), +20% (120), +35% (300), +50% (600), +75% (1.000); acquisto in ordine.
- `totale = floor((blocchi + punteggio) × (1 + %/100))`, accreditato una sola volta per tentativo.
- Livello massimo: `income` 5, gli altri 3.
- Versione `0.11.0-beta` (`GAME_VERSION`, `CACHE` del service worker via `node tools/update-sw.mjs`).
- Testi UI in italiano.

## Review Focus

1. **Salvataggio con `income` fuori scala (es. 9) o assente**: clamp a 0–5, nessun crash → test in Task 1 (`clamps income to 0-5`).
2. **Arrotondamento con pochi coin (es. 1 moneta e +75%)**: mai monete negative né frazioni → test in Task 1 (`bonus rounds down`).
3. **Doppio accredito con il bonus**: la seconda `bankAttempt` restituisce 0 anche con `income` > 0 → test in Task 1 (`bankAttempt with bonus is idempotent`).
4. **Negozio su schermo stretto con 4 schede**: nessuna scheda tagliata, pulsanti toccabili → verifica screenshot in Task 2.
5. **Scheda Guadagno al livello 5**: mostra MAX e 5 indicatori pieni → test e2e in Task 2.

---

### Task 1: Logica del potenziamento e accredito

**Files:**
- Modify: `src/game/upgrades.js`, `src/game/economy.js`, `src/core/save.js`, `src/config.js`
- Test: `tests/upgrades.test.js`, `tests/economy.test.js`, `tests/save.test.js`

**Interfaces:**
- Produces: `UPGRADE_KEYS = ['pickaxe','star','boomerang','income']`; `UPGRADES.income = [{cost, title, desc, pct}×5]` con `pct` 10/20/35/50/75; `upgradeEffects(u).incomeBonus` (0, 0.10, 0.20, 0.35, 0.50, 0.75); `MAX_LEVEL = {pickaxe:3, star:3, boomerang:3, income:5}`; `bankAttempt(save, session, fx?) -> {fromBlocks, fromScore, bonus, total}` (fx da `upgradeEffects(save.upgrades)` se assente); salvataggio `upgrades.income` 0–5.

- [ ] **Step 1:** Test: `income costs and percentages` (`[40,120,300,600,1000]`, `[10,20,35,50,75]`); `income goes to level 5 then max`; `incomeBonus per level`; `clamps income to 0-5` (9 → 5, assente → 0); `bankAttempt applies income bonus` (blocchi 22 + punteggio 8, income 3 → `{fromBlocks:22, fromScore:8, bonus:10, total:40}`); `bonus rounds down` (1 moneta, income 5 → total 1, bonus 0); `bankAttempt with bonus is idempotent`. Aggiorna i test esistenti di `effects per level`, `costs match the spec`, `UPGRADE_KEYS` e del salvataggio ai nuovi campi.
- [ ] **Step 2:** `npm test` → FAIL. **Step 3:** Implementa; `GAME_VERSION = '0.11.0-beta'`; `node tools/update-sw.mjs`. **Step 4:** `npm test` → PASS. **Step 5:** Commit `feat: income upgrade and coin bonus`.

### Task 2: Negozio e risultato

**Files:**
- Modify: `src/ui/shop.js`, `src/ui/screens.js`, `src/main.js`, `css/style.css`, `tests/e2e/shop.mjs`

**Interfaces:**
- Consumes: `UPGRADES`, `MAX_LEVEL`, `nextCost`, `bankAttempt` (Task 1).
- Scheda `data-key="income"`, nome "Guadagno", icona "%", indicatori = `MAX_LEVEL[key]`, testo "Livello N di M"; descrizione livello: "+N% di monete a ogni livello giocato".
- Risultato: "T (B dai blocchi + P dal punteggio + X bonus guadagno)" — la parte "+ X bonus guadagno" solo se X > 0.
- Griglia: 4 colonne; sotto 700 px di larghezza 2×2.

- [ ] **Step 1:** Estendi `tests/e2e/shop.mjs`: la scheda `income` esiste con 5 indicatori e prezzo 40; con un salvataggio a `income: 5` mostra MAX e 5 indicatori pieni; con `income: 3` il risultato contiene "bonus guadagno".
- [ ] **Step 2:** Esegui → FAIL. **Step 3:** Implementa. **Step 4:** Esegui → OK; `tests/e2e/flow.mjs` → OK; screenshot del negozio a 844×390 e 667×375 senza schede tagliate. **Step 5:** Commit `feat: income card in shop and bonus in results`.

### Task 3: Rilascio

**Files:**
- Modify: `README.md`

- [ ] **Step 1:** README: riga "Guadagno" nella tabella del negozio (5 livelli) e stima aggiornata (~8–9 partite per tutto).
- [ ] **Step 2:** `npm test`; e2e `shop`, `flow`, `offline`, `lifecycle` → OK.
- [ ] **Step 3:** Commit `chore: release 0.11.0-beta`; push del branch di sviluppo; ripubblica la pagina con link (stesso indirizzo).
