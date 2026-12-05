import { describe, it, expect } from 'vitest';
import { fitFontSize } from '../../src/lib/fit';

describe('fitFontSize', () => {
  it('keeps the max size for short words', () => {
    expect(fitFontSize('Gatto', 3.2, 351)).toBe(3.2);
  });
  it('shrinks so the longest token fits the container', () => {
    const rem = fitFontSize('Evidenziatore', 3.2, 351);
    expect(rem).toBeLessThan(3.2);
    expect(13 * 0.65 * rem * 20).toBeLessThanOrEqual(351);
  });
  it('uses the longest token, not the whole multi-word text', () => {
    expect(fitFontSize('Il gatto con gli stivali', 3.2, 351)).toBe(fitFontSize('stivali', 3.2, 351));
  });
  it('is monotonic in token length and respects the minimum', () => {
    const a = fitFontSize('Abcdefghijkl', 3.2, 351);
    const b = fitFontSize('Abcdefghijklmnop', 3.2, 351);
    expect(b).toBeLessThan(a);
    expect(fitFontSize('x'.repeat(200), 3.2, 351, { minRem: 1 })).toBe(1);
  });
  it('counts accented letters as one character', () => {
    expect(fitFontSize('Università', 3.2, 351)).toBe(fitFontSize('Universita', 3.2, 351));
  });
  it('returns the max size when the container is not measured yet', () => {
    expect(fitFontSize('Evidenziatore', 3.2, 0)).toBe(3.2);
  });
});
