// Shape guards for data read back from localStorage (older versions or corruption).
import type { ContattoState, CustomPack, WordGame } from './types';
import type { GameSettings, Session } from './games/session';
import type { History } from './words/picker';

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const isStrArr = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === 'string');

export function asSession(v: unknown): Session | null {
  if (!isObj(v) || typeof v.phase !== 'string' || !Array.isArray(v.scores)) return null;
  if (!isObj(v.settings) || !Array.isArray(v.settings.participants)) return null;
  return v as unknown as Session;
}

export function asPacks(v: unknown): CustomPack[] {
  const ok =
    Array.isArray(v) &&
    v.every(
      (p) =>
        isObj(p) &&
        typeof p.id === 'string' &&
        typeof p.name === 'string' &&
        Array.isArray(p.games) &&
        Array.isArray(p.entries),
    );
  return ok ? (v as CustomPack[]) : [];
}

export function asHistory(v: unknown): History {
  return isObj(v) ? (v as History) : {};
}

export function asReported(v: unknown): string[] {
  return isStrArr(v) ? v : [];
}

export function asLastSettings(v: unknown): Partial<Record<WordGame, GameSettings>> {
  return isObj(v) ? (v as Partial<Record<WordGame, GameSettings>>) : {};
}

export function asContatto(v: unknown): ContattoState {
  if (
    isObj(v) &&
    (typeof v.word === 'string' || v.word === null) &&
    Array.isArray(v.found) &&
    v.found.every((x) => typeof x === 'boolean')
  )
    return v as unknown as ContattoState;
  return { word: null, found: [] };
}
