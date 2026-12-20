import type { GameId, Mode } from '../types';
import type { IconName } from '../../components/Icon.svelte';

/** Tutto ciò che ha un colore: i giochi, le modalità di Guess the Word e il Paroliere. */
export type TileId = GameId | Mode | 'paroliere' | 'ncc' | 'dado';

export interface GameTheme {
  icon: IconName;
  /** Colore pieno e acceso: tessere, carta della parola, pulsante principale. */
  accent: string;
  /** Testo scuro da usare sopra il colore pieno. */
  ink: string;
}

/** Colori e icone dei giochi e delle modalità di Guess the Word. */
export const THEMES: Record<TileId, GameTheme> = {
  guess: { icon: 'cards', accent: '#ff2bd6', ink: '#3d0033' },
  mimo: { icon: 'hand-stop', accent: '#ff8a00', ink: '#3d1d00' },
  disegno: { icon: 'pencil', accent: '#00e5ff', ink: '#00323a' },
  taboo: { icon: 'message-off', accent: '#ff4f8b', ink: '#40001a' },
  intesa: { icon: 'users', accent: '#39ff14', ink: '#0b3d00' },
  contatto: { icon: 'letter-case', accent: '#ffe600', ink: '#3d3700' },
  paroliere: { icon: 'grid-4x4', accent: '#00e5ff', ink: '#00323a' },
  ncc: { icon: 'abc', accent: '#b026ff', ink: '#ffffff' },
  dado: { icon: 'dice', accent: '#ff8a00', ink: '#3d1d00' },
};

/** Colori neon di squadre e giocatori, assegnati per posizione e ripetuti dopo il sesto. */
export const TEAM_COLORS = ['#00e5ff', '#39ff14', '#ff2bd6', '#ffe600', '#ff8a00', '#b026ff'] as const;

export function teamColor(i: number): string {
  return TEAM_COLORS[((i % TEAM_COLORS.length) + TEAM_COLORS.length) % TEAM_COLORS.length];
}

/** Variabili CSS da applicare al contenitore della schermata. */
export function themeStyle(id: TileId | null | undefined): string {
  if (!id) return '';
  const t = THEMES[id];
  return `--accent: ${t.accent}; --accent-ink: ${t.ink}; --accent-soft: ${t.accent};`;
}
