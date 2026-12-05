# Funny Games — piano di implementazione

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Una web app installabile (PWA), offline, in italiano, per giocare con un solo telefono a Mimo, Disegno, Taboo, Intesa Vincente, Telefono sulla fronte (con generatore di parole, timer e segnapunti) e 1-2-3 Contatto (solo lettere cliccabili).

**Architecture:** Sito statico senza backend. Tutta la logica (scelta parole, storico, regole di punteggio, macchina a stati della partita, timer, parsing pacchetti) sta in moduli TypeScript puri e testati in `src/lib/`; i componenti Svelte in `src/screens/` li usano soltanto. Lo stato persistente sta in `localStorage`. Il dizionario è un insieme di file JSON per categoria in `src/data/words/`, validati da un test.

**Tech Stack:** Vite, Svelte 5 (runes), TypeScript, Vitest + @testing-library/svelte + jsdom, vite-plugin-pwa, GitHub Pages via GitHub Actions.

**Spec:** `docs/superpowers/specs/2026-12-05-funny-games-design.md`

## Global Constraints

- Tutta l'interfaccia è in italiano.
- Nessuna chiamata di rete durante l'uso: dopo il primo caricamento l'app funziona offline.
- Target: Android Chrome; iPhone Safari "per quanto possibile" (nessuna API che rompa Safari: Wake Lock e `navigator.vibrate` sempre dietro feature-detect).
- Uso in verticale, testo grande, pulsanti grandi (altezza minima 64px per i pulsanti di gioco, parola del turno almeno 40px), buon contrasto, tema scuro.
- Telefono sulla fronte: **nessun uso di sensori di orientamento**, solo pulsanti.
- 1-2-3 Contatto: niente punti, niente timer, niente dizionario.
- Il dizionario non contiene articoli, preposizioni, congiunzioni né duplicati; parole vietate di Taboo: 4-5 per voce.
- Difficoltà 1, 2, 3; solo la 3 mostra ★.
- Storico parole unico per tutti i giochi, indicizzato per parola normalizzata.
- Nessuna censura (pubblico giovani adulti).

## Review Focus

1. **App chiusa o ricaricata a metà turno** → riaprendo c'è "Riprendi partita"; il turno interrotto va al riepilogo con le parole viste fino a quel momento, nessun punto perso. Test in Task 4 (`resumeAfterReload`).
2. **Parole esaurite** (pacchetto piccolo, filtri stretti) → si ripescano le meno recenti, mai schermata vuota; se il pool è vuoto del tutto, il pulsante "Inizia" è disabilitato con un messaggio. Test in Task 2 (`recycles least recently used`) e Task 6 (`start disabled when pool empty`).
3. **Impostazioni non valide** (meno di 2 squadre, Fronte con meno di 2 giocatori, nomi vuoti o duplicati) → "Inizia" disabilitato. Test in Task 4 (`validateSetup`).
4. **Schermo bloccato o app in background durante il turno** → il timer si basa su timestamp, al ritorno mostra il tempo giusto e se è scaduto chiude il turno con l'avviso. Test in Task 4 (`timer uses timestamps`).
5. **Parole di Contatto con spazi, apostrofi, accenti** ("all'improvviso", "perché", "il malessere") → spazi e punteggiatura visibili ma non cliccabili, lettere accentate cliccabili. Test in Task 8.

---

## Struttura dei file

```
index.html
vite.config.ts            # base './', plugin svelte + PWA
vitest.config.ts
public/icon.svg           # icona sorgente; PNG 192/512 generati
src/main.ts
src/App.svelte            # sceglie lo schermo in base allo stato
src/app.css               # tema scuro, tipografia grande
src/lib/types.ts          # tipi condivisi (GameId, WordEntry, ...)
src/lib/normalize.ts      # normalizzazione chiavi parola
src/lib/words/dictionary.ts   # carica e unisce i JSON del dizionario
src/lib/words/validate.ts     # regole di validazione dizionario
src/lib/words/picker.ts       # filtro pool + scelta con anti-ripetizione
src/lib/words/packs.ts        # parsing pacchetti incollati
src/lib/storage.ts            # load/save tipizzati su localStorage
src/lib/games/registry.ts     # definizioni dei giochi
src/lib/games/session.ts      # macchina a stati partita + punteggi
src/lib/games/timer.ts        # calcolo tempo residuo da timestamp
src/lib/games/contatto.ts     # stato lettere di 1-2-3 Contatto
src/lib/device.ts             # wake lock, vibrazione, beep
src/lib/store.svelte.ts       # stato globale reattivo + persistenza
src/screens/Home.svelte
src/screens/Setup.svelte
src/screens/Handoff.svelte
src/screens/Turn.svelte
src/screens/Summary.svelte
src/screens/Standings.svelte
src/screens/Contatto.svelte
src/screens/Packs.svelte
src/screens/Settings.svelte
src/data/words/*.json         # una categoria per file
tests/...                     # specchio di src/lib e src/screens
.github/workflows/deploy.yml
```

## Tipi condivisi (definiti in Task 1, usati ovunque)

```ts
// src/lib/types.ts
export type WordGame = 'mimo' | 'disegno' | 'taboo' | 'intesa' | 'fronte';
export type GameId = WordGame | 'contatto';
export type Difficulty = 1 | 2 | 3;

export interface WordEntry {
  w: string;              // testo mostrato
  d: Difficulty;
  g: WordGame[];          // giochi adatti
  t?: string[];           // parole vietate (obbligatorie, 4-5, se g include 'taboo')
  cat: string;            // id categoria (da file o pacchetto)
  custom?: boolean;       // true se da pacchetto personalizzato
}

export interface CategoryFile {   // forma di ogni src/data/words/<id>.json
  id: string;             // es. "animali", "skate", "gergo"
  name: string;           // es. "Animali", "Skateboard"
  words: Omit<WordEntry, 'cat' | 'custom'>[];
}

export interface CustomPack {
  id: string; name: string; games: WordGame[];
  entries: { w: string; t?: string[] }[];
}

export type Outcome = 'correct' | 'pass' | 'taboo';
export interface ContattoState { word: string | null; found: boolean[]; } // found ha la lunghezza di [...word]
```

---

### Task 1: Progetto, tipi, normalizzazione

**Files:**
- Create: `package.json`, `vite.config.ts`, `vitest.config.ts`, `tsconfig.json`, `index.html`, `src/main.ts`, `src/App.svelte` (placeholder "Funny Games"), `src/app.css`, `src/lib/types.ts`, `src/lib/normalize.ts`, `.gitignore`
- Test: `tests/lib/normalize.test.ts`

**Interfaces:**
- Produces: i tipi sopra; `normalizeKey(s: string): string` — minuscolo, trim, spazi multipli → uno, rimuove accenti (NFD + strip diacritics), apostrofi tipografici → `'`.

- [ ] **Step 1:** `git init` nella cartella del progetto; scaffold con `npm create vite@latest . -- --template svelte-ts`; aggiungi `vitest`, `jsdom`, `@testing-library/svelte`, `vite-plugin-pwa` come devDependencies. In `vite.config.ts` metti `base: './'`. Script npm: `dev`, `build`, `test` (`vitest run`).
- [ ] **Step 2: test che fallisce** in `tests/lib/normalize.test.ts`:
  ```ts
  expect(normalizeKey('  Perché ')).toBe('perche');
  expect(normalizeKey('Il   Malessere')).toBe('il malessere');
  expect(normalizeKey('all’improvviso')).toBe("all'improvviso");
  ```
- [ ] **Step 3:** `npx vitest run tests/lib/normalize.test.ts` → FAIL (modulo mancante).
- [ ] **Step 4:** implementa `normalizeKey` in `src/lib/normalize.ts`.
- [ ] **Step 5:** `npm test` → PASS; `npm run build` → build senza errori.
- [ ] **Step 6:** commit `chore: scaffold PWA project with shared types`.

### Task 2: Scelta parole con anti-ripetizione

**Files:**
- Create: `src/lib/words/picker.ts`
- Test: `tests/lib/words/picker.test.ts`

**Interfaces:**
- Consumes: `WordEntry`, `WordGame`, `Difficulty`, `normalizeKey`.
- Produces:
  ```ts
  export interface PoolFilter {
    game: WordGame;
    difficulties: Difficulty[];     // non si applica alle voci custom
    categories: string[];           // id categorie base attive + id pacchetti attivi
    reported: Set<string>;          // chiavi normalizzate escluse per sempre
  }
  export type History = Record<string, number>; // chiave normalizzata → timestamp ultima uscita
  export function buildPool(all: WordEntry[], f: PoolFilter): WordEntry[];
  export function pickWord(pool: WordEntry[], history: History, now: number, rng?: () => number): WordEntry | null;
  ```
- Regole di `buildPool`: voce inclusa se `g` contiene `f.game`, `cat` è in `f.categories`, chiave non in `reported`, difficoltà ammessa (o `custom`); per `game === 'taboo'` serve anche `t` con almeno 1 elemento. Deduplica per chiave normalizzata.
- Regole di `pickWord`: `null` se il pool è vuoto; altrimenti sceglie a caso tra le voci mai uscite; se tutte sono uscite, sceglie a caso tra le voci col timestamp più vecchio (il 10% più vecchio del pool, minimo 1). Non modifica `history`: il chiamante registra l'uscita.

- [ ] **Step 1: test che falliscono:**
  - `filters by game, category, difficulty` — una voce `mimo` d=3 esclusa con `difficulties:[1,2]`; voce custom d=3 inclusa.
  - `taboo requires forbidden words` — voce `taboo` senza `t` esclusa.
  - `excludes reported words` (confronto per chiave normalizzata: `reported` ha `'perche'`, voce `'Perché'` esclusa).
  - `prefers never-seen words` — pool di 3, 2 nello storico → esce sempre la terza (prova con 20 rng diversi).
  - `recycles least recently used` — tutte nello storico con timestamp 1,2,3…10 → esce quella col timestamp 1.
  - `returns null on empty pool`.
- [ ] **Step 2:** `npx vitest run tests/lib/words/picker.test.ts` → FAIL.
- [ ] **Step 3:** implementa `buildPool` e `pickWord`.
- [ ] **Step 4:** stesso comando → PASS.
- [ ] **Step 5:** commit `feat: word pool filtering and anti-repeat picker`.

### Task 3: Pacchetti personalizzati e persistenza

**Files:**
- Create: `src/lib/words/packs.ts`, `src/lib/storage.ts`
- Test: `tests/lib/words/packs.test.ts`, `tests/lib/storage.test.ts`

**Interfaces:**
- Produces:
  ```ts
  // packs.ts
  export function parsePackText(text: string): { w: string; t?: string[] }[];
  export function packToEntries(p: CustomPack): WordEntry[]; // d=2, custom=true, cat=p.id, g=p.games
  // storage.ts — chiavi con prefisso 'fg:v1:'
  export function load<T>(key: StorageKey, fallback: T): T;   // JSON malformato → fallback
  export function save<T>(key: StorageKey, value: T): void;
  export type StorageKey = 'settings' | 'history' | 'reported' | 'packs' | 'session' | 'contatto';
  ```
- Formato incollato: una voce per riga; `parola` oppure `parola: vietata1, vietata2, ...`. Ignora righe vuote, trim, gestisce `\r\n`, rimuove elenchi puntati/numerati iniziali (`- `, `* `, `1. `, `1) `) tipici dell'output di Gemini, deduplica per chiave normalizzata (tiene la prima).

- [ ] **Step 1: test che falliscono** (`packs.test.ts`):
  ```ts
  expect(parsePackText('Ollie\r\n\n- Kickflip: tavola, girare, piede, salto\n2. ollie'))
    .toEqual([{ w: 'Ollie' }, { w: 'Kickflip', t: ['tavola','girare','piede','salto'] }]);
  ```
  e `packToEntries` restituisce `d:2, custom:true, cat:<id pack>`.
  `storage.test.ts`: `save('history', {a:1})` poi `load('history', {})` → `{a:1}`; valore corrotto in `localStorage['fg:v1:history']` → fallback.
- [ ] **Step 2:** `npx vitest run tests/lib/words tests/lib/storage.test.ts` → FAIL.
- [ ] **Step 3:** implementa.
- [ ] **Step 4:** stesso comando → PASS.
- [ ] **Step 5:** commit `feat: custom pack parsing and local storage`.

### Task 4: Giochi, partita, punteggi, timer

**Files:**
- Create: `src/lib/games/registry.ts`, `src/lib/games/session.ts`, `src/lib/games/timer.ts`
- Test: `tests/lib/games/session.test.ts`, `tests/lib/games/timer.test.ts`

**Interfaces:**
- Produces:
  ```ts
  // registry.ts
  export interface GameDef {
    id: WordGame; name: string; description: string;
    mode: 'teams' | 'players';
    defaultSeconds: number;
    outcomes: Outcome[];                 // pulsanti mostrati nel turno
    points: Record<Outcome, number>;     // default
    maxPasses?: number;                  // default, solo intesa
    showForbidden: boolean;
  }
  export const GAMES: Record<WordGame, GameDef>;
  ```
  Valori: `mimo`/`disegno` teams, 60s, outcomes `['pass','correct']`, punti correct 1, pass 0. `taboo` teams, 60s, outcomes `['pass','taboo','correct']`, correct 1, taboo −1, pass 0, `showForbidden: true`. `intesa` teams, 90s, `['pass','correct']`, `maxPasses: 3`. `fronte` players, 60s, `['pass','correct']`. (`contatto` non è nel registro: ha il suo schermo.)
  ```ts
  // timer.ts
  export interface TimerState { endAt: number | null; pausedRemainingMs: number | null; }
  export function startTimer(now: number, seconds: number): TimerState;
  export function remainingMs(t: TimerState, now: number): number;   // mai negativo
  export function pause(t: TimerState, now: number): TimerState;
  export function resume(t: TimerState, now: number): TimerState;
  // session.ts
  export interface GameSettings {
    game: WordGame; participants: string[];      // squadre o giocatori
    seconds: number; difficulties: Difficulty[]; categories: string[];
    points: Record<Outcome, number>; maxPasses?: number;
    end: { type: 'score' | 'rounds'; value: number };   // default score 15
  }
  export interface TurnEntry { word: WordEntry; outcome: Outcome; }
  export type Phase = 'handoff' | 'turn' | 'summary' | 'standings' | 'finished';
  export interface Session {
    settings: GameSettings; phase: Phase;
    turnIndex: number;                 // il partecipante di turno è participants[turnIndex % n]
    scores: number[]; turn: TurnEntry[]; current: WordEntry | null;
    timer: TimerState | null;
  }
  export function validateSetup(s: GameSettings): string | null;   // messaggio d'errore in italiano o null
  export function newSession(s: GameSettings): Session;            // phase 'handoff'
  export function beginTurn(s: Session, now: number, first: WordEntry | null): Session;
  export function recordOutcome(s: Session, o: Outcome, next: WordEntry | null): Session;
  export function endTurn(s: Session): Session;                    // → 'summary'
  export function editOutcome(s: Session, index: number, o: Outcome): Session;
  export function confirmSummary(s: Session): Session;             // somma punti, → 'standings' o 'finished'
  export function nextTurn(s: Session): Session;                   // → 'handoff', turnIndex+1
  export function resumeAfterReload(s: Session): Session;          // se phase==='turn' → endTurn
  export function turnPoints(entries: TurnEntry[], pts: Record<Outcome, number>): number;
  export function passesLeft(s: Session): number | null;           // null se nessun limite
  ```
- Regole: fine partita con `score` quando, alla conferma di un riepilogo, un partecipante raggiunge il valore; con `rounds` quando `turnIndex+1` è multiplo di `n * value`. `recordOutcome('pass')` è ignorato se `passesLeft === 0`. Se `next === null` (pool finito) il turno termina. `validateSetup`: almeno 2 partecipanti, nomi non vuoti e non duplicati (confronto `normalizeKey`), `seconds` tra 10 e 300, almeno una categoria, almeno una difficoltà.

- [ ] **Step 1: test che falliscono** (`session.test.ts`):
  - `validateSetup` → errore per 1 squadra, per nomi `['Blu','blu']`, per nome vuoto; `null` per input valido.
  - `taboo scoring` — turno con correct, taboo, correct, pass → `turnPoints` = 1.
  - `editOutcome changes points` — cambia un `pass` in `correct` → +1.
  - `intesa limits passes` — dopo 3 pass il quarto è ignorato.
  - `rotates participants` — dopo `nextTurn` il partecipante di turno è il successivo, e torna al primo dopo n turni.
  - `finishes on score` — punteggio 14 + turno da 1 con end score 15 → `phase === 'finished'`.
  - `resumeAfterReload` — sessione in `turn` con 2 parole → `summary` con le stesse 2 parole.
  - `empty pool ends turn` — `recordOutcome(..., null)` → `summary`.
  `timer.test.ts`:
  - `timer uses timestamps` — `startTimer(0, 60)`, `remainingMs(t, 70_000) === 0`, `remainingMs(t, 15_000) === 45_000`.
  - `pause/resume` — pausa a 10s, ripresa a 100s → residuo 50_000 a 100s.
- [ ] **Step 2:** `npx vitest run tests/lib/games` → FAIL.
- [ ] **Step 3:** implementa i tre moduli.
- [ ] **Step 4:** stesso comando → PASS.
- [ ] **Step 5:** commit `feat: game registry, session state machine, timer`.

### Task 5: Dizionario di base

**Files:**
- Create: `src/data/words/<id>.json` per ogni categoria, `src/lib/words/dictionary.ts`, `src/lib/words/validate.ts`
- Test: `tests/lib/words/dictionary.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export const CATEGORIES: { id: string; name: string }[];   // ordine di visualizzazione
  export const BASE_WORDS: WordEntry[];                       // tutte le voci, con cat
  export function validateDictionary(files: CategoryFile[]): string[]; // lista errori, vuota = ok
  ```
  `dictionary.ts` usa `import.meta.glob('../../data/words/*.json', { eager: true })`.
- Categorie generali: `animali`, `cibo`, `oggetti`, `luoghi`, `mestieri`, `azioni`, `sport`, `cinema-tv`, `personaggi`, `natura`, `corpo-salute`, `concetti` (astratti, solo taboo/intesa). Categorie del gruppo: `skate` (15-25 voci: termini e trick semplici e noti, es. ollie, kickflip, rampa, grind), `gergo` (es. "il malessere", "aura", "cringe", "flexare"), `serate` (feste, alcol, locali), `musica`, `universita`.
- Regole di `validateDictionary` (ognuna produce un messaggio con file e parola):
  - campi obbligatori presenti; `d` in 1..3; `g` non vuoto e con soli valori `WordGame`;
  - nessuna chiave normalizzata duplicata in tutto il dizionario;
  - la parola non è (né inizia con) un articolo/preposizione/congiunzione isolato: lista vietata `il lo la i gli le un uno una di a da in con su per tra fra e o ma che se`; eccezione: espressioni di più parole come "il malessere" sono ammesse purché ci sia almeno una parola fuori lista;
  - se `g` include `taboo`: `t` con 4 o 5 voci, nessuna vietata uguale alla parola, nessuna vietata che contenga la parola o ne condivida le prime 5 lettere (confronto normalizzato) e viceversa;
  - le voci della categoria `concetti` non hanno `mimo` né `disegno`.
- Soglie di copertura (anch'esse errori): per ogni gioco in `WordGame` almeno 250 voci, almeno 20% per ciascuna difficoltà; almeno 200 voci con `taboo`.

- [ ] **Step 1: test che falliscono:** `validateDictionary` su file di esempio costruiti nel test segnala: duplicato, preposizione isolata `"di"`, vietata che contiene la parola (`Elicottero` con vietata `elicotteri`), taboo con 3 vietate, `concetti` con `mimo`. Poi `expect(validateDictionary(<file reali>)).toEqual([])`.
- [ ] **Step 2:** `npx vitest run tests/lib/words/dictionary.test.ts` → FAIL.
- [ ] **Step 3:** implementa `validate.ts` e `dictionary.ts`.
- [ ] **Step 4:** scrivi i file JSON. Per ogni voce scegli i giochi con il criterio dello spec (mimo: azioni/oggetti/animali/mestieri mimabili; disegno: cose concrete raffigurabili; taboo/intesa: anche astratti; fronte: molto noto, personaggi famosi, film). Difficoltà tarata su giovani adulti italiani.
- [ ] **Step 5:** ripeti il comando del test finché è PASS.
- [ ] **Step 6:** revisione manuale: leggi ogni file e togli parole ambigue, troppo oscure o fuori gioco (es. qualcosa di non mimabile marcato mimo). Annota nel messaggio di commit quante voci hai tolto.
- [ ] **Step 7:** commit `feat: base Italian dictionary with validation`.

### Task 6: Stato globale, Home e impostazioni partita

**Files:**
- Create: `src/lib/store.svelte.ts`, `src/screens/Home.svelte`, `src/screens/Setup.svelte`
- Modify: `src/App.svelte`
- Test: `tests/screens/setup.test.ts`

**Interfaces:**
- Consumes: Task 2-5.
- Produces (`store.svelte.ts`, stato con `$state` persistito via `save` a ogni modifica):
  ```ts
  export type Screen = 'home' | 'setup' | 'game' | 'contatto' | 'packs' | 'settings';
  export const app: {
    screen: Screen; setupGame: GameId | null;
    session: Session | null; history: History; reported: string[];
    packs: CustomPack[]; lastSettings: Partial<Record<WordGame, GameSettings>>;
    contatto: ContattoState;            // default { word: null, found: [] }
  };
  export function allWords(): WordEntry[];              // BASE_WORDS + packToEntries di ogni pack
  export function drawWord(): WordEntry | null;         // buildPool dalla sessione + pickWord + registra in history
  export function reportWord(w: WordEntry): void;       // aggiunge a reported
  ```
- Home: elenco dei sei giochi (card grandi con nome e una riga di descrizione), "Riprendi partita" se `app.session` esiste e non è `finished` (chiama `resumeAfterReload`), link a Pacchetti e Impostazioni.
- Setup (per i 5 giochi a parole): partecipanti (aggiungi/rimuovi, default "Squadra 1/2" o "Giocatore 1/2"), durata (slider 10-300s, default dal registro), difficoltà (3 toggle), categorie base e pacchetti attivi (toggle, default tutte le base), fine partita (punti/round), punti per esito e passi max dove previsti (sezione "Regole" richiudibile). Precompila da `lastSettings[game]`. Sotto "Inizia" mostra il messaggio di `validateSetup` oppure "Nessuna parola disponibile con questi filtri" se `buildPool` è vuoto; in entrambi i casi il pulsante è disabilitato.

- [ ] **Step 1: test che fallisce** (`setup.test.ts`, render di `Setup` per `taboo`): `start disabled when pool empty` — disattiva tutte le categorie → pulsante "Inizia" disabled e testo "Nessuna parola disponibile"; con due squadre dallo stesso nome → disabled con il messaggio di `validateSetup`.
- [ ] **Step 2:** `npx vitest run tests/screens/setup.test.ts` → FAIL.
- [ ] **Step 3:** implementa store, Home, Setup, collegamenti in `App.svelte`.
- [ ] **Step 4:** stesso comando → PASS.
- [ ] **Step 5:** commit `feat: home and game setup screens`.

### Task 7: Flusso di gioco (passaggio, turno, riepilogo, classifica)

**Files:**
- Create: `src/screens/Handoff.svelte`, `src/screens/Turn.svelte`, `src/screens/Summary.svelte`, `src/screens/Standings.svelte`, `src/lib/device.ts`
- Modify: `src/App.svelte` (screen `game` → schermo in base a `session.phase`)
- Test: `tests/screens/game-flow.test.ts`

**Interfaces:**
- Produces (`device.ts`, tutto con feature-detect, mai eccezioni):
  ```ts
  export function keepAwake(): Promise<() => void>;   // ritorna funzione di rilascio; riacquisisce su visibilitychange
  export function buzz(): void;                       // navigator.vibrate([300,100,300])
  export function beep(): void;                       // WebAudio, ~0.4s; AudioContext creato al primo tap "Vai"
  ```
- Handoff: testo grande "Passa il telefono a **{nome}**", per Fronte in più "Tienilo sulla fronte con lo schermo verso gli altri". Nessuna parola nel DOM. Pulsante "Vai" → `beginTurn` con `drawWord()`.
- Turn: nome partecipante, timer mm:ss, parola grande (★ se `d===3`), parole vietate se `showForbidden`, pulsanti di `outcomes` (etichette: `correct` "✓ Indovinata", `pass` "✗ Passa" con contatore se c'è `maxPasses`, `taboo` "Parola vietata −1"), pulsante piccolo "Segnala parola" (chiede conferma, `reportWord`, pesca la successiva senza registrare esito), pulsante pausa. In Fronte la parola è orientata normalmente (la leggono gli altri) e i pulsanti stanno in basso, grandi e ben distanziati, perché li premono gli altri sul telefono in fronte al giocatore. Aggiorna il timer con `requestAnimationFrame`/intervallo 250ms leggendo `remainingMs`; a 0 → `buzz()`, `beep()`, `endTurn`. `keepAwake` all'ingresso, rilascio all'uscita.
- Summary: elenco parole del turno con esito toccabile (cicla tra gli `outcomes` del gioco → `editOutcome`), punti del turno, "Conferma" → `confirmSummary`.
- Standings: punteggi ordinati, chi tocca dopo, "Prossimo turno" → `nextTurn`; se `finished`: vincitore, "Nuova partita" (stesse impostazioni) e "Home".

- [ ] **Step 1: test che falliscono** (`game-flow.test.ts`, con `vi.useFakeTimers()` e dizionario ridotto iniettato):
  - `handoff hides the word` — in fase handoff il testo della prossima parola non è nel DOM.
  - `full turn` — "Vai" → compare una parola; "✓ Indovinata" due volte; avanza il tempo oltre la durata → riepilogo con 2 parole e "+2"; tocca un esito → punti aggiornati; "Conferma" → classifica col punteggio.
  - `taboo shows forbidden words`.
- [ ] **Step 2:** `npx vitest run tests/screens/game-flow.test.ts` → FAIL.
- [ ] **Step 3:** implementa.
- [ ] **Step 4:** stesso comando → PASS.
- [ ] **Step 5:** commit `feat: turn flow with timer, summary and standings`.

### Task 8: 1-2-3 Contatto

**Files:**
- Create: `src/lib/games/contatto.ts`, `src/screens/Contatto.svelte`
- Test: `tests/lib/games/contatto.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export function setWord(raw: string): ContattoState;   // trim, maiuscolo; vuota → word null
  export function isLetter(ch: string): boolean;         // \p{L}
  export function toggle(s: ContattoState, i: number): ContattoState;  // no-op se il carattere non è lettera
  ```
- Schermo: se `word === null`, campo "Custode, scrivi la parola segreta" (input `type="text"`, `autocomplete="off"`, `autocapitalize="characters"`, `spellcheck="false"`) e "Conferma". Altrimenti la parola come caselle grandi in griglia che va a capo: lettera non trovata = casella normale, trovata = evidenziata; spazi e punteggiatura mostrati senza casella cliccabile. Pulsante "Parola indovinata — nuovo custode" (conferma) → torna al campo vuoto. Stato salvato con chiave `contatto`. Niente timer, niente punti.

- [ ] **Step 1: test che falliscono:**
  - `setWord("  all'improvviso ")` → `word === "ALL'IMPROVVISO"`, `found.length === 14`.
  - `toggle` su indice dell'apostrofo → stato invariato; su una lettera → `true`, di nuovo → `false`.
  - `"PERCHÉ"`: l'ultima lettera `É` è attivabile.
  - `"IL MALESSERE"`: lo spazio non è attivabile.
- [ ] **Step 2:** `npx vitest run tests/lib/games/contatto.test.ts` → FAIL.
- [ ] **Step 3:** implementa modulo e schermo, collegalo dalla Home.
- [ ] **Step 4:** stesso comando → PASS.
- [ ] **Step 5:** commit `feat: 1-2-3 Contatto letter board`.

### Task 9: Pacchetti personalizzati e impostazioni

**Files:**
- Create: `src/screens/Packs.svelte`, `src/screens/Settings.svelte`
- Test: `tests/screens/packs.test.ts`

**Interfaces:**
- Consumes: `parsePackText`, `app.packs`, `app.history`, `app.reported`.
- Packs: elenco pacchetti (nome, numero parole, giochi), crea/modifica: nome, toggle giochi, textarea con istruzioni sul formato (`parola` o `parola: vietata1, vietata2, ...`) e anteprima del conteggio; avviso se `taboo` è selezionato e alcune voci non hanno vietate ("N parole non verranno usate a Taboo"). Elimina con conferma.
- Settings: "Azzera parole già uscite" (conferma) → `history = {}`; elenco parole segnalate con "Ripristina" per ciascuna; versione dell'app.

- [ ] **Step 1: test che fallisce:** creare un pacchetto incollando `"Ollie\nKickflip: tavola, girare, piede, salto"` con giochi mimo+taboo → salvato in `app.packs` con 2 voci, e mostra "1 parola non verrà usata a Taboo".
- [ ] **Step 2:** `npx vitest run tests/screens/packs.test.ts` → FAIL.
- [ ] **Step 3:** implementa i due schermi e i link dalla Home.
- [ ] **Step 4:** stesso comando → PASS.
- [ ] **Step 5:** commit `feat: custom packs and settings screens`.

### Task 10: Offline, installazione, pubblicazione

**Files:**
- Create: `public/icon.svg`, `public/pwa-192x192.png`, `public/pwa-512x512.png`, `.github/workflows/deploy.yml`, `README.md`
- Modify: `vite.config.ts`, `index.html`

**Interfaces:**
- `VitePWA({ registerType: 'autoUpdate', workbox: { globPatterns: ['**/*.{js,css,html,svg,png,json}'] }, manifest: { name: 'Funny Games', short_name: 'Funny Games', lang: 'it', display: 'standalone', orientation: 'portrait', background_color/theme_color dal tema scuro, icons 192/512 } })`. Icone generate con `@vite-pwa/assets-generator` da `icon.svg`.
- `index.html`: `lang="it"`, meta viewport con `viewport-fit=cover`, `apple-mobile-web-app-capable`, `apple-touch-icon`.
- Workflow: su push a `main`, `npm ci`, `npm test`, `npm run build`, pubblica `dist/` con `actions/upload-pages-artifact` + `actions/deploy-pages`.
- README: link, come installarla su Android ("Aggiungi a schermata Home") e iPhone (Condividi → "Aggiungi a Home").

- [ ] **Step 1:** configura PWA e icone; `npm run build` → in `dist/` ci sono `manifest.webmanifest` e `sw.js`.
- [ ] **Step 2:** `npx vite preview` e verifica nel browser: installabilità (manifest valido, service worker attivo), poi offline (DevTools → Offline, ricarica) → l'app si apre e si gioca un turno di Mimo.
- [ ] **Step 3:** prova completa su viewport mobile (375×812): un turno per ciascuno dei 5 giochi a parole, una parola di Contatto, ricarica a metà turno → "Riprendi partita" → riepilogo.
- [ ] **Step 4:** aggiungi workflow e README; commit `chore: PWA offline support and GitHub Pages deploy`.
- [ ] **Step 5:** **chiedi all'utente** prima di pubblicare: serve il suo account GitHub e la creazione del repository (azione pubblica). Con il suo ok: crea il repo, push su `main`, abilita Pages con sorgente "GitHub Actions", attendi il deploy e apri il link pubblicato verificando che l'app si carichi.
