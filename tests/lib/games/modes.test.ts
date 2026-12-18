import { describe, it, expect } from 'vitest';
import { MODES, dieFaces, rollFace } from '../../../src/lib/games/modes';

describe('dieFaces', () => {
  it('has no die with zero or one mode', () => {
    expect(dieFaces([])).toBeNull();
    expect(dieFaces(['mimo'])).toBeNull();
    expect(dieFaces(['mimo', 'mimo'])).toBeNull();
  });
  it('gives two faces per mode with three modes, in fixed order', () => {
    expect(dieFaces(['taboo', 'mimo', 'disegno'])).toEqual(['mimo', 'mimo', 'disegno', 'disegno', 'taboo', 'taboo']);
  });
  it('turns the free faces into "choice" with two modes', () => {
    expect(dieFaces(['taboo', 'mimo'])).toEqual(['mimo', 'mimo', 'taboo', 'taboo', 'choice', 'choice']);
  });
});

describe('rollFace', () => {
  const f = dieFaces(['mimo', 'disegno', 'taboo'])!;
  it('maps the rng range onto the six faces', () => {
    expect(rollFace(f, () => 0)).toBe(f[0]);
    expect(rollFace(f, () => 0.9999)).toBe(f[5]);
  });
});

describe('MODES', () => {
  it('only taboo has the forbidden-word button and list', () => {
    expect(MODES.taboo.outcomes).toEqual(['pass', 'taboo', 'correct']);
    expect(MODES.taboo.showForbidden).toBe(true);
    for (const m of ['mimo', 'disegno'] as const) {
      expect(MODES[m].outcomes).toEqual(['pass', 'correct']);
      expect(MODES[m].showForbidden).toBe(false);
    }
  });
});
