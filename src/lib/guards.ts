// Shape guards for data read back from localStorage (older versions or corruption).
import type { ContattoState, ParoliereState, CustomPack, Mode, WordGame, WordTag } from './types';
import type { GameSettings, Session } from './games/session';
import type { History } from './words/picker';

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const isStrArr = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === 'string');

const OLD_MODES: readonly string[] = ['mimo', 'disegno', 'taboo'];
const TAGS: readonly WordTag[] = ['mimo', 'disegno', 'taboo', 'intesa'];

export function asSession(v: unknown): Session | null {
  if (!isObj(v) || typeof v.phase !== 'string' || !Array.isArray(v.scores)) return null;
  if (!isObj(v.settings) || !Array.isArray(v.settings.participants)) return null;
  const game = v.settings.game;
  // Versione precedente: Mimo, Disegno e Taboo erano giochi separati -> Guess the Word con quella sola modalità.
  if (typeof game === 'string' && OLD_MODES.includes(game)) {
    const mode = game as Mode;
    return { ...v, settings: { ...v.settings, game: 'guess', modes: [mode] }, mode } as unknown as Session;
  }
  if (game !== 'guess' && game !== 'intesa') return null; // es. Telefono sulla fronte, rimosso
  return { ...v, mode: v.mode ?? null } as unknown as Session;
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
  if (!ok) return [];
  // 'fronte' non esiste più: quelle parole vanno bene per il mimo.
  return (v as CustomPack[]).map((p) => {
    const games = (p.games as string[]).map((g) => (g === 'fronte' ? 'mimo' : g));
    return { ...p, games: TAGS.filter((t) => games.includes(t)) };
  });
}

export function asHistory(v: unknown): History {
  return isObj(v) ? (v as History) : {};
}

export function asReported(v: unknown): string[] {
  return isStrArr(v) ? v : [];
}

export function asLastSettings(v: unknown): Partial<Record<WordGame, GameSettings>> {
  if (!isObj(v)) return {};
  const out: Partial<Record<WordGame, GameSettings>> = {};
  if (isObj(v.intesa)) out.intesa = v.intesa as unknown as GameSettings;
  if (isObj(v.guess)) {
    out.guess = v.guess as unknown as GameSettings;
  } else {
    // Versione precedente: si riparte dalle impostazioni di Taboo, Mimo o Disegno, con tutte le modalità.
    const old = ['taboo', 'mimo', 'disegno'].map((k) => v[k]).find(isObj);
    if (old) {
      // Mimo e Disegno non avevano la penalità: quella di Taboo resta, o torna a -1.
      const tabooPts = isObj(v.taboo) && isObj(v.taboo.points) ? v.taboo.points.taboo : undefined;
      const points = { ...(isObj(old.points) ? old.points : {}), taboo: typeof tabooPts === 'number' ? tabooPts : -1 };
      out.guess = { ...old, game: 'guess', modes: ['mimo', 'disegno', 'taboo'], points } as unknown as GameSettings;
    }
  }
  return out;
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

const PAROLIERE_SECONDS = [60, 120, 180, 240, 300];

export function asParoliere(v: unknown): ParoliereState {
  if (isObj(v) && typeof v.seconds === 'number' && PAROLIERE_SECONDS.includes(v.seconds)) return { seconds: v.seconds };
  return { seconds: 180 };
}
