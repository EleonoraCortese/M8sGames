export interface TimerState {
  endAt: number | null;
  pausedRemainingMs: number | null;
}

export function startTimer(now: number, seconds: number): TimerState {
  return { endAt: now + seconds * 1000, pausedRemainingMs: null };
}

export function remainingMs(t: TimerState, now: number): number {
  if (t.pausedRemainingMs !== null) return Math.max(0, t.pausedRemainingMs);
  if (t.endAt === null) return 0;
  return Math.max(0, t.endAt - now);
}

export function pause(t: TimerState, now: number): TimerState {
  if (t.pausedRemainingMs !== null) return t;
  return { endAt: null, pausedRemainingMs: remainingMs(t, now) };
}

export function resume(t: TimerState, now: number): TimerState {
  if (t.pausedRemainingMs === null) return t;
  return { endAt: now + t.pausedRemainingMs, pausedRemainingMs: null };
}

/** Tempo quasi finito: mancano 10 secondi o il 15% della durata, dei due il più piccolo. */
export function isWarning(ms: number, totalMs: number): boolean {
  return ms > 0 && ms <= Math.min(10_000, totalMs * 0.15);
}
