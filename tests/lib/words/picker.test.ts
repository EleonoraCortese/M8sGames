import { describe, it, expect } from 'vitest';
import { buildPool, pickWord, type PoolFilter } from '../../../src/lib/words/picker';
import type { WordEntry } from '../../../src/lib/types';

const base: PoolFilter = {
  tag: 'mimo',
  difficulties: [1, 2],
  categories: ['a'],
  reported: new Set(),
};
const e = (w: string, o: Partial<WordEntry> = {}): WordEntry => ({
  w,
  d: 1,
  g: ['mimo'],
  cat: 'a',
  ...o,
});

describe('buildPool', () => {
  it('filters by game, category, difficulty', () => {
    const all = [
      e('uno'),
      e('duro', { d: 3 }),
      e('custom', { d: 3, custom: true }),
      e('altro', { cat: 'b' }),
      e('disegnoSolo', { g: ['disegno'] }),
    ];
    expect(buildPool(all, base).map((x) => x.w)).toEqual(['uno', 'custom']);
  });
  it('taboo requires forbidden words', () => {
    const all = [
      e('senza', { g: ['taboo'] }),
      e('vuota', { g: ['taboo'], t: [] }),
      e('con', { g: ['taboo'], t: ['a', 'b', 'c', 'd'] }),
    ];
    expect(buildPool(all, { ...base, tag: 'taboo' }).map((x) => x.w)).toEqual(['con']);
  });
  it('excludes reported words', () => {
    const pool = buildPool([e('Perché'), e('ciao')], { ...base, reported: new Set(['perche']) });
    expect(pool.map((x) => x.w)).toEqual(['ciao']);
  });
  it('dedupes by normalized key', () => {
    expect(buildPool([e('Perché'), e('perche')], base)).toHaveLength(1);
  });
});

describe('pickWord', () => {
  it('prefers never-seen words', () => {
    const pool = [e('a'), e('b'), e('c')];
    const history = { a: 5, b: 6 };
    for (let i = 0; i < 20; i++) {
      const r = (i + 0.5) / 20;
      expect(pickWord(pool, history, 100, () => r)?.w).toBe('c');
    }
  });
  it('recycles least recently used', () => {
    const pool = Array.from({ length: 10 }, (_, i) => e(`w${i + 1}`));
    const history: Record<string, number> = {};
    pool.forEach((p, i) => (history[p.w] = i + 1));
    for (let i = 0; i < 20; i++) {
      expect(pickWord(pool, history, 100, () => (i + 0.5) / 20)?.w).toBe('w1');
    }
  });
  it('returns null on empty pool', () => {
    expect(pickWord([], {}, 0)).toBeNull();
  });
  it('does not mutate history', () => {
    const h = {};
    pickWord([e('a')], h, 1);
    expect(h).toEqual({});
  });
});

describe('buildPool by mode', () => {
  it('returns only words tagged for the requested mode', () => {
    const all: WordEntry[] = [
      { w: 'Sole', d: 1, g: ['mimo', 'disegno'], cat: 'c' },
      { w: 'Idea', d: 1, g: ['taboo'], t: ['a'], cat: 'c' },
    ];
    const pool = buildPool(all, { tag: 'disegno', difficulties: [1], categories: ['c'], reported: new Set() });
    expect(pool.map((x) => x.w)).toEqual(['Sole']);
  });
});
