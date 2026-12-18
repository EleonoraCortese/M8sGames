import type { Difficulty, Mode, Outcome, WordEntry, WordGame } from '../types';
import { GAMES } from './registry';
import { MODES } from './modes';
import { normalizeKey } from '../normalize';
import { startTimer, type TimerState } from './timer';

export interface GameSettings {
  game: WordGame;
  modes?: Mode[]; // solo Guess the Word: modalità attive (almeno una)
  participants: string[]; // squadre o giocatori
  seconds: number;
  difficulties: Difficulty[];
  categories: string[];
  points: Record<Outcome, number>;
  maxPasses?: number;
  end: { type: 'score' | 'rounds'; value: number }; // default score 15
}

export interface TurnEntry {
  word: WordEntry;
  outcome: Outcome;
  late?: boolean; // parola sullo schermo allo scadere del tempo
}

export type Phase = 'handoff' | 'turn' | 'summary' | 'standings' | 'finished';

export interface Session {
  settings: GameSettings;
  phase: Phase;
  turnIndex: number; // il partecipante di turno è participants[turnIndex % n]
  scores: number[];
  turn: TurnEntry[];
  current: WordEntry | null;
  timer: TimerState | null;
  mode: Mode | null; // Guess the Word: modalità del turno (null finché non si tira il dado)
}

export function validateSetup(s: GameSettings): string | null {
  if (s.game === 'guess' && !(s.modes && s.modes.length > 0)) return 'Scegli almeno una modalità';
  if (s.participants.length < 2) return 'Servono almeno 2 partecipanti';
  const keys = s.participants.map(normalizeKey);
  if (keys.some((k) => k === '')) return 'Ogni partecipante deve avere un nome';
  if (new Set(keys).size !== keys.length) return 'I nomi devono essere diversi';
  if (!(s.seconds >= 10 && s.seconds <= 300)) return 'La durata deve essere tra 10 e 300 secondi';
  if (s.categories.length === 0) return 'Scegli almeno una categoria';
  if (s.difficulties.length === 0) return 'Scegli almeno una difficoltà';
  if (!Number.isInteger(s.end.value) || s.end.value < 1) return 'Il traguardo deve essere almeno 1';
  if (!Object.values(s.points).every((v) => Number.isInteger(v))) return 'I punti devono essere numeri interi';
  if (s.maxPasses !== undefined && !(Number.isInteger(s.maxPasses) && s.maxPasses >= 0))
    return 'I passi devono essere 0 o più';
  return null;
}

export function newSession(s: GameSettings): Session {
  return {
    settings: s,
    phase: 'handoff',
    turnIndex: 0,
    scores: s.participants.map(() => 0),
    turn: [],
    current: null,
    timer: null,
    mode: fixedMode(s),
  };
}

/** La modalità di ogni turno quando ce n'è una sola (niente dado), altrimenti null. */
export function fixedMode(s: GameSettings): Mode | null {
  if (s.game !== 'guess' || !s.modes) return null;
  const unique = [...new Set(s.modes)];
  return unique.length === 1 ? unique[0] : null;
}

/** Il dado (o la scelta del giocatore) fissa la modalità del turno, una volta sola. */
export function setMode(s: Session, m: Mode): Session {
  if (s.phase !== 'handoff' || s.mode !== null || !s.settings.modes?.includes(m)) return s;
  return { ...s, mode: m };
}

export function turnOutcomes(s: Session): Outcome[] {
  return s.settings.game === 'guess' && s.mode ? MODES[s.mode].outcomes : GAMES[s.settings.game].outcomes;
}

export function showsForbidden(s: Session): boolean {
  return s.settings.game === 'guess' && s.mode ? MODES[s.mode].showForbidden : GAMES[s.settings.game].showForbidden;
}

export function endTurn(s: Session): Session {
  return { ...s, phase: 'summary', current: null, timer: null };
}

export function beginTurn(s: Session, now: number, first: WordEntry | null): Session {
  if (s.settings.game === 'guess' && s.mode === null) return s;
  const started: Session = {
    ...s,
    phase: 'turn',
    turn: [],
    current: first,
    timer: startTimer(now, s.settings.seconds),
  };
  return first === null ? endTurn(started) : started;
}

export function turnPoints(entries: TurnEntry[], pts: Record<Outcome, number>): number {
  return entries.reduce((sum, en) => sum + (en.late && en.outcome === 'pass' ? 0 : pts[en.outcome]), 0);
}

export function passesLeft(s: Session): number | null {
  const max = s.settings.maxPasses;
  if (max === undefined) return null;
  const used = s.turn.filter((en) => en.outcome === 'pass' && !en.late).length;
  return Math.max(0, max - used);
}

export function recordOutcome(s: Session, o: Outcome, next: WordEntry | null): Session {
  if (o === 'pass' && passesLeft(s) === 0) return s;
  if (s.current === null) return s;
  const updated: Session = {
    ...s,
    turn: [...s.turn, { word: s.current, outcome: o }],
    current: next,
  };
  return next === null ? endTurn(updated) : updated;
}

export function skipCurrent(s: Session, next: WordEntry | null): Session {
  if (s.phase !== 'turn' || s.current === null) return s;
  const updated: Session = { ...s, current: next };
  return next === null ? endTurn(updated) : updated;
}

export function editOutcome(s: Session, index: number, o: Outcome): Session {
  if (s.phase !== 'summary' || index < 0 || index >= s.turn.length) return s;
  return { ...s, turn: s.turn.map((en, i) => (i === index ? { ...en, outcome: o } : en)) };
}

export function confirmSummary(s: Session): Session {
  if (s.phase !== 'summary') return s;
  const n = s.settings.participants.length;
  const scores = s.scores.slice();
  scores[s.turnIndex % n] += turnPoints(s.turn, s.settings.points);
  const { type, value } = s.settings.end;
  const finished =
    type === 'score'
      ? scores.some((sc) => sc >= value)
      : (s.turnIndex + 1) % (n * value) === 0;
  return { ...s, scores, phase: finished ? 'finished' : 'standings' };
}

export function nextTurn(s: Session): Session {
  if (s.phase !== 'standings') return s;
  return { ...s, phase: 'handoff', turnIndex: s.turnIndex + 1, turn: [], mode: fixedMode(s.settings) };
}

/** Tempo scaduto: la parola sullo schermo entra nel riepilogo come passo "allo scadere". */
export function timeUp(s: Session): Session {
  if (s.phase !== 'turn') return s;
  const turn = s.current ? [...s.turn, { word: s.current, outcome: 'pass' as const, late: true }] : s.turn;
  return endTurn({ ...s, turn });
}

export function resumeAfterReload(s: Session): Session {
  return timeUp(s);
}
