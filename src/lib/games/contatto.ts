import type { ContattoState } from '../types';

export function setWord(raw: string): ContattoState {
  const word = raw.normalize('NFC').trim().toUpperCase();
  if (!word) return { word: null, found: [] };
  return { word, found: [...word].map(() => false) };
}

export function isLetter(ch: string): boolean {
  return /^\p{L}$/u.test(ch);
}

export function toggle(s: ContattoState, i: number): ContattoState {
  if (s.word === null) return s;
  const ch = [...s.word][i];
  if (ch === undefined || !isLetter(ch)) return s;
  return { word: s.word, found: s.found.map((f, j) => (j === i ? !f : f)) };
}
