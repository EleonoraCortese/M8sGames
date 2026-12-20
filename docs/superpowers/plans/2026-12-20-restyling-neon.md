# Restyling Neon Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restyle every screen of M8s Games in the Neon (Acid Rain) style and apply the shared intuitiveness rules, without changing any game logic.

**Architecture:** Tokens first: new CSS variables and shared classes in `src/app.css`, the new neon palette in `src/lib/games/theme.ts` (plus `teamColor` and a `dado` tile), a timer-warning helper in `src/lib/games/timer.ts`, and a self-hosted display font. Then each screen's `<style>` block and markup are adapted to those tokens. Logic files are not touched except for the two new pure helpers.

**Tech Stack:** Svelte 5 (runes), TypeScript, Vite 8, vite-plugin-pwa (Workbox precache), Vitest + @testing-library/svelte, Tabler icons via `Icon.svelte`.

**Spec:** `docs/superpowers/specs/2026-12-20-restyling-neon-design.md`

## Global Constraints

- No game rule or flow changes; existing button labels stay (`✓ Indovinata`, `✗ Passa (n)`, `Parola vietata −1`, `Vai`, `Conferma`, `Prossimo turno`, …). One new text only: Handoff «Gli altri non guardano lo schermo».
- Palette tokens: `--bg #05050a`, `--surface #0e0e16`, `--surface-2 #1a1a24`, `--line #26263a`, `--muted #9a9aae`, `--good #39ff14`, `--bad #ff3b3b`, `--warn #ffe600`, `--cyan #00e5ff`; inks `--good-ink #0b3d00`, `--bad-ink #3d0000`, `--warn-ink #3d3700`.
- THEMES accent/ink exactly as the spec table: guess `#ff2bd6/#3d0033`, mimo `#ff8a00/#3d1d00`, disegno `#00e5ff/#00323a`, taboo `#ff4f8b/#40001a`, intesa `#39ff14/#0b3d00`, contatto `#ffe600/#3d3700`, paroliere `#00e5ff/#00323a`, ncc `#b026ff/#f5e6ff`, dado `#ff8a00/#3d1d00` (icon `dice`). Any ink failing 4.5:1 is adjusted (darker, or lighter for ncc) and ledgered.
- Team colors by index, cycling: `#00e5ff, #39ff14, #ff2bd6, #ffe600, #ff8a00, #b026ff`.
- Glow only on: screen title, primary button, timer, game frame (word / letter / grid cell / dice), "on" chips, Home tiles. Defined once (`--glow` / `.glow`).
- Display font: Chakra Petch 700, latin subset, self-hosted via `@fontsource/chakra-petch`; fallback `ui-monospace, monospace`; `woff2` added to Workbox `globPatterns`. Body text stays `system-ui`. Titles and buttons uppercase; the turn word keeps its own case.
- Primary button: one per screen, full width, min-height 64px, bottom of the action area, filled in the game colour with glow. Exceptions: Turn → `✓ Indovinata` (green), NCC running → `Stop!` (red).
- Timer warning: yellow when remaining ≤ min(10 s, 15% of duration) and > 0 — Turn, Paroliere, NCC.
- Manifest `theme_color` and `background_color` = `#05050a`.
- All 335 existing tests and `npm run check` stay green; tests that pin old styling text are updated only where this plan says.
- Line endings LF; commits end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Work on branch `restyling-neon`.

## Review Focus

1. Readability of the turn word and of NCC categories at arm's length: fitFontSize still works with the new font (wider glyphs may shrink words more) — Turn word must not overflow its frame.
2. Offline: after build, the font file is in the precache manifest (`dist/sw.js` lists a `.woff2`) and no request goes to a font CDN.
3. Contrast: every filled surface (tiles, primary buttons, on-chips, danger) uses its ink and passes 4.5:1; NCC is the only light-ink case.
4. Timer colour at the boundary: exactly at threshold it is yellow, at 0 / paused / not started it is not stuck yellow incorrectly (Paroliere "Tempo scaduto" keeps its own style).
5. Many teams (6+): team colours cycle and do not crash on index ≥ 6; long team names still wrap in Handoff and Standings.

---

### Task 1: Tokens, palette, font, helpers

**Files:**
- Modify: `src/app.css`, `src/lib/games/theme.ts`, `src/lib/games/timer.ts`, `vite.config.ts`, `package.json` (dependency), `src/main.ts` (font import)
- Test: `tests/lib/theme.test.ts` (new), `tests/lib/games/timer.test.ts` (add to existing timer test file if present under `tests/lib/games/`, otherwise create it)

**Interfaces:**
- Produces: `THEMES` with `TileId = GameId | Mode | 'paroliere' | 'ncc' | 'dado'`; `TEAM_COLORS: readonly string[]`; `teamColor(i: number): string`; `isWarning(ms: number, totalMs: number): boolean` in `timer.ts`.
- Produces CSS (app.css): variables listed in Global Constraints plus `--font-display`, `--glow` (uses `--accent`); classes `.glow`, `.btn.primary` (accent fill, accent-ink, glow, display font, uppercase), `.btn.outline` (transparent, 2px border in `--accent`), `.btn.danger` (`--bad` / `--bad-ink`), `.btn.good` (`--good` / `--good-ink`), `.title` (display font, uppercase, accent colour, glow), `.chip` / `.chip.on` and `button.on` (outline vs filled+glow), `.back` (grey, top-left), `.warn` (colour `--warn` + glow in warn).

- [ ] **Step 1: Write failing tests**

```ts
// tests/lib/theme.test.ts
import { describe, it, expect } from 'vitest';
import { THEMES, teamColor, TEAM_COLORS } from '../../src/lib/games/theme';
function lum(hex: string) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
describe('neon theme', () => {
  it.each(Object.entries(THEMES))('%s ink is readable on its accent', (_id, t) => expect(ratio(t.accent, t.ink)).toBeGreaterThanOrEqual(4.5));
  it('has the dado tile', () => expect(THEMES.dado.icon).toBe('dice'));
  it('uses the spec accents', () => {
    expect(THEMES.guess.accent).toBe('#ff2bd6'); expect(THEMES.ncc.accent).toBe('#b026ff'); expect(THEMES.contatto.accent).toBe('#ffe600');
  });
  it('cycles team colours', () => {
    expect(TEAM_COLORS).toEqual(['#00e5ff', '#39ff14', '#ff2bd6', '#ffe600', '#ff8a00', '#b026ff']);
    expect(teamColor(0)).toBe('#00e5ff'); expect(teamColor(6)).toBe('#00e5ff'); expect(teamColor(8)).toBe('#ff2bd6');
  });
});
```

```ts
// timer test additions
describe('isWarning', () => {
  it('turns on at 10 s for long timers', () => { expect(isWarning(10_000, 60_000)).toBe(true); expect(isWarning(10_001, 60_000)).toBe(false); });
  it('uses 15% for short timers', () => { expect(isWarning(3_000, 20_000)).toBe(true); expect(isWarning(3_001, 20_000)).toBe(false); });
  it('is off at zero', () => expect(isWarning(0, 60_000)).toBe(false));
});
```

- [ ] **Step 2: Run** `npx vitest run tests/lib/theme.test.ts tests/lib/games` — Expected: FAIL (`teamColor` / `isWarning` not exported, accents differ).
- [ ] **Step 3: Implement** the palette, `TEAM_COLORS`, `teamColor(i) = TEAM_COLORS[i % TEAM_COLORS.length]`, `isWarning(ms, totalMs) = ms > 0 && ms <= Math.min(10_000, totalMs * 0.15)`. Adjust any ink that fails the contrast test and ledger it.
- [ ] **Step 4: Implement** CSS tokens and shared classes in `app.css` (`:root` background `--bg`; `body` background too). `npm i -D @fontsource/chakra-petch`; import `@fontsource/chakra-petch/latin-700.css` in `src/main.ts`; `--font-display: 'Chakra Petch', ui-monospace, monospace`. In `vite.config.ts` add `woff2` to `globPatterns` and set both manifest colours to `#05050a`; update `index.html` `<meta name="theme-color">` if present.
- [ ] **Step 5: Run** `npm test` and `npm run check` — Expected: all pass, 0 errors. Run `npm run build` then `grep -c woff2 dist/sw.js` — Expected: ≥1.
- [ ] **Step 6: Commit** `feat: palette neon, carattere Chakra Petch e classi condivise`

### Task 2: Home

**Files:** Modify `src/screens/Home.svelte`; Test `tests/screens/home.test.ts`

**Interfaces:** Consumes `THEMES` (incl. `dado`), shared classes from Task 1.

- [ ] **Step 1: Failing test** — add to home.test.ts:

```ts
it('explains every game on its tile', () => {
  render(Home);
  const lines: [RegExp, RegExp][] = [
    [/Guess the Word/, /Mimo · Disegno · Taboo.*4\+/], [/Intesa Vincente/, /una parola per volta.*4\+/],
    [/1-2-3 Contatto/, /parola segreta del custode.*3\+/], [/Paroliere/, /parole nella griglia.*2\+/],
    [/Nomi Cose Città/, /tante categorie.*2\+/], [/Dado/, /Uno o due dadi/],
  ];
  for (const [name, line] of lines) expect(screen.getByRole('button', { name }).textContent).toMatch(line);
});
```

Before writing it, check the minimum players each Setup really needs (`validateSetup`: 2 participants; teams games ⇒ 4 people); if Contatto's real minimum differs, use it and ledger.
- [ ] **Step 2: Run** `npx vitest run tests/screens/home.test.ts` — Expected: FAIL on the new test.
- [ ] **Step 3: Implement** the spec's Home: kicker `M8s Inc.` in `--cyan`; title as two lines "M8S" (`--good`) and "GAMES" (`#ff2bd6`, italic) with glow — keep the accessible text "M8s Games" (e.g. `aria-label` on the h1) so nothing depending on it breaks; Riprendi as `.btn.primary` with `--accent: var(--good)`; tiles outlined (2px accent border, glow, transparent fill, icon and name in accent/white, line + players in `--muted`); Dado tile uses `themeStyle('dado')`; Pacchetti/Impostazioni grey. Tile text: lines and players from the spec table; Guess keeps «Mimo · Disegno · Taboo».
- [ ] **Step 4: Run** `npx vitest run tests/screens/home.test.ts` — Expected: PASS.
- [ ] **Step 5: Commit** `feat: Home neon con la spiegazione di ogni gioco`

### Task 3: Game flow — Setup, Handoff, Turn, Summary, Standings, ExitGame, ModeDie

**Files:** Modify `src/screens/Setup.svelte`, `Handoff.svelte`, `Turn.svelte`, `Summary.svelte`, `Standings.svelte`, `src/screens/game/ExitGame.svelte`, `src/components/ModeDie.svelte`; Test `tests/screens/game-flow.test.ts`

**Interfaces:** Consumes `teamColor`, `isWarning`, shared classes.

- [ ] **Step 1: Failing tests** (game-flow.test.ts, using its existing session helpers):
  - `handoff tells the others not to look`: Handoff shows text `Gli altri non guardano lo schermo`.
  - `turn clock turns yellow near the end`: with `seconds: 60`, advance fake time to 50 s remaining → `getByLabelText('Tempo rimasto')` has no class `warn`; advance to 9 s remaining → has class `warn`.
  - `standings says the target when playing to a score`: `end: {type:'score', value: 15}` → text `Si vince a 15 punti`; with `end: {type:'rounds', value: 3}` → `queryByText(/Si vince a/)` is null.
  - `standings colours each team by its position`: the row of participant index 1 has inline style containing `#39ff14` (via `--team`).
- [ ] **Step 2: Run** `npx vitest run tests/screens/game-flow.test.ts` — Expected: the 4 new tests FAIL.
- [ ] **Step 3: Implement:**
  - Setup: `.title`, section labels small uppercase grey, chips with `.on` glow when checked, participant rows with a dot in `teamColor(i)`, `Inizia` as `.btn.primary`.
  - Handoff: icon `device-mobile-share` (add to Icon if missing), small "Passa il telefono a" and the name big in `teamColor(turnIndex % n)` with glow, the new hint line in `--muted`, `Vai` primary.
  - Turn: header name in team colour; clock in display font, class `warn` when `isWarning(ms, settings.seconds*1000)`; thin bar under the clock (width = ms / total); word frame outlined in accent with glow (no longer filled; word in white); forbidden words normal font; `correct` = `.btn.good` taller (min-height 84px), `pass` = outline in `--bad`, `taboo` = `.btn.danger`.
  - Summary: ✓ rows `--good`, ✗/taboo `--bad`, pass muted, late in `--warn`; total in display font, `--good` if ≥0 else `--bad`; Conferma primary.
  - Standings: rank rows with `--team: teamColor(originalIndex)` inline, a bar proportional to score/top (top 0 ⇒ empty bars), leader row framed in `--warn` with `crown` icon; `Si vince a N punti` when `end.type === 'score'`; buttons unchanged, primary styled.
  - ExitGame and ModeDie: new tokens only (danger → `.btn.danger`).
- [ ] **Step 4: Run** `npm test` — Expected: all pass. `npm run check` — 0 errors.
- [ ] **Step 5: Commit** `feat: partita in stile neon (preparazione, turno, riepilogo, classifica)`

### Task 4: Paroliere, Nomi Cose Città, Dado, Contatto

**Files:** Modify `src/screens/Paroliere.svelte`, `Ncc.svelte`, `Dado.svelte`, `Contatto.svelte`; Test `tests/screens/paroliere.test.ts`, `tests/screens/ncc.test.ts`

- [ ] **Step 1: Failing tests:**
  - Paroliere `clock turns yellow near the end`: start a 1-minute round, advance to 9 s remaining → the clock element (`.clock`, found via its text) has class `warn`; at 30 s it does not.
  - NCC `clock turns yellow near the end`: same with the minimum duration, threshold = min(10 s, 15%).
- [ ] **Step 2: Run** the two files — Expected: new tests FAIL.
- [ ] **Step 3: Implement:**
  - Paroliere: `.title`; clock in display font with glow in `--cyan` and `warn` class; grid cells outlined with light glow, letters in display font; existing buttons follow the primary/outline rule.
  - NCC: letter in a big glowing square; timer beside it with `warn`; categories as a numbered list in body font; `Stop!` = `.btn.danger` primary, Pausa outline; setup chips (minutes, themes) use `.on`.
  - Dado: 1/2 dice as chips; dice outlined, pips in accent with glow; total big; `Lancia` primary; `themeStyle('dado')` on main.
  - Contatto: yellow theme; revealed letters in framed glowing boxes; same flow and labels.
- [ ] **Step 4: Run** `npm test` and `npm run check` — Expected: green.
- [ ] **Step 5: Commit** `feat: Paroliere, Nomi Cose Città, Dado e Contatto in stile neon`

### Task 5: Packs, Settings, and browser check

**Files:** Modify `src/screens/Packs.svelte`, `Settings.svelte`

- [ ] **Step 1:** Restyle with neutral tokens (grey + `--cyan`, minimal glow), `.back` for Indietro, confirmations with `.ask` + `.btn.danger`. No new tests (pure styling); `npm test` must stay green.
- [ ] **Step 2: Browser check** with `.claude/launch.json` "preview" after `npm run build`: unregister service worker, clear caches, viewport 375×812. Screenshot Home, Setup, Handoff, Turn (and at ≤10 s), Summary, Standings, Paroliere, NCC, Dado, Contatto, Packs, Settings. Check: no console errors; the turn word fits for a long word; font loads with network offline after first load (DevTools network request list shows the woff2 served from the app origin).
- [ ] **Step 3:** Reset viewport to desktop. `npm test`, `npm run check`, `npm run build` — all green.
- [ ] **Step 4: Commit** `feat: Pacchetti e Impostazioni in stile neon`
