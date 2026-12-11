// Ricette dei 10 livelli. Il bilanciamento si regola modificando questi numeri.
// weights: frequenza relativa dei segmenti (vedi segments.js).

const base = {
  time: 120,
  zombieHp: 1,
  mummyHp: 2,
  powerTable: { heart: 3, boomerang: 2, star: 1 },
};

export const LEVELS = [
  {
    ...base, id: 1, hint: 'Usa ◀ ▶ per camminare, SALTA e COLPISCI. Rompi i blocchi con la gemma per trovare i bonus!', name: 'La Foresta', theme: 'forest', indoor: false, seed: 1101,
    length: 503, maxGap: 2, enemyRate: 0.22, enemyMix: { zombie: 1, mummy: 0 }, enemySpeed: 1.6,
    bonusRate: 0.32,
    weights: { flat: 4, stepUp: 2, stepDown: 2, gap: 2, digWall: 1, enemyGroup: 1, bonusNiche: 2 },
  },
  {
    ...base, id: 2, hint: 'Piattaforme sospese sul vuoto: prendi la rincorsa prima di saltare.', name: 'Tramonto nel Bosco', theme: 'sunset', indoor: false, seed: 2202,
    length: 510, maxGap: 3, enemyRate: 0.28, enemyMix: { zombie: 1, mummy: 0 }, enemySpeed: 1.75,
    bonusRate: 0.3,
    traps: { logs: 1 },
    weights: { flat: 3, stepUp: 2, stepDown: 2, gap: 3, floating: 2, digWall: 1, enemyGroup: 2, bonusNiche: 2 },
  },
  {
    ...base, id: 3, mine: true, hintNoTreasure: 'Bentornato in miniera: evita la lava e scava i muri. La miniera sotterranea è ormai vuota.', hint: 'Benvenuto in miniera: evita la lava, scava i muri e cerca l\'oro nella miniera sotterranea a metà livello!', name: 'Ingresso della Miniera', theme: 'mine', indoor: true, seed: 3303,
    length: 420, maxGap: 3, enemyRate: 0.32, enemyMix: { zombie: 0.75, mummy: 0, bat: 0.25 }, enemySpeed: 1.85,
    bonusRate: 0.3,
    traps: { rock: 1 },
    weights: { flat: 3, stepUp: 2, stepDown: 2, gap: 2, lavaGap: 1, digWall: 3, lowTunnel: 2, enemyGroup: 2, bonusNiche: 2 },
  },
  {
    ...base, id: 4, boss: 'sandQueen', hint: 'Arrivano le mummie! Quando gli occhi si illuminano stanno per caricare.', name: 'Il Deserto', theme: 'desert', indoor: false, seed: 4404,
    length: 463, maxGap: 3, enemyRate: 0.36, enemyMix: { zombie: 0.25, mummy: 0.55, scorpion: 0.2 }, enemySpeed: 1.95,
    bonusRate: 0.3,
    weights: { flat: 3, stepUp: 2, stepDown: 2, gap: 3, floating: 1, digWall: 2, enemyGroup: 2, bonusNiche: 2 },
  },
  {
    ...base, id: 5, hint: 'Spuntoni tra le dune: saltali senza toccarli.', name: 'Le Dune', theme: 'dunes', indoor: false, seed: 5505,
    length: 425, maxGap: 3, enemyRate: 0.4, enemyMix: { zombie: 0.35, mummy: 0.4, scorpion: 0.25 }, enemySpeed: 2.05,
    bonusRate: 0.3,
    traps: { guillotine: 1 },
    weights: { flat: 2, stepUp: 3, stepDown: 3, gap: 3, floating: 2, spikeRow: 3, digWall: 2, enemyGroup: 2, bonusNiche: 2 },
  },
  {
    ...base, id: 6, hint: 'Gli zombie della miniera profonda resistono a due colpi.', name: 'Miniera Profonda', theme: 'deepmine', indoor: true, seed: 6606,
    length: 441, maxGap: 3, enemyRate: 0.5, enemyMix: { zombie: 0.55, mummy: 0.2, bat: 0.25 }, enemySpeed: 2.15,
    zombieHp: 2, bonusRate: 0.3, powerTable: { heart: 4, boomerang: 2, star: 1 },
    traps: { rock: 1, crusher: 1 },
    weights: { flat: 2, stepUp: 2, stepDown: 2, gap: 2, lavaGap: 3, spikeRow: 2, digWall: 3, lowTunnel: 2, enemyGroup: 4, bonusNiche: 2 },
  },
  {
    ...base, id: 7, hint: 'Spuntoni a scomparsa: aspetta che rientrino e passa al momento giusto.', name: 'La Foresta di Notte', theme: 'night', indoor: false, seed: 7707,
    length: 401, maxGap: 4, enemyRate: 0.53, enemyMix: { zombie: 0.4, zombieElite: 0.2, mummy: 0.2, ghost: 0.2 }, enemySpeed: 2.25,
    zombieHp: 2, bonusRate: 0.3, powerTable: { heart: 4, boomerang: 2, star: 2 },
    traps: { logs: 1, guillotine: 1 },
    weights: { flat: 2, stepUp: 2, stepDown: 2, gap: 3, floating: 2, spikeRow: 2, retractSpikes: 3, digWall: 2, enemyGroup: 3, bonusNiche: 2 },
  },
  {
    ...base, id: 8, hint: 'Le mummie della tomba resistono a tre colpi. Usa il piccone-boomerang!', name: 'La Tomba Perduta', theme: 'tomb', indoor: true, seed: 8808,
    length: 378, maxGap: 4, enemyRate: 0.56, enemyMix: { zombie: 0.1, mummy: 0.5, scorpion: 0.2, ghost: 0.12, golem: 0.08 }, enemySpeed: 2.35,
    zombieHp: 2, mummyHp: 3, bonusRate: 0.32, powerTable: { heart: 4, boomerang: 3, star: 2 },
    traps: { guillotine: 1, pendulum: 1, darts: 1 },
    weights: { flat: 2, stepUp: 2, stepDown: 2, gap: 2, lavaGap: 1, spikeRow: 3, retractSpikes: 3, digWall: 3, lowTunnel: 3, enemyGroup: 3, bonusNiche: 2 },
  },
  {
    ...base, id: 9, hint: 'La miniera è piena di lava: ogni salto conta.', name: 'Miniera di Lava', theme: 'lavamine', indoor: true, seed: 9909,
    length: 372, maxGap: 4, enemyRate: 0.6, enemyMix: { zombie: 0.25, zombieElite: 0.15, mummy: 0.2, bat: 0.2, salamander: 0.2 }, enemySpeed: 2.45,
    zombieHp: 2, mummyHp: 3, bonusRate: 0.32, powerTable: { heart: 5, boomerang: 3, star: 2 },
    traps: { fire: 2, crusher: 1, rock: 1 },
    weights: { flat: 2, stepUp: 2, stepDown: 2, gap: 1, lavaGap: 5, floating: 3, spikeRow: 2, retractSpikes: 2, digWall: 2, lowTunnel: 2, enemyGroup: 5, bonusNiche: 2 },
  },
  {
    ...base, id: 10, hint: "L'ultima sfida. Buona fortuna, Alex!", name: "L'Abisso", theme: 'abyss', indoor: true, seed: 10010,
    length: 399, maxGap: 4, enemyRate: 0.66, enemyMix: { zombie: 0.1, zombieElite: 0.15, mummy: 0.2, bat: 0.15, scorpion: 0.1, ghost: 0.1, salamander: 0.12, golem: 0.08 }, enemySpeed: 2.55,
    zombieHp: 2, mummyHp: 3, bonusRate: 0.32, powerTable: { heart: 5, boomerang: 3, star: 2 },
    traps: { rock: 1, crusher: 1, pendulum: 1, darts: 1, fire: 1 },
    weights: { flat: 1, stepUp: 2, stepDown: 2, gap: 2, lavaGap: 4, floating: 3, spikeRow: 3, retractSpikes: 3, digWall: 3, lowTunnel: 2, enemyGroup: 6, bonusNiche: 2 },
  },
];
