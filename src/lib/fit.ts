export interface FitOptions {
  minRem?: number; // smallest size returned (default 1)
  rootPx?: number; // px per rem (default 20, see app.css)
  charEm?: number; // average glyph width of a bold letter, in em (default 0.65, slightly generous)
}

/**
 * Font size (rem) at which the longest whitespace-separated token of `text` fits on one line
 * of a `containerPx`-wide box, capped at `maxRem`. Lets words shrink instead of breaking mid-word;
 * multi-word entries may still wrap between words. Returns `maxRem` when the box is unmeasured.
 */
export function fitFontSize(text: string, maxRem: number, containerPx: number, opts: FitOptions = {}): number {
  const { minRem = 1, rootPx = 20, charEm = 0.65 } = opts;
  if (!(containerPx > 0)) return maxRem;
  const longest = Math.max(1, ...text.normalize('NFC').split(/\s+/u).map((t) => [...t].length));
  const rem = containerPx / (longest * charEm * rootPx);
  return Math.max(minRem, Math.min(maxRem, Math.floor(rem * 100) / 100));
}
