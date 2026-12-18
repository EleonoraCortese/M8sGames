import { describe, it, expect, beforeEach } from 'vitest';
import { loadState } from '../../src/lib/store.svelte';
import { newSession } from '../../src/lib/games/session';

const put = (key: string, v: unknown) => localStorage.setItem('fg:v1:' + key, JSON.stringify(v));

const session = newSession({
  game: 'guess', modes: ['mimo'], participants: ['A', 'B'], seconds: 60, difficulties: [1], categories: ['x'],
  points: { correct: 1, pass: 0, taboo: 0 }, end: { type: 'score', value: 15 },
});

beforeEach(() => localStorage.clear());

describe('loadState shape guards', () => {
  it('keeps valid data', () => {
    put('session', session);
    put('packs', [{ id: 'p', name: 'P', games: ['mimo'], entries: [{ w: 'x' }] }]);
    put('history', { a: 1 });
    put('reported', ['a']);
    put('settings', { guess: session.settings });
    put('contatto', { word: 'CIAO', found: [false, true, false, false] });
    const s = loadState();
    expect(s.session).toEqual(session);
    expect(s.packs).toHaveLength(1);
    expect(s.history).toEqual({ a: 1 });
    expect(s.reported).toEqual(['a']);
    expect(s.lastSettings.guess).toEqual(session.settings);
    expect(s.contatto.word).toBe('CIAO');
  });

  it.each([
    ['missing phase', { ...session, phase: undefined }],
    ['scores not array', { ...session, scores: 3 }],
    ['settings missing', { ...session, settings: null }],
    ['participants not array', { ...session, settings: { ...session.settings, participants: 'A' } }],
    ['not an object', 'oops'],
    ['array', [1, 2]],
  ])('session: %s -> null', (_, v) => {
    put('session', v);
    expect(loadState().session).toBeNull();
  });

  it.each([
    ['object', { a: 1 }],
    ['bad entry', [{ id: 'p', name: 'P', games: ['mimo'] }]],
    ['null entry', [null]],
  ])('packs: %s -> []', (_, v) => {
    put('packs', v);
    expect(loadState().packs).toEqual([]);
  });

  it.each([[[1, 2]], ['x'], [null]])('history %j -> {}', (v) => {
    put('history', v);
    expect(loadState().history).toEqual({});
  });

  it.each([[{ a: 1 }], [[1, 'a']], ['a']])('reported %j -> []', (v) => {
    put('reported', v);
    expect(loadState().reported).toEqual([]);
  });

  it.each([[[1]], ['x'], [null]])('lastSettings %j -> {}', (v) => {
    put('settings', v);
    expect(loadState().lastSettings).toEqual({});
  });

  it.each([
    [{ word: 3, found: [] }],
    [{ word: 'AB', found: 'no' }],
    [{ word: 'AB', found: [1, 0] }],
    [null],
  ])('contatto %j -> default', (v) => {
    put('contatto', v);
    expect(loadState().contatto).toEqual({ word: null, found: [] });
  });
});

describe('paroliere settings', () => {
  it('keeps a valid duration', () => {
    put('paroliere', { seconds: 120 });
    expect(loadState().paroliere).toEqual({ seconds: 120 });
  });
  it.each([
    ['missing', undefined],
    ['out of range', { seconds: 90 }],
    ['not a number', { seconds: '120' }],
    ['not an object', 'oops'],
  ])('%s -> 3 minutes', (_, v) => {
    if (v !== undefined) put('paroliere', v);
    expect(loadState().paroliere).toEqual({ seconds: 180 });
  });
});
