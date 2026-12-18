// Paroliere grid: 16 letters drawn by Italian letter frequency.

export const LETTER_WEIGHTS: Record<string, number> = {
  E: 11.8, A: 11.7, I: 11.3, O: 9.8, N: 6.9, L: 6.5, R: 6.4, T: 5.6, S: 5.0,
  C: 4.5, D: 3.7, P: 3.1, U: 3.0, M: 2.5, V: 2.1, G: 1.6, H: 1.5, F: 1.0,
  B: 0.9, Z: 0.5, Q: 0.5,
};

const VOWELS = new Set(['A', 'E', 'I', 'O', 'U']);
const ENTRIES = Object.entries(LETTER_WEIGHTS);
const TOTAL = ENTRIES.reduce((s, [, w]) => s + w, 0);

function drawLetter(rng: () => number): string {
  let r = rng() * TOTAL;
  for (const [letter, w] of ENTRIES) {
    r -= w;
    if (r < 0) return letter === 'Q' ? 'Qu' : letter;
  }
  return 'E';
}

/** 5-8 vowel cells (Qu is not a vowel) and no letter more than twice. */
export function isGoodGrid(cells: string[]): boolean {
  const vowels = cells.filter((c) => VOWELS.has(c)).length;
  if (vowels < 5 || vowels > 8) return false;
  const counts = new Map<string, number>();
  for (const c of cells) {
    const n = (counts.get(c) ?? 0) + 1;
    if (n > 2) return false;
    counts.set(c, n);
  }
  return true;
}

export function generateGrid(rng: () => number = Math.random): string[] {
  for (;;) {
    const cells = Array.from({ length: 16 }, () => drawLetter(rng));
    if (isGoodGrid(cells)) return cells;
  }
}
