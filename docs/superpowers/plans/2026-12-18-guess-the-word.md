# Guess the Word Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace Mimo, Disegno, Taboo and Telefono sulla fronte with one game, "Guess the Word". In it the players pick the modes (Mimo, Disegno, Taboo), and a six-face mode die picks the mode of each turn.

**Architecture:**
- The session game becomes `'guess' | 'intesa'`.
- A guess session stores its active `modes` in its settings, plus the `mode` of the current turn.
- Word picking, the turn buttons, the forbidden words and the card color all read that mode.
- The dictionary tag `g` keeps `mimo | disegno | taboo | intesa`; `fronte` is removed.
- Old saved data is converted when it is loaded, in `guards.ts`.

**Tech Stack:** Svelte 5 runes, TypeScript ~5.9, Vite 8, Vitest + @testing-library/svelte, @tabler/icons (raw SVG).

**Spec:** `docs/superpowers/specs/2026-12-05-funny-games-design.md` (base app) and `docs/superpowers/specs/2026-12-18-guess-the-word-design.md` (this change).

## Global Constraints

- All UI copy is in Italian. The game name is exactly `Guess the Word`.
- Modes are `mimo`, `disegno` and `taboo`, shown as `Mimo`, `Disegno` and `Taboo`.
- Die faces:
  - 3 modes: 2 faces each;
  - 2 modes: 2 faces each, plus 2 `choice` faces ("Scegli tu"), where the player picks one of the active modes;
  - 1 mode: no die.
- The die is rolled once per turn, on the handoff screen.
- One turn duration for every mode.
- Taboo keeps the `taboo` outcome ("Parola vietata", −1 by default, configurable) and shows the forbidden words. Mimo and Disegno show neither.
- Mode colors (accent / ink):
  - mimo `#fb923c` / `#431407`, icon `hand-stop`;
  - disegno `#38bdf8` / `#082f49`, icon `pencil`;
  - taboo `#f472b6` / `#500724`, icon `message-off`.
- Guess the Word tile: accent `#f87171`, ink `#450a0a`, icon `cards`.
- Intesa Vincente and 1-2-3 Contatto behave exactly as today. The standalone Dado screen stays.
- Telefono sulla fronte is removed everywhere, including its countdown in Handoff.
- No emoji in the UI. Icons are Tabler outline icons through `src/components/Icon.svelte`.
- Edit files with Write/Edit (UTF-8, LF). Never with PowerShell `Set-Content`.
- Commits end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. The git email stays the GitHub noreply one that is already configured.

## Review Focus

1. **An old saved game in progress** (mimo, disegno or taboo) must load as a Guess the Word game with that single mode. An old Telefono sulla fronte game is dropped without errors. Owner: Task 2.
2. **A selected mode with no words** under the current filters must block the start with a message naming the mode, not leave an empty turn. Owner: Task 3.
3. **A "Scegli tu" roll** must not start the turn until a mode is picked. Rolling twice must not change a mode already chosen. Owner: Task 4.
4. **Words must fit the mode:** in a Disegno turn every word drawn has `disegno` in `g`. Owner: Task 2.
5. **A reload mid-turn** keeps the turn's mode in the summary, and the next handoff asks for a new roll. Owner: Task 2 (session) and Task 4 (UI).

---

### Task 1: Modes and the mode die (pure logic)

**Files:**
- Create: `src/lib/games/modes.ts`
- Modify: `src/lib/types.ts` (add `Mode` only; do not touch `WordGame` yet)
- Test: `tests/lib/games/modes.test.ts`

**Interfaces:**
- Produces:
  - `type Mode = 'mimo' | 'disegno' | 'taboo'` in `types.ts`.
  - In `modes.ts`:
    - `interface ModeDef { id: Mode; name: string; outcomes: Outcome[]; showForbidden: boolean }`
    - `const MODES: Record<Mode, ModeDef>`
    - `const MODE_ORDER: Mode[] = ['mimo','disegno','taboo']`
    - `type Face = Mode | 'choice'`
    - `function dieFaces(modes: Mode[]): Face[] | null`
    - `function rollFace(faces: Face[], rng?: () => number): Face`

- [ ] **Step 1: Write the failing tests** in `tests/lib/games/modes.test.ts`:
  - `dieFaces(['mimo'])` → `null`; `dieFaces([])` → `null`.
  - `dieFaces(['taboo','mimo','disegno'])` → `['mimo','mimo','disegno','disegno','taboo','taboo']` (sorted by `MODE_ORDER`).
  - `dieFaces(['taboo','mimo'])` → `['mimo','mimo','taboo','taboo','choice','choice']`.
  - Duplicates are ignored: `dieFaces(['mimo','mimo'])` → `null`.
  - `rollFace(f, () => 0)` → `f[0]`; `rollFace(f, () => 0.9999)` → `f[5]`.
  - `MODES.taboo.outcomes` equals `['pass','taboo','correct']` and `showForbidden` is true. Mimo and disegno have `['pass','correct']` and false.
- [ ] **Step 2: Run** `npx vitest run tests/lib/games/modes.test.ts`. Expected: FAIL (module not found).
- [ ] **Step 3: Implement** `modes.ts` as described in Interfaces. `rollFace` uses `Math.min(n-1, Math.floor(rng()*n))`.
- [ ] **Step 4: Run** the same test. Expected: PASS. Then `npm test`: all green.
- [ ] **Step 5: Commit** `feat: modalità e dado delle modalità`.

### Task 2: Domain switch-over (types, data, session, store, migration)

**Files:**
- Modify:
  - `src/lib/types.ts`
  - `src/lib/games/registry.ts`
  - `src/lib/games/session.ts`
  - `src/lib/games/theme.ts`
  - `src/lib/words/picker.ts`
  - `src/lib/words/validate.ts`
  - `src/lib/store.svelte.ts`
  - `src/lib/guards.ts`
  - `src/components/Icon.svelte` (add `cards`, `question-mark`)
  - `src/data/words/*.json` (remove `"fronte"` from every `g`)
  - The screens, only as much as `npm run check` needs: `Home`, `Setup`, `Handoff`, `Turn`, `Summary`, `Packs`, `App.svelte`.
- Test:
  - `tests/lib/games/session.test.ts`
  - `tests/lib/words/*.test.ts`
  - `tests/lib/store-load.test.ts`
  - new `tests/lib/guards-migration.test.ts`
  - update `tests/screens/*` to the new games

**Interfaces:**
- Consumes: Task 1 (`Mode`, `MODES`).
- Produces:
  - Types:
    - `type WordTag = Mode | 'intesa'`
    - `type WordGame = 'guess' | 'intesa'`
    - `type GameId = WordGame | 'contatto'`
    - `WordEntry.g: WordTag[]`, `CustomPack.games: WordTag[]`
  - `GameSettings.modes?: Mode[]`: required and non-empty when `game === 'guess'`. `validateSetup` returns `'Scegli almeno una modalità'` otherwise.
  - `Session.mode: Mode | null`.
  - New functions in `session.ts`:
    - `fixedMode(s: GameSettings): Mode | null`: the only mode when `modes` has exactly one, else null.
    - `setMode(s: Session, m: Mode): Session`: only in phase `handoff`, only if `m` is in `settings.modes`, only while `s.mode` is null; otherwise it returns `s` unchanged.
    - `turnOutcomes(s: Session): Outcome[]` and `showsForbidden(s: Session): boolean`: from `MODES[s.mode]` for guess, from `GAMES.intesa` for intesa.
  - Changes to existing functions:
    - `newSession` and `nextTurn` set `mode: fixedMode(settings)` (null for intesa).
    - `beginTurn` returns `s` unchanged for a guess session whose `mode` is null.
  - `GAMES: Record<WordGame, GameDef>` with `guess` and `intesa` (intesa unchanged). For `guess`:
    - `name: 'Guess the Word'`
    - description `'Fai indovinare la parola alla tua squadra: il dado decide se mimarla, disegnarla o descriverla senza le parole vietate.'`
    - `mode: 'teams'`, `defaultSeconds: 60`
    - `outcomes: ['pass','taboo','correct']` (the union of the modes; a turn uses `turnOutcomes`)
    - `points: { correct: 1, taboo: -1, pass: 0 }`, `showForbidden: false`
  - `THEMES: Record<GameId | Mode, GameTheme>`: adds `guess` and the three modes with the values from Global Constraints; `fronte` is gone. `themeStyle(id: GameId | Mode | null | undefined)`.
  - `PoolFilter.game` is renamed to `tag: WordTag`. The forbidden-words check applies when `tag === 'taboo'`.
  - `drawWord()` draws with `tag = game === 'intesa' ? 'intesa' : session.mode`, and returns null when that is null.
  - Migration in `guards.ts`:
    - `asSession`:
      - an old mimo, disegno or taboo session becomes `game:'guess', modes:[old], mode: old`;
      - an old `fronte` session becomes null;
      - an intesa session without `mode` gets `mode: null`.
    - `asLastSettings`: keeps `intesa`. When there is no `guess` key, it builds `guess` from the first old key found in the order taboo, mimo, disegno, with `game:'guess', modes:['mimo','disegno','taboo']`. It drops `fronte`, `mimo`, `disegno` and `taboo`.
    - `asPacks`: maps `'fronte'` to `'mimo'`, removes duplicates and drops unknown tags.

- [ ] **Step 1: Write the failing tests.**
  - session:
    - `setMode` works only in handoff, only for an active mode, only once;
    - `beginTurn` with a null mode is a no-op for guess;
    - `nextTurn` resets `mode` to null with 2+ modes and keeps it with 1 mode;
    - `turnOutcomes` for a taboo turn is `['pass','taboo','correct']`, for mimo `['pass','correct']`;
    - `validateSetup` with `modes: []` returns `'Scegli almeno una modalità'`.
  - picker: `buildPool(all, { tag: 'disegno', ... })` returns only entries whose `g` includes `disegno`.
  - guards-migration: each migration rule above, one test each.
  - dictionary: no entry has `fronte` in `g`.
- [ ] **Step 2: Run** `npm test`. Expected: the new tests FAIL.
- [ ] **Step 3: Implement** the Interfaces.
  - Remove `fronte` from the JSON with a one-off Node script, then check that `validateDictionary` still passes.
  - Make the screens compile with the smallest change: Handoff loses the fronte countdown; Home lists `guess`, `intesa` and `contatto`; Setup defaults to `guess` and passes `modes: ['mimo','disegno','taboo']`; Packs lists the `WordTag`s with labels `Mimo`, `Disegno`, `Taboo`, `Intesa Vincente`.
  - The real UI for these screens comes in Tasks 3-5.
- [ ] **Step 4: Run** `npm test` and `npm run check`. Expected: all green, 0 errors.
- [ ] **Step 5: Commit** `feat: Guess the Word nel modello dati, rimosso Telefono sulla fronte`.

### Task 3: Setup — choosing the modes

**Files:**
- Modify: `src/screens/Setup.svelte`
- Test: `tests/screens/setup.test.ts`

**Interfaces:**
- Consumes: `MODES`, `MODE_ORDER`, `THEMES[mode]`, `GameSettings.modes`.

- [ ] **Step 1: Write the failing tests:**
  - a guess setup shows a "Modalità" section with three toggle chips, Mimo, Disegno and Taboo, each with its icon and all on by default (or as saved in `lastSettings.guess.modes`);
  - unticking all three shows `Scegli almeno una modalità` and disables Inizia;
  - with a pack that has only `mimo` words and categories limited to that pack, ticking Disegno shows `Nessuna parola per Disegno con questi filtri`;
  - "Punti per parola vietata" appears under Regole only when Taboo is on;
  - starting saves `modes` in the session settings.
- [ ] **Step 2: Run** `npx vitest run tests/screens/setup.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.**
  - The chips sit right below the hero, before "Squadre".
  - A chip that is on uses that mode's accent and ink colors.
  - `poolEmpty` becomes a per-mode check that reports the first empty mode by name.
  - The setup for intesa is unchanged.
- [ ] **Step 4: Run** `npm test` and `npm run check`. Expected: green.
- [ ] **Step 5: Commit** `feat: scelta delle modalità in Guess the Word`.

### Task 4: Handoff with the mode die; Turn and Summary follow the mode

**Files:**
- Create: `src/components/ModeDie.svelte`
- Modify: `src/screens/Handoff.svelte`, `src/screens/Turn.svelte`, `src/screens/Summary.svelte`, `src/App.svelte`
- Test: `tests/screens/game-flow.test.ts`, new `tests/screens/mode-die.test.ts`

**Interfaces:**
- Consumes: `dieFaces`, `rollFace`, `setMode`, `turnOutcomes`, `showsForbidden`, `themeStyle(mode)`.
- Produces: `ModeDie.svelte`, with props `{ modes: Mode[]; onpick: (m: Mode) => void }`.

**ModeDie behavior:**
- It shows one big die face: a rounded square in the neutral surface color, with the text "Tocca per tirare".
- A tap rolls it: 8 random faces 60 ms apart, then the result.
  - A mode face shows that mode's icon and name in its colors, then calls `onpick`.
  - A `choice` face shows "Scegli tu" with the `question-mark` icon, plus one button per active mode, each in its colors. A button calls `onpick`.
- Taps during the roll and after the pick are ignored.

**Handoff for guess:**
- With `session.mode === null`: name, ModeDie, then "Vai" only after a pick. `onpick` sets `app.session = setMode(...)`.
- With `session.mode` already set (a single mode, or after a reload): a card with the mode icon and name, then "Vai".

**Turn:**
- Buttons come from `turnOutcomes(session)`, forbidden words from `showsForbidden(session)`.
- `App.svelte` themes the game screens with `session.mode` when it is set, else with `settings.game`.

**Summary:**
- For guess, shows the mode name under the title, e.g. "Mimo".

- [ ] **Step 1: Write the failing tests.**
  - mode-die:
    - with `Math.random` mocked to 0, after the roll the mimo face is picked;
    - with 2 modes and `Math.random` mocked to 0.9, "Scegli tu" shows two buttons, and clicking Taboo calls `onpick('taboo')`;
    - a second tap after the pick does not call `onpick` again.
  - game-flow (rewrite the old mimo/taboo/fronte cases as guess):
    - a guess game with `modes:['taboo']` goes straight to "Vai", and the turn shows "Parola vietata −1" and the forbidden words;
    - with `modes:['mimo','taboo']` and Math.random → mimo, the turn has no "Parola vietata" button;
    - the summary shows "Mimo";
    - the next handoff shows the die again;
    - the intesa flow is unchanged.
- [ ] **Step 2: Run** `npx vitest run tests/screens`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npm test` and `npm run check`. Expected: green.
- [ ] **Step 5: Commit** `feat: dado delle modalità a inizio turno`.

### Task 5: Home, Packs and final check

**Files:**
- Modify: `src/screens/Home.svelte`, `src/screens/Packs.svelte`, `README.md` (game list)
- Test: `tests/screens/home.test.ts`, `tests/screens/packs.test.ts`

- [ ] **Step 1: Write the failing tests:**
  - Home shows `Guess the Word`, `Intesa Vincente`, `1-2-3 Contatto` and `Dado`, and does not show `Mimo` or `Telefono`;
  - clicking Guess the Word opens setup with `setupGame === 'guess'`;
  - the pack editor offers the four tags Mimo, Disegno, Taboo and Intesa Vincente, and a saved pack lists them by those names.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
  - Home layout: Guess the Word as a full-width tile (a taller one, with its icon and name), then Intesa and Contatto side by side, then Dado, then Pacchetti and Impostazioni.
  - Update the README game list.
- [ ] **Step 4: Verify:**
  - `npm test`, `npm run check`, `npm run build` and `npm run check:pwa` are all green;
  - at a mobile viewport in the preview browser, play one guess turn with 2 modes, including a "Scegli tu" roll, plus one intesa turn;
  - reset the viewport afterwards.
- [ ] **Step 5: Commit** `feat: Home con Guess the Word`. Push to `origin main` only after the user approves.
