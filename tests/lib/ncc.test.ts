import { describe, it, expect } from 'vitest';
import { NCC_THEMES, NCC_CLASSICS } from '../../src/data/ncc';
import { NCC_LETTERS, NCC_DEFAULTS, asNcc, availablePhrases, drawCategories, drawLetter } from '../../src/lib/ncc';

const ids = NCC_THEMES.map((t) => t.id);

describe('Nomi Cose Città data', () => {
  it('has 10 themes with 100 unique phrases and unique ids', () => {
    expect(NCC_THEMES).toHaveLength(10);
    const all = NCC_THEMES.flatMap((t) => t.phrases);
    expect(all).toHaveLength(100);
    expect(new Set(all).size).toBe(100);
    expect(new Set(ids).size).toBe(10);
  });

  it('has the five classics', () => {
    expect(NCC_CLASSICS).toEqual(['Un nome', 'Una cosa', 'Una città', 'Un animale', 'Un cibo']);
  });
});

describe('drawLetter', () => {
  it('uses 19 letters, never H J K Q W X Y', () => {
    expect(NCC_LETTERS).toHaveLength(19);
    for (const l of 'HJKQWXY') expect(NCC_LETTERS).not.toContain(l);
  });

  it('does not repeat a letter until all have come out, then restarts without the last one', () => {
    let used: string[] = [];
    const seen: string[] = [];
    for (let i = 0; i < 19; i++) {
      const r = drawLetter(used);
      seen.push(r.letter);
      used = r.used;
    }
    expect(new Set(seen).size).toBe(19);
    for (let n = 0; n < 50; n++) {
      const r = drawLetter(used);
      expect(r.used).toEqual([r.letter]);
      expect(r.letter).not.toBe(seen[18]);
    }
  });
});

describe('drawCategories', () => {
  it('gives count distinct categories, a classic first', () => {
    for (let n = 0; n < 200; n++) {
      const c = drawCategories(6, []);
      expect(c).toHaveLength(6);
      expect(new Set(c).size).toBe(6);
      expect(NCC_CLASSICS).toContain(c[0]);
      for (const p of c.slice(1)) expect(NCC_CLASSICS).not.toContain(p);
    }
  });

  it('draws only from the themes that are on', () => {
    const off = ids.filter((i) => i !== 'skate');
    const skate = NCC_THEMES.find((t) => t.id === 'skate')!.phrases;
    for (let n = 0; n < 50; n++) for (const p of drawCategories(5, off).slice(1)) expect(skate).toContain(p);
  });

  it('availablePhrases skips the themes that are off', () => {
    const musica = NCC_THEMES.find((t) => t.id === 'musica')!.phrases;
    expect(availablePhrases(ids.filter((i) => i !== 'musica'))).toEqual(musica);
    expect(availablePhrases([])).toHaveLength(100);
  });
});

describe('asNcc', () => {
  it.each([null, 'x', { seconds: 90 }, { count: 11 }, { count: 2 }])('%o -> defaults', (v) => {
    expect(asNcc(v)).toEqual(NCC_DEFAULTS);
  });

  it('keeps valid data', () => {
    const v = { seconds: 180, count: 4, off: ['skate'], used: ['A'] };
    expect(asNcc(v)).toEqual(v);
  });

  it('drops unknown themes and letters', () => {
    expect(asNcc({ seconds: 60, count: 3, off: ['skate', 'boh', 3], used: ['A', 'H', 'a', 7] })).toEqual({
      seconds: 60, count: 3, off: ['skate'], used: ['A'],
    });
  });
});
