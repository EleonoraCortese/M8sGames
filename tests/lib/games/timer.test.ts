import { describe, it, expect } from 'vitest';
import { startTimer, remainingMs, pause, resume } from '../../../src/lib/games/timer';

describe('timer', () => {
  it('timer uses timestamps', () => {
    const t = startTimer(0, 60);
    expect(remainingMs(t, 70_000)).toBe(0);
    expect(remainingMs(t, 15_000)).toBe(45_000);
  });
  it('pause/resume', () => {
    const t = startTimer(0, 60);
    const p = pause(t, 10_000);
    expect(remainingMs(p, 50_000)).toBe(50_000);
    const r = resume(p, 100_000);
    expect(remainingMs(r, 100_000)).toBe(50_000);
    expect(remainingMs(r, 120_000)).toBe(30_000);
  });
});
