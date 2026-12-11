// Salvataggi sul dispositivo. Ogni accesso è protetto: senza storage il gioco funziona.
export const SAVE_KEY = 'alex-the-miner/save/v1';
const LEVEL_COUNT = 10;
const defaults = () => ({ unlocked: 1, best: {}, audio: true, coins: 0, upgrades: { pickaxe: 0, star: 0, boomerang: 0, income: 0 }, treasures: [], bosses: [] });
const MAX_UPGRADE = { pickaxe: 3, star: 3, boomerang: 3, income: 5 };

function defaultStorage() {
  try { return globalThis.localStorage; } catch { return undefined; }
}

export function loadSave(storage = defaultStorage()) {
  try {
    if (!storage) return defaults();
    const raw = storage.getItem(SAVE_KEY);
    if (!raw) return defaults();
    const d = JSON.parse(raw);
    const out = defaults();
    if (Number.isInteger(d.unlocked)) out.unlocked = Math.max(1, Math.min(LEVEL_COUNT, d.unlocked));
    if (typeof d.audio === 'boolean') out.audio = d.audio;
    if (Number.isFinite(d.coins)) out.coins = Math.max(0, Math.floor(d.coins));
    if (Array.isArray(d.bosses)) {
      out.bosses = [...new Set(d.bosses.filter((v) => Number.isInteger(v) && v >= 1 && v <= LEVEL_COUNT))];
    }
    if (Array.isArray(d.treasures)) {
      out.treasures = [...new Set(d.treasures.filter((v) => Number.isInteger(v) && v >= 1 && v <= LEVEL_COUNT))];
    }
    if (d.upgrades && typeof d.upgrades === 'object') {
      for (const k of Object.keys(out.upgrades)) {
        const v = d.upgrades[k];
        if (Number.isFinite(v)) out.upgrades[k] = Math.max(0, Math.min(MAX_UPGRADE[k], Math.floor(v)));
      }
    }
    if (d.best && typeof d.best === 'object' && !Array.isArray(d.best)) {
      for (const [k, v] of Object.entries(d.best)) {
        if (v && Number.isFinite(v.time) && Number.isFinite(v.score)) out.best[k] = { time: v.time, score: v.score };
      }
    }
    return out;
  } catch {
    return defaults();
  }
}

export function saveProgress(save, storage = defaultStorage()) {
  try { if (storage) storage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* storage non disponibile */ }
}

/** Registra un livello completato. Ritorna { newRecord } (miglior tempo). */
export function recordResult(save, id, time, score) {
  const prev = save.best[id];
  const newRecord = !prev || time < prev.time;
  save.best[id] = {
    time: prev ? Math.min(prev.time, time) : time,
    score: prev ? Math.max(prev.score, score) : score,
  };
  save.unlocked = Math.min(LEVEL_COUNT, Math.max(save.unlocked, id + 1));
  return { newRecord };
}

/** Aggiunge monete intere al salvataggio (valori negativi ignorati). */
export function creditCoins(save, n) {
  const v = Math.floor(n);
  if (v > 0) save.coins += v;
}

/** Segna che il tesoro del livello è stato chiuso (prima vittoria). */
export function markTreasure(save, levelId) {
  if (!save.treasures) save.treasures = [];
  if (!save.treasures.includes(levelId)) save.treasures.push(levelId);
}

/** Segna che il boss del livello è stato sconfitto (premio già riscosso). */
export function markBoss(save, levelId) {
  if (!save.bosses) save.bosses = [];
  if (!save.bosses.includes(levelId)) save.bosses.push(levelId);
}
