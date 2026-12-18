import { describe, it, expect } from 'vitest';
import { generateGrid, isGoodGrid, LETTER_WEIGHTS } from '../../src/lib/paroliere';

const VOWELS = new Set(['A', 'E', 'I', 'O', 'U']);

function seq(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
}

describe('generateGrid', () => {
  it('returns 16 cells', () => {
    expect(generateGrid()).toHaveLength(16);
  });

  it('never uses J K W X Y, writes Q only as Qu, and is always a good grid', () => {
    for (let n = 0; n < 500; n++) {
      const g = generateGrid();
      for (const c of g) {
        expect(['J', 'K', 'W', 'X', 'Y']).not.toContain(c);
        if (c.startsWith('Q')) expect(c).toBe('Qu');
        else expect(c).toMatch(/^[A-Z]$/);
      }
      expect(isGoodGrid(g)).toBe(true);
    }
  });

  it('is deterministic for the same rng sequence', () => {
    expect(generateGrid(seq(42))).toEqual(generateGrid(seq(42)));
  });

  it('has no weight for the excluded letters', () => {
    for (const l of ['J', 'K', 'W', 'X', 'Y']) expect(LETTER_WEIGHTS[l]).toBeUndefined();
  });
});

describe('isGoodGrid', () => {
  it('rejects a grid of the same letter', () => {
    expect(isGoodGrid(Array(16).fill('A'))).toBe(false);
  });

  it('rejects a grid with only 4 vowels', () => {
    const g = ['A', 'E', 'I', 'O', 'B', 'C', 'D', 'F', 'G', 'L', 'M', 'N', 'P', 'R', 'S', 'T'];
    expect(g.filter((c) => VOWELS.has(c))).toHaveLength(4);
    expect(isGoodGrid(g)).toBe(false);
  });

  it('rejects a grid with 9 vowels', () => {
    const g = ['A', 'A', 'E', 'E', 'I', 'I', 'O', 'O', 'U', 'B', 'C', 'D', 'L', 'M', 'N', 'R'];
    expect(isGoodGrid(g)).toBe(false);
  });

  it('does not count Qu as a vowel', () => {
    const g = ['A', 'E', 'I', 'O', 'Qu', 'B', 'C', 'D', 'F', 'G', 'L', 'M', 'N', 'P', 'R', 'S'];
    expect(isGoodGrid(g)).toBe(false);
  });

  it('accepts a valid hand-written grid', () => {
    const g = ['A', 'E', 'I', 'O', 'U', 'A', 'R', 'T', 'S', 'N', 'L', 'C', 'Qu', 'M', 'P', 'E'];
    expect(isGoodGrid(g)).toBe(true);
  });
});
