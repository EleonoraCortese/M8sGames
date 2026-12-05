import type { GameId } from '../types';

export interface GameTheme {
  icon: string;
  /** Colore pieno: pulsanti principali, caselle attive (testo bianco sopra). */
  accent: string;
  /** Colore chiaro: testi evidenziati e bordi su sfondo scuro. */
  soft: string;
}

export const THEMES: Record<GameId, GameTheme> = {
  mimo: { icon: '🎭', accent: '#ea580c', soft: '#fdba74' },
  disegno: { icon: '🎨', accent: '#0284c7', soft: '#7dd3fc' },
  taboo: { icon: '🤐', accent: '#db2777', soft: '#f9a8d4' },
  intesa: { icon: '🤝', accent: '#059669', soft: '#6ee7b7' },
  fronte: { icon: '🤳', accent: '#7c3aed', soft: '#c4b5fd' },
  contatto: { icon: '🔤', accent: '#ca8a04', soft: '#fde047' },
};

/** Variabili CSS da applicare al contenitore della schermata. */
export function themeStyle(game: GameId | null | undefined): string {
  if (!game) return '';
  const t = THEMES[game];
  return `--accent: ${t.accent}; --accent-soft: ${t.soft};`;
}
