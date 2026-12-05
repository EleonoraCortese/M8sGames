import { describe, it, expect } from 'vitest';
import { normalizeKey } from '../../src/lib/normalize';

describe('normalizeKey', () => {
  it('toglie accenti, minuscolo e trim', () => {
    expect(normalizeKey('  Perché ')).toBe('perche');
  });
  it('comprime gli spazi multipli', () => {
    expect(normalizeKey('Il   Malessere')).toBe('il malessere');
  });
  it('normalizza gli apostrofi tipografici', () => {
    expect(normalizeKey('all’improvviso')).toBe("all'improvviso");
  });
});
