import { describe, it, expect } from 'vitest';
import { asSession, asLastSettings, asPacks } from '../../src/lib/guards';

const oldSession = (game: string) => ({
  settings: {
    game, participants: ['A', 'B'], seconds: 60, difficulties: [1], categories: ['x'],
    points: { correct: 1, pass: 0, taboo: -1 }, end: { type: 'score', value: 15 },
  },
  phase: 'handoff', turnIndex: 0, scores: [0, 0], turn: [], current: null, timer: null,
});

describe('migration of data saved by the previous version', () => {
  it.each(['mimo', 'disegno', 'taboo'])('a %s game becomes Guess the Word with that single mode', (g) => {
    const s = asSession(oldSession(g))!;
    expect(s.settings.game).toBe('guess');
    expect(s.settings.modes).toEqual([g]);
    expect(s.mode).toBe(g);
  });

  it('drops a Telefono sulla fronte game', () => {
    expect(asSession(oldSession('fronte'))).toBeNull();
  });

  it('gives an old Intesa game an empty mode', () => {
    const s = asSession(oldSession('intesa'))!;
    expect(s.settings.game).toBe('intesa');
    expect(s.mode).toBeNull();
  });

  it('turns old saved settings into Guess the Word settings', () => {
    const base = oldSession('x').settings;
    const out = asLastSettings({
      mimo: { ...base, game: 'mimo', seconds: 45 },
      taboo: { ...base, game: 'taboo', seconds: 90 },
      fronte: { ...base, game: 'fronte' },
      intesa: { ...base, game: 'intesa' },
    }) as Record<string, { game: string; seconds: number; modes?: string[] }>;
    expect(Object.keys(out).sort()).toEqual(['guess', 'intesa']);
    expect(out.guess.game).toBe('guess');
    expect(out.guess.seconds).toBe(90);
    expect(out.guess.modes).toEqual(['mimo', 'disegno', 'taboo']);
  });

  it('keeps already-migrated guess settings', () => {
    const g = { ...oldSession('x').settings, game: 'guess', modes: ['mimo'] };
    const out = asLastSettings({ guess: g, taboo: { ...g, game: 'taboo' } });
    expect(out.guess).toEqual(g);
    expect(Object.keys(out)).toEqual(['guess']);
  });

  it('maps fronte packs to mimo and drops unknown tags', () => {
    const [p] = asPacks([{ id: 'p', name: 'P', games: ['fronte', 'mimo', 'boh', 'intesa'], entries: [] }]);
    expect(p.games).toEqual(['mimo', 'intesa']);
  });
});

describe('migration keeps the Taboo penalty', () => {
  const base = oldSession('x').settings;
  it('uses the default -1 when the old settings came from Mimo or Disegno', () => {
    const out = asLastSettings({ mimo: { ...base, game: 'mimo', points: { correct: 1, pass: 0, taboo: 0 } } });
    expect(out.guess?.points).toEqual({ correct: 1, pass: 0, taboo: -1 });
  });
  it('keeps the penalty saved for Taboo', () => {
    const out = asLastSettings({
      mimo: { ...base, game: 'mimo', points: { correct: 2, pass: 0, taboo: 0 } },
      taboo: { ...base, game: 'taboo', points: { correct: 1, pass: 0, taboo: -2 } },
    });
    expect(out.guess?.points.taboo).toBe(-2);
  });
});
