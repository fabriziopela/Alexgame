// Economia: monete dal punteggio e accredito a fine tentativo.
import { creditCoins } from '../core/save.js';

export const POINTS_PER_COIN = 200;

export const coinsFromScore = (score) => Math.floor(Math.max(0, score) / POINTS_PER_COIN);

/**
 * Accredita le monete del tentativo (raccolte + da punteggio) una sola volta,
 * anche se il livello è perso o abbandonato.
 */
export function bankAttempt(save, session) {
  if (session.banked) return { fromBlocks: 0, fromScore: 0, total: 0 };
  session.banked = true;
  const fromBlocks = session.coins;
  const fromScore = coinsFromScore(session.score);
  const total = fromBlocks + fromScore;
  creditCoins(save, total);
  return { fromBlocks, fromScore, total };
}
