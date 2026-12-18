import { describe, it, expect } from 'vitest';
import {
  validateSetup, newSession, beginTurn, recordOutcome, endTurn, editOutcome,
  confirmSummary, nextTurn, resumeAfterReload, turnPoints, passesLeft, skipCurrent, timeUp,
  type GameSettings, type TurnEntry, type Session,
} from '../../../src/lib/games/session';
import { GAMES } from '../../../src/lib/games/registry';
import type { WordEntry } from '../../../src/lib/types';

const w = (s: string): WordEntry => ({ w: s, d: 1, g: ['mimo'], cat: 'x' });
const settings = (over: Partial<GameSettings> = {}): GameSettings => ({
  game: 'guess', modes: ['mimo'], participants: ['Blu', 'Rossi'], seconds: 60, difficulties: [1],
  categories: ['x'], points: { correct: 1, pass: 0, taboo: 0 }, end: { type: 'score', value: 15 }, ...over,
});
const e = (word: string, outcome: TurnEntry['outcome']): TurnEntry => ({ word: w(word), outcome });

describe('validateSetup', () => {
  it('rejects bad input', () => {
    expect(validateSetup(settings({ participants: ['Blu'] }))).toBeTruthy();
    expect(validateSetup(settings({ participants: ['Blu', 'blu'] }))).toBeTruthy();
    expect(validateSetup(settings({ participants: ['Blu', ' '] }))).toBeTruthy();
    expect(validateSetup(settings({ seconds: 5 }))).toBeTruthy();
    expect(validateSetup(settings({ seconds: 301 }))).toBeTruthy();
    expect(validateSetup(settings({ categories: [] }))).toBeTruthy();
    expect(validateSetup(settings({ difficulties: [] }))).toBeTruthy();
  });
  it('rejects invalid numeric fields', () => {
    const bad = (v: unknown) => v as number;
    expect(validateSetup(settings({ end: { type: 'score', value: bad(null) } }))).toBe('Il traguardo deve essere almeno 1');
    expect(validateSetup(settings({ end: { type: 'rounds', value: 0 } }))).toBe('Il traguardo deve essere almeno 1');
    expect(validateSetup(settings({ end: { type: 'score', value: 2.5 } }))).toBe('Il traguardo deve essere almeno 1');
    expect(validateSetup(settings({ points: { correct: bad(null), pass: 0, taboo: 0 } }))).toBe('I punti devono essere numeri interi');
    expect(validateSetup(settings({ points: { correct: 1, pass: 0.5, taboo: 0 } }))).toBe('I punti devono essere numeri interi');
    expect(validateSetup(settings({ maxPasses: bad(null) }))).toBe('I passi devono essere 0 o più');
    expect(validateSetup(settings({ maxPasses: -1 }))).toBe('I passi devono essere 0 o più');
    expect(validateSetup(settings({ maxPasses: 0, points: { correct: 1, pass: 0, taboo: -1 } }))).toBeNull();
  });
  it('accepts valid input', () => {
    expect(validateSetup(settings())).toBeNull();
  });
});

describe('scoring', () => {
  it('taboo scoring', () => {
    const pts = GAMES.guess.points;
    expect(turnPoints([e('a', 'correct'), e('b', 'taboo'), e('c', 'correct'), e('d', 'pass')], pts)).toBe(1);
  });
  it('editOutcome changes points', () => {
    let s = beginTurn(newSession(settings()), 0, w('a'));
    s = recordOutcome(s, 'pass', w('b'));
    s = recordOutcome(s, 'correct', null);
    expect(s.phase).toBe('summary');
    const before = turnPoints(s.turn, s.settings.points);
    const s2 = editOutcome(s, 0, 'correct');
    expect(turnPoints(s2.turn, s2.settings.points)).toBe(before + 1);
    expect(turnPoints(s.turn, s.settings.points)).toBe(before);
  });
});

describe('turn flow', () => {
  it('intesa limits passes', () => {
    const st = settings({ game: 'intesa', modes: undefined, maxPasses: 3 });
    let s = beginTurn(newSession(st), 0, w('a'));
    expect(passesLeft(s)).toBe(3);
    for (const n of ['b', 'c', 'd']) s = recordOutcome(s, 'pass', w(n));
    expect(passesLeft(s)).toBe(0);
    const s2 = recordOutcome(s, 'pass', w('e'));
    expect(s2).toBe(s);
    expect(s2.turn).toHaveLength(3);
  });
  it('passesLeft is null without limit', () => {
    expect(passesLeft(newSession(settings()))).toBeNull();
  });
  it('rotates participants', () => {
    let s: Session = { ...newSession(settings()), phase: 'standings' };
    expect(s.turnIndex % 2).toBe(0);
    s = nextTurn(s);
    expect(s.phase).toBe('handoff');
    expect(s.turnIndex % 2).toBe(1);
    s = nextTurn({ ...s, phase: 'standings' });
    expect(s.turnIndex % 2).toBe(0);
  });
  it('finishes on score', () => {
    let s = newSession(settings());
    s = { ...s, scores: [14, 0] };
    s = beginTurn(s, 0, w('a'));
    s = recordOutcome(s, 'correct', w('b'));
    s = endTurn(s);
    s = confirmSummary(s);
    expect(s.scores[0]).toBe(15);
    expect(s.phase).toBe('finished');
  });
  it('goes to standings otherwise', () => {
    let s = beginTurn(newSession(settings()), 0, w('a'));
    s = confirmSummary(endTurn(recordOutcome(s, 'correct', w('b'))));
    expect(s.phase).toBe('standings');
    expect(s.scores).toEqual([1, 0]);
  });
  it('finishes on rounds', () => {
    const st = settings({ end: { type: 'rounds', value: 1 } });
    let s = newSession(st);
    s = confirmSummary(endTurn(beginTurn(s, 0, w('a'))));
    expect(s.phase).toBe('standings');
    s = nextTurn(s);
    s = confirmSummary(endTurn(beginTurn(s, 0, w('a'))));
    expect(s.phase).toBe('finished');
  });
  it('resumeAfterReload', () => {
    let s = beginTurn(newSession(settings()), 0, w('a'));
    s = recordOutcome(s, 'correct', w('b'));
    s = recordOutcome(s, 'pass', w('c'));
    const r = resumeAfterReload(s);
    expect(r.phase).toBe('summary');
    expect(r.turn).toHaveLength(3);
    expect(r.turn[2]).toEqual({ word: w('c'), outcome: 'pass', late: true });
    expect(resumeAfterReload(r)).toBe(r);
  });
  it('empty pool ends turn', () => {
    let s = beginTurn(newSession(settings()), 0, w('a'));
    s = recordOutcome(s, 'correct', null);
    expect(s.phase).toBe('summary');
    expect(s.current).toBeNull();
    expect(s.timer).toBeNull();
  });
  it('beginTurn with no word goes to summary', () => {
    const s = beginTurn(newSession(settings()), 0, null);
    expect(s.phase).toBe('summary');
    expect(s.turn).toEqual([]);
  });
  it('skipCurrent replaces word without outcome', () => {
    let s = beginTurn(newSession(settings()), 0, w('a'));
    s = skipCurrent(s, w('b'));
    expect(s.current?.w).toBe('b');
    expect(s.turn).toHaveLength(0);
    expect(skipCurrent(s, null).phase).toBe('summary');
  });
  it('confirmSummary is ignored outside summary', () => {
    let s = beginTurn(newSession(settings()), 0, w('a'));
    s = confirmSummary(endTurn(recordOutcome(s, 'correct', w('b'))));
    expect(s.scores).toEqual([1, 0]);
    expect(confirmSummary(s)).toBe(s);
  });
  it('nextTurn only acts from standings', () => {
    const s = newSession(settings());
    expect(nextTurn(s)).toBe(s);
    const f: Session = { ...s, phase: 'finished' };
    expect(nextTurn(f)).toBe(f);
  });
  it('skipCurrent ignored outside turn', () => {
    const s = newSession(settings());
    expect(skipCurrent(s, w('b'))).toBe(s);
    const sum = endTurn(beginTurn(s, 0, w('a')));
    expect(skipCurrent(sum, w('b'))).toBe(sum);
  });
});

describe('timeUp (late word)', () => {
  it('records the word on screen as a late pass', () => {
    let s = beginTurn(newSession(settings()), 0, w('a'));
    s = recordOutcome(s, 'correct', w('b'));
    const t = timeUp(s);
    expect(t.phase).toBe('summary');
    expect(t.current).toBeNull();
    expect(t.timer).toBeNull();
    expect(t.turn).toEqual([e('a', 'correct'), { word: w('b'), outcome: 'pass', late: true }]);
  });
  it('is ignored outside turn', () => {
    const s = newSession(settings());
    expect(timeUp(s)).toBe(s);
  });
  it('late pass scores 0 even with a pass penalty, normal when toggled', () => {
    const pts = { correct: 1, pass: -1, taboo: -1 };
    let s = beginTurn(newSession(settings({ points: pts })), 0, w('a'));
    s = timeUp(s);
    expect(turnPoints(s.turn, pts)).toBe(0);
    expect(turnPoints(editOutcome(s, 0, 'correct').turn, pts)).toBe(1);
    expect(turnPoints(editOutcome(s, 0, 'taboo').turn, pts)).toBe(-1);
    expect(turnPoints([e('x', 'pass')], pts)).toBe(-1);
  });
  it('late entries do not count toward passesLeft', () => {
    const late: TurnEntry = { word: w('z'), outcome: 'pass', late: true };
    const s: Session = { ...newSession(settings({ maxPasses: 1 })), turn: [late] };
    expect(passesLeft(s)).toBe(1);
  });
  it('other endTurn paths do not add a late word', () => {
    const s = beginTurn(newSession(settings()), 0, w('a'));
    expect(skipCurrent(s, null).turn).toEqual([]);
    expect(endTurn(s).turn).toEqual([]);
  });
});
