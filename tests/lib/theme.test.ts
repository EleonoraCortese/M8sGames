import { describe, it, expect } from 'vitest';
import { THEMES, teamColor, TEAM_COLORS } from '../../src/lib/games/theme';

function lum(hex: string) {
  const c = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
const ratio = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

describe('neon theme', () => {
  it.each(Object.entries(THEMES))('%s ink is readable on its accent', (_id, t) =>
    expect(ratio(t.accent, t.ink)).toBeGreaterThanOrEqual(4.5));
  it('has the dado tile', () => expect(THEMES.dado.icon).toBe('dice'));
  it('uses the spec accents', () => {
    expect(THEMES.guess.accent).toBe('#ff2bd6');
    expect(THEMES.ncc.accent).toBe('#b026ff');
    expect(THEMES.contatto.accent).toBe('#ffe600');
  });
  it('cycles team colours', () => {
    expect(TEAM_COLORS).toEqual(['#00e5ff', '#39ff14', '#ff2bd6', '#ffe600', '#ff8a00', '#b026ff']);
    expect(teamColor(0)).toBe('#00e5ff');
    expect(teamColor(6)).toBe('#00e5ff');
    expect(teamColor(8)).toBe('#ff2bd6');
  });
});
