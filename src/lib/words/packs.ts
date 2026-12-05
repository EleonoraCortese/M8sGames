import type { CustomPack, WordEntry } from '../types';
import { normalizeKey } from '../normalize';

const LIST_MARKER = /^(?:[-*•]\s+|\d+[.)]\s+)/;

export function parsePackText(text: string): { w: string; t?: string[] }[] {
  const out: { w: string; t?: string[] }[] = [];
  const seen = new Set<string>();
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim().replace(LIST_MARKER, '').trim();
    if (!line) continue;
    const idx = line.indexOf(':');
    const w = (idx === -1 ? line : line.slice(0, idx)).trim();
    if (!w) continue;
    const key = normalizeKey(w);
    if (seen.has(key)) continue;
    seen.add(key);
    const t = idx === -1 ? [] : line.slice(idx + 1).split(',').map((s) => s.trim()).filter(Boolean);
    out.push(t.length ? { w, t } : { w });
  }
  return out;
}

export function packToEntries(p: CustomPack): WordEntry[] {
  return p.entries.map((e) => ({
    w: e.w,
    ...(e.t ? { t: e.t } : {}),
    d: 2,
    g: p.games,
    cat: p.id,
    custom: true,
  }));
}
