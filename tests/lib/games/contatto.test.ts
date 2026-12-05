import { describe, it, expect } from 'vitest';
import { setWord, toggle, isLetter } from '../../../src/lib/games/contatto';

describe('contatto', () => {
  it('setWord trims and uppercases', () => {
    const s = setWord("  all'improvviso ");
    expect(s.word).toBe("ALL'IMPROVVISO");
    expect(s.found.length).toBe(14);
  });

  it('empty word gives null', () => {
    expect(setWord('   ')).toEqual({ word: null, found: [] });
  });

  it('toggle ignores the apostrophe, flips letters', () => {
    const s = setWord("all'improvviso");
    expect(toggle(s, 3)).toEqual(s);
    const on = toggle(s, 0);
    expect(on.found[0]).toBe(true);
    expect(toggle(on, 0).found[0]).toBe(false);
  });

  it('accented letters are letters', () => {
    const s = setWord('perché');
    expect(isLetter('É')).toBe(true);
    expect(toggle(s, 5).found[5]).toBe(true);
  });

  it('space is not toggleable', () => {
    const s = setWord('il malessere');
    expect(toggle(s, 2)).toEqual(s);
  });

  it('normalizes decomposed input to NFC', () => {
    const s = setWord('perché');
    expect([...s.word!].length).toBe(6);
    expect(toggle(s, 5).found[5]).toBe(true);
  });
});
