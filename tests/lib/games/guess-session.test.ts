import { describe, it, expect } from 'vitest';
import {
  validateSetup, newSession, beginTurn, nextTurn, confirmSummary, endTurn, setMode, fixedMode,
  turnOutcomes, showsForbidden, type GameSettings,
} from '../../../src/lib/games/session';
import { GAMES } from '../../../src/lib/games/registry';
import type { WordEntry } from '../../../src/lib/types';

const w: WordEntry = { w: 'Gatto', d: 1, g: ['mimo', 'disegno', 'taboo'], t: ['a', 'b', 'c', 'd'], cat: 'x' };
const guess = (over: Partial<GameSettings> = {}): GameSettings => ({
  game: 'guess', modes: ['mimo', 'taboo'], participants: ['Blu', 'Rossi'], seconds: 60,
  difficulties: [1], categories: ['x'], points: GAMES.guess.points, end: { type: 'score', value: 15 }, ...over,
});

describe('Guess the Word session', () => {
  it('requires at least one mode', () => {
    expect(validateSetup(guess({ modes: [] }))).toBe('Scegli almeno una modalità');
    expect(validateSetup(guess({ modes: undefined }))).toBe('Scegli almeno una modalità');
    expect(validateSetup(guess())).toBeNull();
  });

  it('fixes the mode when only one is active', () => {
    expect(fixedMode(guess({ modes: ['taboo'] }))).toBe('taboo');
    expect(fixedMode(guess())).toBeNull();
    expect(newSession(guess({ modes: ['disegno'] })).mode).toBe('disegno');
    expect(newSession(guess()).mode).toBeNull();
  });

  it('sets the mode only in handoff, only once, only for an active mode', () => {
    const s = newSession(guess());
    expect(setMode(s, 'disegno')).toBe(s);
    const m = setMode(s, 'taboo');
    expect(m.mode).toBe('taboo');
    expect(setMode(m, 'mimo')).toBe(m);
    const turn = beginTurn(m, 0, w);
    expect(setMode({ ...turn, mode: null }, 'mimo').mode).toBeNull();
  });

  it('does not start a guess turn without a mode', () => {
    const s = newSession(guess());
    expect(beginTurn(s, 0, w)).toBe(s);
    expect(beginTurn(setMode(s, 'mimo'), 0, w).phase).toBe('turn');
  });

  it('asks for a new roll on the next turn, unless the mode is fixed', () => {
    const play = (st: GameSettings, m: 'mimo' | 'taboo') => {
      let s = newSession(st);
      if (s.mode === null) s = setMode(s, m);
      s = confirmSummary(endTurn(beginTurn(s, 0, w)));
      return nextTurn(s);
    };
    expect(play(guess(), 'mimo').mode).toBeNull();
    expect(play(guess({ modes: ['taboo'] }), 'taboo').mode).toBe('taboo');
  });

  it('takes buttons and forbidden words from the mode', () => {
    const s = newSession(guess());
    expect(turnOutcomes(setMode(s, 'taboo'))).toEqual(['pass', 'taboo', 'correct']);
    expect(showsForbidden(setMode(s, 'taboo'))).toBe(true);
    expect(turnOutcomes(setMode(s, 'mimo'))).toEqual(['pass', 'correct']);
    expect(showsForbidden(setMode(s, 'mimo'))).toBe(false);
  });

  it('keeps Intesa Vincente as before', () => {
    const s = newSession({ ...guess(), game: 'intesa', modes: undefined, points: GAMES.intesa.points, maxPasses: 3 });
    expect(s.mode).toBeNull();
    expect(beginTurn(s, 0, w).phase).toBe('turn');
    expect(turnOutcomes(s)).toEqual(GAMES.intesa.outcomes);
    expect(showsForbidden(s)).toBe(false);
  });
});
