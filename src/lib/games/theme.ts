import type { GameId } from '../types';
import type { IconName } from '../../components/Icon.svelte';

export interface GameTheme {
  icon: IconName;
  /** Colore pieno e acceso: tessere, carta della parola, pulsante principale. */
  accent: string;
  /** Testo scuro da usare sopra il colore pieno. */
  ink: string;
}

export const THEMES: Record<GameId, GameTheme> = {
  mimo: { icon: 'hand-stop', accent: '#fb923c', ink: '#431407' },
  disegno: { icon: 'pencil', accent: '#38bdf8', ink: '#082f49' },
  taboo: { icon: 'message-off', accent: '#f472b6', ink: '#500724' },
  intesa: { icon: 'users', accent: '#34d399', ink: '#022c22' },
  fronte: { icon: 'device-mobile', accent: '#a78bfa', ink: '#2e1065' },
  contatto: { icon: 'letter-case', accent: '#facc15', ink: '#422006' },
};

/** Variabili CSS da applicare al contenitore della schermata. */
export function themeStyle(game: GameId | null | undefined): string {
  if (!game) return '';
  const t = THEMES[game];
  return `--accent: ${t.accent}; --accent-ink: ${t.ink}; --accent-soft: ${t.accent};`;
}
