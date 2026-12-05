import type { CustomPack, WordEntry } from '../types';
import { normalizeKey } from '../normalize';

const LIST_MARKER = /^(?:[-*•]\s+|\d+[.)]\s+)/;

const WRAP = /^(?:\*+|_+)|(?:\*+|_+)$/g;

function clean(s: string): string {
  let r = s.trim().replace(WRAP, '').trim();
  r = r.replace(/^[“"«]+|[”"»]+$/g, '').trim();
  const m = /^(['‘])(.*)(['’])$/.exec(r);
  if (m) r = m[2].trim();
  return r.replace(WRAP, '').trim();
}

export function parsePackText(text: string): { w: string; t?: string[] }[] {
  const out: { w: string; t?: string[] }[] = [];
  const seen = new Set<string>();
  for (const raw of text.split(/\r?\n/)) {
    if (/^\s*#/.test(raw)) continue;
    const line = raw.trim().replace(LIST_MARKER, '').replace(/\*\*|__/g, '').trim();
    if (!line || /^[-*•_]+$/.test(line)) continue;
    const idx = line.indexOf(':');
    const w = clean(idx === -1 ? line : line.slice(0, idx));
    if (!w) continue;
    const key = normalizeKey(w);
    if (seen.has(key)) continue;
    seen.add(key);
    const t = idx === -1 ? [] : line.slice(idx + 1).split(',').map(clean).filter(Boolean);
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
