import type { ContattoState, ParoliereState, CustomPack, GameId, WordEntry, WordGame } from './types';
import type { GameSettings, Session } from './games/session';
import type { History } from './words/picker';
import { buildPool, pickWord } from './words/picker';
import { packToEntries } from './words/packs';
import { BASE_WORDS } from './words/dictionary';
import { normalizeKey } from './normalize';
import { load, save } from './storage';
import { asNcc, type NccSettings } from './ncc';
import { asContatto, asHistory, asParoliere, asLastSettings, asPacks, asReported, asSession } from './guards';

export type Screen = 'home' | 'setup' | 'game' | 'contatto' | 'packs' | 'settings' | 'dado' | 'paroliere' | 'ncc';

interface AppState {
  screen: Screen;
  setupGame: GameId | null;
  session: Session | null;
  history: History;
  reported: string[];
  packs: CustomPack[];
  lastSettings: Partial<Record<WordGame, GameSettings>>;
  contatto: ContattoState;
  paroliere: ParoliereState;
  ncc: NccSettings;
}

export function loadState(): AppState {
  return {
    screen: 'home',
    setupGame: null,
    session: asSession(load<unknown>('session', null)),
    history: asHistory(load<unknown>('history', {})),
    reported: asReported(load<unknown>('reported', [])),
    packs: asPacks(load<unknown>('packs', [])),
    lastSettings: asLastSettings(load<unknown>('settings', {})),
    contatto: asContatto(load<unknown>('contatto', null)),
    paroliere: asParoliere(load<unknown>('paroliere', null)),
    ncc: asNcc(load<unknown>('ncc', null)),
  };
}

export const app: AppState = $state(loadState());

$effect.root(() => {
  $effect(() => save('session', $state.snapshot(app.session)));
  $effect(() => save('history', $state.snapshot(app.history)));
  $effect(() => save('reported', $state.snapshot(app.reported)));
  $effect(() => save('packs', $state.snapshot(app.packs)));
  $effect(() => save('settings', $state.snapshot(app.lastSettings)));
  $effect(() => save('contatto', $state.snapshot(app.contatto)));
  $effect(() => save('paroliere', $state.snapshot(app.paroliere)));
  $effect(() => save('ncc', $state.snapshot(app.ncc)));
});

export function allWords(): WordEntry[] {
  return [...BASE_WORDS, ...app.packs.flatMap(packToEntries)];
}

export function drawWord(): WordEntry | null {
  const s = app.session?.settings;
  if (!s) return null;
  const tag = s.game === 'intesa' ? 'intesa' : app.session!.mode;
  if (!tag) return null;
  const pool = buildPool(allWords(), {
    tag,
    difficulties: s.difficulties,
    categories: s.categories,
    reported: new Set(app.reported),
  });
  const word = pickWord(pool, app.history, Date.now());
  if (word) app.history[normalizeKey(word.w)] = Date.now();
  return word;
}

export function reportWord(w: WordEntry): void {
  const key = normalizeKey(w.w);
  if (!app.reported.includes(key)) app.reported.push(key);
}

/** Test helper: restore the initial state (empty storage). */
export function resetApp(): void {
  Object.assign(app, {
    screen: 'home',
    setupGame: null,
    session: null,
    history: {},
    reported: [],
    packs: [],
    lastSettings: {},
    contatto: { word: null, found: [] },
    paroliere: { seconds: 180 },
    ncc: { seconds: 120, count: 6, off: [], used: [] },
  } satisfies AppState);
}
