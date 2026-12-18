import { describe, it, expect } from 'vitest';
import { validateDictionary } from '../../../src/lib/words/validate';
import { FILES, CATEGORIES, BASE_WORDS } from '../../../src/lib/words/dictionary';
import type { CategoryFile } from '../../../src/lib/types';

type Word = CategoryFile['words'][number];
const file = (id: string, words: Word[]): CategoryFile => ({ id, name: id, words });
const taboo = (w: string, t: string[], d: 1 | 2 | 3 = 1): Word => ({ w, d, g: ['taboo'], t });
/** Errori sulle singole voci (esclude le soglie di copertura). */
const entryErrors = (files: CategoryFile[]) =>
  validateDictionary(files).filter((e) => !e.startsWith('copertura'));

describe('validateDictionary', () => {
  it('accepts valid entries', () => {
    expect(
      entryErrors([
        file('cibo', [
          taboo('Pizza', ['forno', 'mozzarella', 'Napoli', 'pomodoro']),
          { w: 'il malessere', d: 2, g: ['intesa'] },
        ]),
      ]),
    ).toEqual([]);
  });

  it('flags duplicates across files by normalized key', () => {
    const errs = entryErrors([
      file('a', [{ w: 'Caffè', d: 1, g: ['mimo'] }]),
      file('b', [{ w: ' caffe ', d: 1, g: ['mimo'] }]),
    ]);
    expect(errs).toHaveLength(1);
    expect(errs[0]).toMatch(/b: " caffe ".*duplicat/);
  });

  it('flags isolated articles/prepositions and elided articles', () => {
    const errs = entryErrors([
      file('a', [
        { w: 'di', d: 1, g: ['mimo'] },
        { w: 'in su', d: 1, g: ['mimo'] },
        { w: "l'aura", d: 1, g: ['mimo'] },
      ]),
    ]);
    expect(errs).toHaveLength(3);
    expect(errs[0]).toMatch(/a: "di"/);
    expect(errs[1]).toMatch(/a: "in su"/);
    expect(errs[2]).toMatch(/a: "l'aura"/);
  });

  it('flags forbidden words containing or sharing a prefix with the word', () => {
    const errs = entryErrors([
      file('a', [
        taboo('Elicottero', ['elicotteri', 'volare', 'pale', 'pilota']),
        taboo('Gatto', ['gattone', 'miao', 'felino', 'baffi']),
        taboo('Pallacanestro', ['canestro', 'pallavolo', 'NBA', 'squadra']),
        taboo('Mare', ['onda', 'sabbia', 'spiaggia', 'sale']),
      ]),
    ]);
    expect(errs.some((e) => e.includes('"Elicottero"') && e.includes('elicotteri'))).toBe(true);
    expect(errs.some((e) => e.includes('"Gatto"') && e.includes('gattone'))).toBe(true);
    expect(errs.some((e) => e.includes('"Pallacanestro"') && e.includes('canestro'))).toBe(true);
    expect(errs.some((e) => e.includes('"Pallacanestro"') && e.includes('pallavolo'))).toBe(true);
    expect(errs.some((e) => e.includes('"Mare"'))).toBe(false);
  });

  it('compares forbidden words with each word of a multi-word entry', () => {
    const errs = entryErrors([
      file('a', [
        taboo('Gin tonic', ['tonica', 'cocktail', 'lime', 'ginepro']),
        taboo('Dita dei piedi', ['piede', 'alluce', 'mignolo', 'scarpe']),
        taboo('Ferro da stiro', ['stirare', 'vestiti', 'pieghe', 'vapore']),
        taboo('Torre di Pisa', ['pendente', 'storta', 'Toscana', 'inclinata']),
      ]),
    ]);
    expect(errs.some((e) => e.includes('"Gin tonic"') && e.includes('tonica'))).toBe(true);
    expect(errs.some((e) => e.includes('"Dita dei piedi"') && e.includes('piede'))).toBe(true);
    expect(errs.some((e) => e.includes('"Ferro da stiro"') && e.includes('stirare'))).toBe(true);
    expect(errs.some((e) => e.includes('"Torre di Pisa"'))).toBe(false);
  });

  it('flags forbidden words sharing a 4-letter stem with a word of the entry', () => {
    const errs = entryErrors([
      file('a', [
        taboo('Portiere', ['porta', 'parare', 'guanti', 'calcio']),
        taboo('Cubista', ['cubo', 'discoteca', 'ballare', 'palco']),
        taboo('Ombrellone', ['ombra', 'spiaggia', 'sole', 'sabbia']),
      ]),
    ]);
    expect(errs.some((e) => e.includes('"Portiere"') && e.includes('porta'))).toBe(true);
    expect(errs.some((e) => e.includes('"Cubista"') && e.includes('cubo'))).toBe(true);
    expect(errs.some((e) => e.includes('"Ombrellone"') && e.includes('ombra'))).toBe(true);
    expect(errs.filter((e) => /guanti|discoteca|spiaggia|sole/.test(e))).toEqual([]);
  });

  it('flags taboo entries without 4-5 forbidden words', () => {
    const errs = entryErrors([
      file('a', [
        taboo('Pizza', ['forno', 'mozzarella', 'Napoli']),
        { w: 'Pasta', d: 1, g: ['taboo'] },
      ]),
    ]);
    expect(errs).toHaveLength(2);
    expect(errs[0]).toMatch(/a: "Pizza".*4-5/);
    expect(errs[1]).toMatch(/a: "Pasta".*4-5/);
  });

  it('flags concetti with mimo or disegno', () => {
    const errs = entryErrors([
      file('concetti', [
        { w: 'Libertà', d: 2, g: ['mimo', 'intesa'] },
        { w: 'Amicizia', d: 2, g: ['intesa'] },
      ]),
    ]);
    expect(errs).toHaveLength(1);
    expect(errs[0]).toMatch(/concetti: "Libertà".*mimo/);
  });

  it('flags missing fields, bad difficulty and bad games', () => {
    const errs = entryErrors([
      file('a', [
        { w: '', d: 1, g: ['mimo'] },
        { w: 'Sedia', d: 4 as 1, g: ['mimo'] },
        { w: 'Tavolo', d: 1, g: [] },
        { w: 'Lampada', d: 1, g: ['poker' as 'mimo'] },
      ]),
    ]);
    expect(errs).toHaveLength(4);
  });

  it('reports coverage thresholds', () => {
    const errs = validateDictionary([file('a', [taboo('Pizza', ['forno', 'mozzarella', 'Napoli', 'pomodoro'])])]);
    expect(errs.some((e) => e.startsWith('copertura') && e.includes('mimo'))).toBe(true);
    expect(errs.some((e) => e.startsWith('copertura') && e.includes('taboo'))).toBe(true);
  });
});

describe('dictionary', () => {
  it('real dictionary files are valid', () => {
    expect(validateDictionary(FILES)).toEqual([]);
  });

  it('exposes categories and words with cat', () => {
    expect(CATEGORIES.length).toBe(FILES.length);
    expect(CATEGORIES[0]).toEqual({ id: 'animali', name: 'Animali' });
    expect(BASE_WORDS.length).toBe(FILES.reduce((n, f) => n + f.words.length, 0));
    expect(BASE_WORDS.every((w) => CATEGORIES.some((c) => c.id === w.cat))).toBe(true);
  });
});

describe('Telefono sulla fronte is gone', () => {
  it('no word is tagged fronte', () => {
    expect(BASE_WORDS.filter((e) => (e.g as string[]).includes('fronte'))).toEqual([]);
  });
});

describe('removing the fronte tag kept the forbidden words', () => {
  it('Bernoccolo still forbids "fronte" (the word, not the old game)', () => {
    expect(BASE_WORDS.find((e) => e.w === 'Bernoccolo')?.t).toContain('fronte');
  });
});
