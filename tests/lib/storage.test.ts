import { describe, it, expect, beforeEach } from 'vitest';
import { load, save } from '../../src/lib/storage';

beforeEach(() => localStorage.clear());

describe('storage', () => {
  it('round-trips values', () => {
    save('history', { a: 1 });
    expect(load('history', {})).toEqual({ a: 1 });
    expect(localStorage.getItem('fg:v1:history')).toBe('{"a":1}');
  });
  it('returns fallback when missing or corrupt', () => {
    expect(load('packs', [1])).toEqual([1]);
    localStorage.setItem('fg:v1:history', '{oops');
    expect(load('history', { z: 0 })).toEqual({ z: 0 });
  });
});
