# Paroliere Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A new "Paroliere" screen. It shows a covered 4×4 grid of letters, uncovers it on "Via", and runs a timer with an alarm at the end. It does not check words or keep points.

**Architecture:**
- A pure grid generator in `src/lib/paroliere.ts`.
- A self-contained screen `src/screens/Paroliere.svelte`, routed like Contatto.
- The screen reuses `lib/games/timer.ts` for the countdown and `lib/device.ts` for the alarm and wake lock.
- The chosen duration is saved in the store under the `paroliere` key.

**Tech Stack:** Svelte 5 runes, TypeScript ~5.9, Vitest + @testing-library/svelte, @tabler/icons.

**Spec:** `docs/superpowers/specs/2026-12-18-paroliere-design.md`

## Global Constraints

- Grid: 4×4 = 16 cells. The letters are A-Z without J, K, W, X and Y. Q is always the single cell "Qu".
- A grid is accepted only if it has 5 to 8 vowel cells (A, E, I, O, U; "Qu" is not a vowel) and no letter appears more than 2 times. Otherwise it is generated again.
- Durations: 1, 2, 3, 4 or 5 minutes; the default is 3. The choice is saved under the localStorage key `paroliere`, as `{ seconds: number }`.
- The grid is covered before "Via" and during a pause. It is visible while the timer runs and after time is up.
- When time is up: `buzz()` and `beep()`, then "Tempo scaduto". The wake lock is held only while the timer runs.
- No grid rotation.
- Tile: accent `#a78bfa`, ink `#2e1065`, icon `grid-4x4`, name "Paroliere".
- UI copy is in Italian. No emoji. Edit files with Write/Edit (UTF-8, LF). Commits end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **A screen lock or app switch mid-hand:** the timer is timestamp-based, so on return it shows the correct time or "Tempo scaduto". The alarm fires once. (Task 2)
2. **Leaving the screen while the timer runs** stops the interval and releases the wake lock: no alarm on the Home screen. (Task 2)
3. **A saved `paroliere` value that is corrupt or out of range** falls back to 3 minutes. (Task 2)
4. **Grid quality over many generations:** never J, K, W, X or Y, never a lone "Q", always 5-8 vowels. (Task 1)
5. **Double taps on Via or Nuova griglia** do not start two timers. (Task 2)

---

### Task 1: Grid generator

**Files:** Create `src/lib/paroliere.ts`; Test `tests/lib/paroliere.test.ts`

**Interfaces:**
- Produces:
  - `export const LETTER_WEIGHTS: Record<string, number>`: Italian frequencies, roughly E 11.8, A 11.7, I 11.3, O 9.8, N 6.9, L 6.5, R 6.4, T 5.6, S 5.0, C 4.5, D 3.7, P 3.1, U 3.0, M 2.5, V 2.1, G 1.6, H 1.5, F 1.0, B 0.9, Z 0.5, Q 0.5.
  - `export function generateGrid(rng?: () => number): string[]`: 16 cells; each is an uppercase letter, or "Qu".
  - `export function isGoodGrid(cells: string[]): boolean`: the acceptance rule from Global Constraints.

- [ ] **Step 1: Write the failing tests.**
  - `generateGrid()` returns 16 cells.
  - Over 500 generations: no cell is in J, K, W, X or Y; a cell starting with Q is exactly "Qu"; `isGoodGrid` holds.
  - `isGoodGrid` is false for 16 × "A", false with 4 vowels, and true for a valid hand-written grid.
  - Seeded determinism: the same `rng` sequence gives the same grid.
- [ ] **Step 2: Run** `npx vitest run tests/lib/paroliere.test.ts`. Expected: FAIL (module missing).
- [ ] **Step 3: Implement.** Draw by cumulative weight; loop until `isGoodGrid`.
- [ ] **Step 4: Run** the test, then `npm test`. Expected: PASS.
- [ ] **Step 5: Commit** `feat: generatore della griglia del Paroliere`.

### Task 2: Paroliere screen and routing

**Files:**
- Create `src/screens/Paroliere.svelte`.
- Modify:
  - `src/lib/store.svelte.ts`: `Screen` gets `'paroliere'`; `AppState.paroliere: { seconds: number }`, loaded with `asParoliere` and persisted under the key `paroliere`;
  - `src/lib/guards.ts`: `asParoliere(v)` returns `{ seconds }` only when seconds is in [60, 120, 180, 240, 300], else `{ seconds: 180 }`;
  - `src/App.svelte`: route;
  - `src/components/Icon.svelte`: add `grid-4x4`;
  - `src/lib/games/theme.ts`: `THEMES` keyed by a `TileId = GameId | 'paroliere'` (with `Mode`), adds `paroliere`.
- Test: `tests/screens/paroliere.test.ts`, `tests/lib/store-load.test.ts`

**Interfaces:**
- Consumes: `generateGrid` (Task 1), `startTimer`, `remainingMs`, `pause`, `resume`, `keepAwake`, `buzz`, `beep`, `primeAudio`.
- Screen states: `ready`, `running`, `paused`, `over`.
- Role names the tests use:
  - buttons "Via", "Pausa", "Riprendi", "Nuova griglia", "Indietro", and the durations "1 min" … "5 min";
  - the grid has role `grid` with the name "Griglia", and each cell has role `gridcell`;
  - while the grid is covered there are no gridcells; instead the text "Griglia coperta" is shown.

- [ ] **Step 1: Write the failing tests** (mock `device` as in `game-flow.test.ts`; use fake timers):
  - the screen opens covered with "3 min" selected; picking "2 min" and pressing Via shows 16 gridcells and the clock "2:00";
  - after 120 s: the text "Tempo scaduto", `buzz` and `beep` called once each, cells still visible;
  - Pausa covers the grid and Riprendi uncovers it; the time does not run while paused;
  - Nuova griglia in `over` gives a covered grid again and a different grid (mock `Math.random` sequences);
  - the chosen duration is saved: `app.paroliere.seconds === 120`;
  - "Indietro" while the timer runs: back to home, and advancing 10 min calls neither `buzz` nor `beep`;
  - store-load: a corrupt `paroliere` value gives `{ seconds: 180 }`.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
  - A 250 ms check plus a `visibilitychange` check, as in Turn.svelte.
  - The wake lock is taken on Via and released on pause, on over and on destroy.
  - Generate the grid on mount and on Nuova griglia.
  - Letters are sized so that 4 cells fill the width.
  - A covered grid uses the same block size with a neutral surface and the text "Griglia coperta".
- [ ] **Step 4: Run** `npm test` and `npm run check`. Expected: green.
- [ ] **Step 5: Commit** `feat: schermata Paroliere`.

### Task 3: Home tile and final check

**Files:** Modify `src/screens/Home.svelte`, `README.md`; Test `tests/screens/home.test.ts`

- [ ] **Step 1: Write the failing test.** Home shows "Paroliere"; clicking it sets `app.screen === 'paroliere'`.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
  - Layout under the hero: a 2-column grid with Intesa | Contatto, then Paroliere | Dado. Dado becomes a white square tile like the others.
  - Add Paroliere to the README game list.
- [ ] **Step 4: Verify:**
  - `npm test`, `npm run check`, `npm run build` and `npm run check:pwa` are all green;
  - at a mobile viewport, open Paroliere, press Via and check that the grid fits without scrolling;
  - reset the viewport.
- [ ] **Step 5: Commit** `feat: Paroliere in Home`. Merge and push only after the user approves.
