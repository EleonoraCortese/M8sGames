import type { Outcome, WordGame } from '../types';

export interface GameDef {
  id: WordGame;
  name: string;
  description: string;
  mode: 'teams' | 'players';
  defaultSeconds: number;
  outcomes: Outcome[]; // pulsanti mostrati nel turno
  points: Record<Outcome, number>; // default
  maxPasses?: number; // default, solo intesa
  showForbidden: boolean;
}

const std: Record<Outcome, number> = { correct: 1, pass: 0, taboo: 0 };

export const GAMES: Record<WordGame, GameDef> = {
  mimo: {
    id: 'mimo', name: 'Mimo',
    description: 'Fai indovinare la parola alla tua squadra usando solo i gesti.',
    mode: 'teams', defaultSeconds: 60, outcomes: ['pass', 'correct'],
    points: { ...std }, showForbidden: false,
  },
  disegno: {
    id: 'disegno', name: 'Disegno',
    description: 'Fai indovinare la parola alla tua squadra disegnando: si disegna su carta.',
    mode: 'teams', defaultSeconds: 60, outcomes: ['pass', 'correct'],
    points: { ...std }, showForbidden: false,
  },
  taboo: {
    id: 'taboo', name: 'Taboo',
    description: 'Fai indovinare la parola a parole, senza dire quelle vietate: ogni errore costa un punto.',
    mode: 'teams', defaultSeconds: 60, outcomes: ['pass', 'taboo', 'correct'],
    points: { correct: 1, taboo: -1, pass: 0 }, showForbidden: true,
  },
  intesa: {
    id: 'intesa', name: 'Intesa Vincente',
    description: 'Fai indovinare la parola con una sola parola per volta, con pochi passi a disposizione.',
    mode: 'teams', defaultSeconds: 90, outcomes: ['pass', 'correct'],
    points: { ...std }, maxPasses: 3, showForbidden: false,
  },
  fronte: {
    id: 'fronte', name: 'Telefono sulla fronte',
    description: 'Tieni il telefono sulla fronte: gli altri ti danno indizi per farti indovinare la parola.',
    mode: 'players', defaultSeconds: 60, outcomes: ['pass', 'correct'],
    points: { ...std }, showForbidden: false,
  },
};
