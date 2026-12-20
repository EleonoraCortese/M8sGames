import type { GameId, Mode } from '../types';
import type { IconName } from '../../components/Icon.svelte';

/** Tutto ciò che ha un colore: i giochi, le modalità di Guess the Word e il Paroliere. */
export type TileId = GameId | Mode | 'paroliere' | 'ncc';

export interface GameTheme {
  icon: IconName;
  /** Colore pieno e acceso: tessere, carta della parola, pulsante principale. */
  accent: string;
  /** Testo scuro da usare sopra il colore pieno. */
  ink: string;
}

/** Colori e icone dei giochi e delle modalità di Guess the Word. */
export const THEMES: Record<TileId, GameTheme> = {
  guess: { icon: 'cards', accent: '#f87171', ink: '#450a0a' },
  mimo: { icon: 'hand-stop', accent: '#fb923c', ink: '#431407' },
  disegno: { icon: 'pencil', accent: '#38bdf8', ink: '#082f49' },
  taboo: { icon: 'message-off', accent: '#f472b6', ink: '#500724' },
  intesa: { icon: 'users', accent: '#34d399', ink: '#022c22' },
  contatto: { icon: 'letter-case', accent: '#facc15', ink: '#422006' },
  paroliere: { icon: 'grid-4x4', accent: '#a78bfa', ink: '#2e1065' },
  ncc: { icon: 'abc', accent: '#a3e635', ink: '#1a2e05' },
};

/** Variabili CSS da applicare al contenitore della schermata. */
export function themeStyle(id: TileId | null | undefined): string {
  if (!id) return '';
  const t = THEMES[id];
  return `--accent: ${t.accent}; --accent-ink: ${t.ink}; --accent-soft: ${t.accent};`;
}
