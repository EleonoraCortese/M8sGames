import { describe, it, expect } from 'vitest';
import { rollDice, PIPS } from '../../src/lib/dice';

describe('rollDice', () => {
  it('returns one value per die, between 1 and 6', () => {
    const r = rollDice(2);
    expect(r).toHaveLength(2);
    for (let i = 0; i < 500; i++) for (const v of rollDice(1)) expect(v >= 1 && v <= 6).toBe(true);
  });
  it('maps the rng range to all six faces', () => {
    expect(rollDice(1, () => 0)).toEqual([1]);
    expect(rollDice(1, () => 0.999999)).toEqual([6]);
    expect(rollDice(1, () => 0.5)).toEqual([4]);
  });
  it('has the right number of pips per face', () => {
    for (let f = 1; f <= 6; f++) expect(PIPS[f]).toHaveLength(f);
  });
});
