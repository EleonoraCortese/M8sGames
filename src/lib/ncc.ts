// Nomi Cose Città: lettere, categorie del turno e scelte salvate.
import { NCC_CLASSICS, NCC_THEMES } from '../data/ncc';

export const NCC_LETTERS: string[] = [...'ABCDEFGILMNOPRSTUVZ'];

export interface NccSettings {
  seconds: number;
  count: number;
  /** Id dei temi spenti: un tema nuovo parte acceso. */
  off: string[];
  /** Lettere già uscite nel giro corrente. */
  used: string[];
}

export const NCC_DEFAULTS: NccSettings = { seconds: 120, count: 6, off: [], used: [] };

const SECONDS = [60, 120, 180, 240, 300];
const THEME_IDS = new Set(NCC_THEMES.map((t) => t.id));

export function asNcc(v: unknown): NccSettings {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return { ...NCC_DEFAULTS, off: [], used: [] };
  const o = v as Record<string, unknown>;
  const seconds = typeof o.seconds === 'number' && SECONDS.includes(o.seconds) ? o.seconds : NCC_DEFAULTS.seconds;
  const count =
    typeof o.count === 'number' && Number.isInteger(o.count) && o.count >= 3 && o.count <= 10 ? o.count : NCC_DEFAULTS.count;
  const off = Array.isArray(o.off) ? o.off.filter((x): x is string => typeof x === 'string' && THEME_IDS.has(x)) : [];
  const used = Array.isArray(o.used)
    ? o.used.filter((x, i, a): x is string => typeof x === 'string' && NCC_LETTERS.includes(x) && a.indexOf(x) === i)
    : [];
  return { seconds, count, off, used };
}

export function availablePhrases(off: string[]): string[] {
  return NCC_THEMES.filter((t) => !off.includes(t.id)).flatMap((t) => t.phrases);
}

const pickIndex = (n: number, rng: () => number) => Math.min(n - 1, Math.floor(rng() * n));

/** Una lettera non ancora uscita; finito il giro si riparte, evitando l'ultima uscita. */
export function drawLetter(used: string[], rng: () => number = Math.random): { letter: string; used: string[] } {
  let pool = NCC_LETTERS.filter((l) => !used.includes(l));
  let base = used;
  if (pool.length === 0) {
    const last = used[used.length - 1];
    pool = NCC_LETTERS.filter((l) => l !== last);
    base = [];
  }
  const letter = pool[pickIndex(pool.length, rng)];
  return { letter, used: [...base, letter] };
}

/** Una classica a caso, poi count - 1 frasi diverse dai temi accesi. */
export function drawCategories(count: number, off: string[], rng: () => number = Math.random): string[] {
  const classic = NCC_CLASSICS[pickIndex(NCC_CLASSICS.length, rng)];
  const pool = availablePhrases(off);
  const out: string[] = [];
  while (out.length < count - 1 && pool.length > 0) out.push(pool.splice(pickIndex(pool.length, rng), 1)[0]);
  return [classic, ...out];
}
