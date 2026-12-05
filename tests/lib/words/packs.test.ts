import { describe, it, expect } from 'vitest';
import { parsePackText, packToEntries } from '../../../src/lib/words/packs';

describe('parsePackText', () => {
  it('parses lines, bullets, forbidden words and dedupes', () => {
    expect(parsePackText('Ollie\r\n\n- Kickflip: tavola, girare, piede, salto\n2. ollie'))
      .toEqual([{ w: 'Ollie' }, { w: 'Kickflip', t: ['tavola', 'girare', 'piede', 'salto'] }]);
  });
  it('strips other list markers and empty forbidden words', () => {
    expect(parsePackText('* uno\n1) due: a, , b\n3. tre:  ,')).toEqual([
      { w: 'uno' }, { w: 'due', t: ['a', 'b'] }, { w: 'tre' },
    ]);
  });
  it('strips markdown emphasis, quotes, headings and marker-only lines', () => {
    expect(parsePackText('# Titolo\n-\n1. **Ollie**: *tavola*, salto\n- __Grind__: _asse_, \u201cferro\u201d\n* "Manual"\n**')).toEqual([
      { w: 'Ollie', t: ['tavola', 'salto'] },
      { w: 'Grind', t: ['asse', 'ferro'] },
      { w: 'Manual' },
    ]);
  });
  it('keeps a trailing apostrophe that is not a quote pair', () => {
    expect(parsePackText("po'")).toEqual([{ w: "po'" }]);
  });
});

describe('packToEntries', () => {
  it('maps to word entries', () => {
    const e = packToEntries({ id: 'p1', name: 'P', games: ['taboo', 'mimo'], entries: [{ w: 'x', t: ['a'] }] });
    expect(e).toEqual([{ w: 'x', t: ['a'], d: 2, custom: true, cat: 'p1', g: ['taboo', 'mimo'] }]);
  });
});
