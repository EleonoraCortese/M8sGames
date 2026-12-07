/** Lancia `count` dadi a sei facce. `rng` restituisce un numero in [0, 1). */
export function rollDice(count: number, rng: () => number = Math.random): number[] {
  return Array.from({ length: count }, () => Math.min(6, Math.floor(rng() * 6) + 1));
}

/** Posizioni dei puntini (celle 0-8 di una griglia 3x3) per ogni faccia. */
export const PIPS: Record<number, number[]> = {
  1: [4],
  2: [2, 6],
  3: [2, 4, 6],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};
