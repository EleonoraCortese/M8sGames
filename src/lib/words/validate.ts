import { normalizeKey } from '../normalize';
import type { CategoryFile, WordGame } from '../types';

const GAMES: readonly WordGame[] = ['mimo', 'disegno', 'taboo', 'intesa', 'fronte'];
const BANNED = new Set(
  'il lo la i gli le un uno una di a da in con su per tra fra e o ma che se'.split(' '),
);
/** Articoli elisi (anche articolati) con cui una voce non deve iniziare. */
const ELIDED = /^(l|un|dell|dall|nell|sull|all)'/;
const MIN_PER_GAME = 250;
const MIN_TABOO = 200;
const MIN_DIFFICULTY_SHARE = 0.2;

/** Solo lettere/cifre della forma normalizzata, per i confronti con le parole vietate. */
const letters = (s: string) => normalizeKey(s).replace(/[^a-z0-9]/g, '');

/** Contenimento reciproco o prime `n` lettere uguali (se entrambe lunghe almeno `n`). */
function similar(a: string, b: string, n: number): boolean {
  if (!a || !b) return false;
  if (a.includes(b) || b.includes(a)) return true;
  return a.length >= n && b.length >= n && a.slice(0, n) === b.slice(0, n);
}

/** Parole significative della voce (esclusi articoli/preposizioni e frammenti sotto 3 lettere). */
const tokensOf = (word: string) =>
  normalizeKey(word)
    .split(/[\s']+/)
    .filter((t) => !BANNED.has(t))
    .map(letters)
    .filter((t) => t.length >= 3);

function forbiddenClash(word: string, forbidden: string): boolean {
  const b = letters(forbidden);
  if (similar(letters(word), b, 5)) return true;
  // Ogni parola della voce: contenimento, prefisso di 5 lettere e radice comune di 4.
  return tokensOf(word).some((t) => similar(t, b, 4) || sharedStem(t, b));
}

/** Radice (senza vocale finale, almeno 3 lettere) di una parola che è prefisso dell'altra: cubo/cubista. */
function sharedStem(a: string, b: string): boolean {
  const stem = (s: string) => s.replace(/[aeiou]$/, '');
  const [short, long] = a.length <= b.length ? [a, b] : [b, a];
  const s = stem(short);
  return s.length >= 3 && s !== short && long.startsWith(s);
}

/** Valida i file del dizionario. Restituisce la lista degli errori (vuota = ok). */
export function validateDictionary(files: CategoryFile[]): string[] {
  const errors: string[] = [];
  const seen = new Map<string, string>();
  const perGame = new Map<WordGame, number[]>(GAMES.map((g) => [g, [0, 0, 0]]));

  for (const file of files) {
    for (const entry of file.words) {
      const where = `${file.id}: "${entry.w}"`;
      const err = (msg: string) => errors.push(`${where}: ${msg}`);

      if (typeof entry.w !== 'string' || entry.w.trim() === '') {
        err('testo mancante');
        continue;
      }
      if (![1, 2, 3].includes(entry.d)) err(`difficoltà non valida (${entry.d})`);
      if (!Array.isArray(entry.g) || entry.g.length === 0) err('nessun gioco');
      else if (entry.g.some((g) => !GAMES.includes(g))) err(`gioco non valido (${entry.g.join(', ')})`);
      const games = Array.isArray(entry.g) ? entry.g.filter((g) => GAMES.includes(g)) : [];

      const key = normalizeKey(entry.w);
      const prev = seen.get(key);
      if (prev) err(`duplicato di ${prev}`);
      else seen.set(key, where);

      const tokens = key.split(' ');
      if (tokens.every((t) => BANNED.has(t))) err('solo articoli/preposizioni/congiunzioni');
      if (ELIDED.test(key)) err('inizia con un articolo eliso');

      if (games.includes('taboo')) {
        const t = entry.t;
        if (!Array.isArray(t) || t.length < 4 || t.length > 5) err('servono 4-5 parole vietate');
        else {
          for (const f of t) {
            if (typeof f !== 'string' || f.trim() === '') err('parola vietata vuota');
            else if (forbiddenClash(entry.w, f)) err(`parola vietata troppo simile: "${f}"`);
          }
        }
      }

      if (file.id === 'concetti') {
        for (const g of ['mimo', 'disegno'] as const) {
          if (games.includes(g)) err(`concetti non può avere ${g}`);
        }
      }

      if ([1, 2, 3].includes(entry.d)) {
        for (const g of new Set(games)) perGame.get(g)![entry.d - 1]++;
      }
    }
  }

  for (const [game, byDiff] of perGame) {
    const total = byDiff[0] + byDiff[1] + byDiff[2];
    if (total < MIN_PER_GAME) errors.push(`copertura ${game}: ${total} voci (minimo ${MIN_PER_GAME})`);
    byDiff.forEach((n, i) => {
      if (n < total * MIN_DIFFICULTY_SHARE)
        errors.push(`copertura ${game}: difficoltà ${i + 1} ha ${n} voci su ${total} (minimo 20%)`);
    });
  }
  const tabooTotal = perGame.get('taboo')!.reduce((a, b) => a + b, 0);
  if (tabooTotal < MIN_TABOO) errors.push(`copertura taboo: ${tabooTotal} voci con parole vietate (minimo ${MIN_TABOO})`);

  return errors;
}
