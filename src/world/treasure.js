// Tesoro della miniera sotterranea: 10 blocchi d'oro in posizioni casuali a ogni partita,
// finché il livello non viene completato la prima volta.
import { T } from './tiles.js';

export const TREASURE_COUNT = 10;

/** true se il livello ha una miniera e il suo tesoro non è ancora stato "chiuso". */
export function shouldPlaceTreasure(save, level) {
  return !!level.mine && !(save.treasures || []).includes(level.recipe.id);
}

/** Piazza gli ori sui punti candidati della miniera. Ritorna [[x, y, monete]...]. */
export function placeMineTreasure(level, rng, count = TREASURE_COUNT) {
  const spots = [...level.mine.goldSpots];
  for (let i = spots.length - 1; i > 0; i--) { const j = Math.floor(rng.next() * (i + 1)); [spots[i], spots[j]] = [spots[j], spots[i]]; }
  const placed = [];
  for (const [x, y] of spots.slice(0, count)) {
    const coins = rng.int(3, 5);
    level.grid.set(x, y, T.GOLD);
    level.coinLoot.set(`${x},${y}`, coins);
    placed.push([x, y, coins]);
  }
  return placed;
}

/** Suggerimento dell'introduzione per il livello. */
export function levelHint(recipe, save) {
  if (recipe.mine && (save.treasures || []).includes(recipe.id)) return recipe.hintNoTreasure || recipe.hint;
  return recipe.hint;
}
