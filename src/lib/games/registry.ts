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
  guess: {
    id: 'guess', name: 'Guess the Word',
    description: 'Fai indovinare la parola alla tua squadra: il dado decide se mimarla, disegnarla o descriverla senza le parole vietate.',
    // Unione dei pulsanti delle modalità: nel turno si usano quelli della modalità uscita (turnOutcomes).
    mode: 'teams', defaultSeconds: 60, outcomes: ['pass', 'taboo', 'correct'],
    points: { correct: 1, taboo: -1, pass: 0 }, showForbidden: false,
  },
  intesa: {
    id: 'intesa', name: 'Intesa Vincente',
    description: 'Fai indovinare la parola con una sola parola per volta, con pochi passi a disposizione.',
    mode: 'teams', defaultSeconds: 90, outcomes: ['pass', 'correct'],
    points: { ...std }, maxPasses: 3, showForbidden: false,
  },
};
