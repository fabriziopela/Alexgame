// Negozio: tabella dei potenziamenti (prezzi ed effetti) e acquisti.
// Valori decisi dal committente; modificabili solo qui.

export const UPGRADE_KEYS = ['pickaxe', 'star', 'boomerang', 'income'];

export const UPGRADES = {
  pickaxe: [
    { cost: 50, title: 'Piccone affilato', desc: 'I blocchi di pietra si rompono con un solo colpo.' },
    { cost: 200, title: 'Piccone lungo', desc: 'Il colpo raggiunge 2 blocchi invece di 1.' },
    { cost: 500, title: 'Piccone leggendario', desc: 'Tutti i mostri vengono eliminati con un colpo.' },
  ],
  star: [
    { cost: 30, title: 'Invincibilità 10 s', desc: 'La durata passa da 5 a 10 secondi.' },
    { cost: 300, title: 'Invincibilità 15 s', desc: 'La durata passa da 10 a 15 secondi.' },
    { cost: 500, title: 'Invincibilità distruttrice', desc: 'Ogni blocco che ostacola Alex viene distrutto.' },
  ],
  boomerang: [
    { cost: 50, title: 'Lancio lungo', desc: 'La distanza di lancio aumenta del 50%.' },
    { cost: 200, title: 'Doppio piccone', desc: 'A ogni lancio partono due picconi.' },
    { cost: 300, title: 'Ritorno rapido', desc: 'Il piccone torna più velocemente.' },
  ],
  income: [10, 20, 35, 50, 75].map((pct, i) => ({
    cost: [40, 120, 300, 600, 1000][i],
    pct,
    title: `Guadagno +${pct}%`,
    desc: `+${pct}% di monete a ogni livello giocato.`,
  })),
};

/** Livello massimo di ogni potenziamento. */
export const MAX_LEVEL = Object.fromEntries(Object.entries(UPGRADES).map(([k, v]) => [k, v.length]));

/** Prezzo del prossimo livello, o null se al massimo. */
export function nextCost(upgrades, key) {
  const lvl = upgrades[key] || 0;
  return lvl >= UPGRADES[key].length ? null : UPGRADES[key][lvl].cost;
}

/** Compra il prossimo livello. Scala le monete solo se l'acquisto riesce. */
export function buyUpgrade(save, key) {
  const cost = nextCost(save.upgrades, key);
  if (cost === null) return { ok: false, reason: 'max' };
  if (save.coins < cost) return { ok: false, reason: 'coins', cost };
  save.coins -= cost;
  save.upgrades[key] = (save.upgrades[key] || 0) + 1;
  return { ok: true, cost };
}

/** Effetti in partita dei livelli acquistati. */
export function upgradeEffects(u) {
  const p = u.pickaxe || 0, s = u.star || 0, b = u.boomerang || 0, inc = u.income || 0;
  return {
    oneHitStone: p >= 1,
    reach: p >= 2 ? 2 : 1,
    oneHitKill: p >= 3,
    starTime: s >= 2 ? 15 : s >= 1 ? 10 : 5,
    starBreaksBlocks: s >= 3,
    boomerangRange: b >= 1 ? 10.5 : 7,
    boomerangDouble: b >= 2,
    boomerangReturn: b >= 3 ? 1.6 : 1,
    incomeBonus: inc > 0 ? UPGRADES.income[inc - 1].pct / 100 : 0,
  };
}

export const BASE_FX = Object.freeze(upgradeEffects({ pickaxe: 0, star: 0, boomerang: 0, income: 0 }));
