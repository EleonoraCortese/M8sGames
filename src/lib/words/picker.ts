import type { Difficulty, WordEntry, WordTag } from '../types';
import { normalizeKey } from '../normalize';

export interface PoolFilter {
  tag: WordTag; // modalità (guess) o 'intesa'
  difficulties: Difficulty[]; // non si applica alle voci custom
  categories: string[]; // id categorie base attive + id pacchetti attivi
  reported: Set<string>; // chiavi normalizzate escluse per sempre
}

export type History = Record<string, number>; // chiave normalizzata → timestamp ultima uscita

export function buildPool(all: WordEntry[], f: PoolFilter): WordEntry[] {
  const seen = new Set<string>();
  const out: WordEntry[] = [];
  for (const e of all) {
    if (!e.g.includes(f.tag)) continue;
    if (!f.categories.includes(e.cat)) continue;
    if (!e.custom && !f.difficulties.includes(e.d)) continue;
    if (f.tag === 'taboo' && !(e.t && e.t.length >= 1)) continue;
    const key = normalizeKey(e.w);
    if (f.reported.has(key) || seen.has(key)) continue;
    seen.add(key);
    out.push(e);
  }
  return out;
}

function randomIndex(n: number, rng: () => number): number {
  return Math.min(n - 1, Math.floor(rng() * n));
}

export function pickWord(
  pool: WordEntry[],
  history: History,
  now: number,
  rng: () => number = Math.random,
): WordEntry | null {
  void now;
  if (pool.length === 0) return null;
  const fresh = pool.filter((e) => history[normalizeKey(e.w)] === undefined);
  if (fresh.length > 0) return fresh[randomIndex(fresh.length, rng)];
  const sorted = [...pool].sort(
    (a, b) => history[normalizeKey(a.w)] - history[normalizeKey(b.w)],
  );
  const n = Math.max(1, Math.ceil(pool.length * 0.1));
  return sorted[randomIndex(n, rng)];
}
