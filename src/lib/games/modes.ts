import type { Mode, Outcome } from '../types';

/** Modalità di Guess the Word: come si fa indovinare la parola in un turno. */
export interface ModeDef {
  id: Mode;
  name: string;
  outcomes: Outcome[]; // pulsanti del turno
  showForbidden: boolean;
}

export const MODE_ORDER: Mode[] = ['mimo', 'disegno', 'taboo'];

export const MODES: Record<Mode, ModeDef> = {
  mimo: { id: 'mimo', name: 'Mimo', outcomes: ['pass', 'correct'], showForbidden: false },
  disegno: { id: 'disegno', name: 'Disegno', outcomes: ['pass', 'correct'], showForbidden: false },
  taboo: { id: 'taboo', name: 'Taboo', outcomes: ['pass', 'taboo', 'correct'], showForbidden: true },
};

/** Una faccia del dado: una modalità, oppure "Scegli tu". */
export type Face = Mode | 'choice';

/**
 * Le 6 facce del dado. Con 3 modalità: 2 facce ciascuna. Con 2: 2 facce ciascuna
 * e 2 facce "Scegli tu". Con una sola modalità il dado non serve (null).
 */
export function dieFaces(modes: Mode[]): Face[] | null {
  const active = MODE_ORDER.filter((m) => modes.includes(m));
  if (active.length <= 1) return null;
  const faces: Face[] = active.flatMap((m) => [m, m]);
  while (faces.length < 6) faces.push('choice');
  return faces;
}

export function rollFace(faces: Face[], rng: () => number = Math.random): Face {
  return faces[Math.min(faces.length - 1, Math.floor(rng() * faces.length))];
}
