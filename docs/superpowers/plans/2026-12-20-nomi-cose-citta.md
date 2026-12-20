# Nomi Cose Città: piano di implementazione

> **Per chi esegue il piano (agente):** skill obbligatoria: superpowers:executing-plans (esecuzione Native, scelta dall'utente). I passi usano le caselle (`- [ ]`) per segnare l'avanzamento.

**Obiettivo:** una schermata "Nomi Cose Città".
- Fase pronto: si scelgono durata, numero di categorie e temi.
- Con "Via" un dado estrae una lettera e compaiono le categorie, mentre il timer parte.
- Il turno finisce allo scadere del tempo o con "Stop!", con l'allarme.

**Architettura:**
- La logica pura sta in `src/lib/ncc.ts`: lettere, estrazione delle categorie, controllo dei temi.
- Le 100 frasi stanno in `src/data/ncc.ts`.
- La schermata `src/screens/Ncc.svelte` copia lo schema di `Paroliere.svelte`: timer a orari, blocco schermo, protezione dal doppio tocco.
- Le scelte si salvano nello store con la chiave `ncc`.

**Strumenti:** Svelte 5 runes, TypeScript ~5.9, Vitest + @testing-library/svelte, @tabler/icons.

**Progetto di riferimento:** `docs/superpowers/specs/2026-12-20-nomi-cose-citta-design.md`. Le frasi sono in `docs/superpowers/specs/nomi-cose-citta-categorie.md` (versione 2).

## Vincoli globali

- **Lettere:** `A B C D E F G I L M N O P R S T U V Z` (19). Mai H J K Q W X Y.
- **Classiche:** `Un nome`, `Una cosa`, `Una città`, `Un animale`, `Un cibo`. Ogni turno ne esce una sola, ed è sempre la prima della lista.
- **Temi:** 10, con le frasi copiate parola per parola dalla lista v2. I nomi visibili sono quelli delle sezioni. Per "Vita da grandi (più o meno)" il pulsante mostra "Vita da grandi".
- **Durata:** 60, 120, 180, 240 o 300 secondi; si parte da 120.
- **Numero di categorie:** da 3 a 10; si parte da 6. Il numero include la classica.
- **Dati salvati** con la chiave `ncc`: `{ seconds, count, off: string[], used: string[] }`.
  - `off` sono gli id dei temi spenti.
  - `used` sono le lettere già uscite nel giro corrente.
  - Valori non validi tornano ai default, campo per campo.
- **Temi insufficienti:** se le frasi dei temi accesi sono meno di `count - 1`, compare il messaggio `Troppo pochi temi per N categorie: accendine altri o scegli meno categorie` e "Via" è disattivato.
- **Testi:** in italiano, senza emoji. File in UTF-8 con fine riga LF. Ogni commit termina con `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Punti da controllare in revisione

1. Ricaricando la pagina a metà serata, le lettere già uscite non tornano finché non sono uscite tutte. A fine giro non esce subito la lettera appena uscita. (Task 1)
2. Uno Stop! premuto mentre il tempo sta per scadere fa partire l'allarme una sola volta. (Task 2)
3. Spegnendo temi fino a restare con poche frasi, "Via" si disattiva e compare il messaggio. Riaccendendo, torna utilizzabile. (Task 2)
4. Se si esce durante il turno, non deve suonare nessun allarme in Home e il blocco dello schermo va rilasciato. (Task 2)
5. Dati salvati rotti: un tema sconosciuto in `off` viene ignorato, e anche una lettera non ammessa in `used`. (Task 1)

---

### Task 1: dati e logica

**File:** creare `src/data/ncc.ts` e `src/lib/ncc.ts`. Test in `tests/lib/ncc.test.ts`.

**Interfacce:**

```ts
// src/data/ncc.ts
export interface NccTheme { id: string; name: string; phrases: string[] }
export const NCC_THEMES: NccTheme[];      // 10 temi, 100 frasi in totale
export const NCC_CLASSICS: string[];      // le 5 classiche

// src/lib/ncc.ts
export const NCC_LETTERS: string[];       // 19 lettere
export interface NccSettings { seconds: number; count: number; off: string[]; used: string[] }
export const NCC_DEFAULTS: NccSettings;   // { seconds: 120, count: 6, off: [], used: [] }
export function asNcc(v: unknown): NccSettings;
export function availablePhrases(off: string[]): string[];
export function drawLetter(used: string[], rng?: () => number): { letter: string; used: string[] };
export function drawCategories(count: number, off: string[], rng?: () => number): string[];
```

`drawLetter`:
- pesca tra le lettere non ancora in `used`;
- quando sono finite tutte, riparte da zero escludendo l'ultima lettera uscita;
- restituisce il nuovo `used`.

`drawCategories` restituisce `[classica, ...frasi]`: in tutto `count` elementi, senza ripetizioni.

- [ ] **Passo 1: scrivere i test.**
  - Le 10 sezioni contengono 100 frasi in tutto, senza doppioni, e hanno id unici.
  - `NCC_LETTERS` contiene 19 lettere e nessuna tra H, J, K, Q, W, X, Y.
  - In 19 estrazioni consecutive escono tutte le lettere. La 20ª estrazione riparte con `used` di 1 elemento e non è uguale alla 19ª.
  - `drawCategories(6, [])` dà 6 elementi distinti, il primo è una classica e gli altri vengono dai temi.
  - Con `off` impostato a tutti i temi tranne `skate`, le frasi 2…n vengono solo da skate.
  - `availablePhrases` esclude i temi spenti.
  - `asNcc` restituisce i default per `null`, `'x'`, `{seconds: 90}` e `{count: 11}`. Mantiene `{seconds: 180, count: 4, off: ['skate'], used: ['A']}`. Toglie da `off` gli id sconosciuti e da `used` le lettere non valide.
- [ ] **Passo 2:** lanciare `npx vitest run tests/lib/ncc.test.ts`. Risultato atteso: FAIL.
- [ ] **Passo 3:** implementare.
- [ ] **Passo 4:** lanciare `npm test`. Risultato atteso: PASS.
- [ ] **Passo 5:** commit `feat: frasi, lettere e categorie di Nomi Cose Città`.

### Task 2: schermata e collegamenti

**File:**
- Creare `src/screens/Ncc.svelte`.
- Modificare:
  - `src/lib/storage.ts`: aggiungere la chiave `'ncc'`;
  - `src/lib/store.svelte.ts`: aggiungere `'ncc'` a `Screen` e `app.ncc: NccSettings`, caricato con `asNcc`, salvato e azzerato in `resetApp`;
  - `src/App.svelte`: route e tema `'ncc'`;
  - `src/lib/games/theme.ts`: aggiungere `TileId 'ncc'`, con colore `#a3e635`, testo `#1a2e05` e icona `abc`;
  - `src/components/Icon.svelte`: aggiungere `abc` e `hand-stop` (`hand-stop` esiste già).
- Test in `tests/screens/ncc.test.ts`, con `device` simulato come in `paroliere.test.ts`.

**Interfacce:**
- Fasi: `ready`, `rolling`, `running`, `paused`, `over`. In `paused` lettera e categorie sono coperte (testo `In pausa`), con i pulsanti `Riprendi` e `Stop!`.
- Nomi accessibili usati dai test:
  - pulsanti: `1 min`…`5 min` (con `aria-pressed`), `Meno categorie`, `Più categorie`, `Via`, `Pausa`, `Riprendi`, `Stop!`, `Nuovo turno`, `Indietro`;
  - interruttori dei temi: un `checkbox` per tema, con etichetta uguale al nome del tema;
  - il numero di categorie è visibile come testo, per esempio `6 categorie`;
  - la lettera ha `aria-label="Lettera"`;
  - le categorie sono un elenco ordinato (`list` / `listitem`).
- Il rotolamento dura 8 passi da 60 ms, poi la lettera è definitiva, compaiono le categorie e parte il timer.
- A fine turno compare `Tempo scaduto` oppure `Stop!`. Lettera e categorie restano visibili.

- [ ] **Passo 1: scrivere i test.**
  - All'apertura: `2 min` premuto, `6 categorie`, 10 checkbox spuntate.
  - Premendo "Via" e attendendo 600 ms compaiono una lettera tra quelle ammesse, 6 voci di cui la prima classica, e il tempo `2:00`.
  - Allo scadere del tempo compare `Tempo scaduto`, e `buzz` e `beep` vengono chiamati una sola volta.
  - Con `Stop!` compare la scritta `Stop!` e l'allarme suona una volta. Se poi scade il tempo, l'allarme non suona di nuovo.
  - Con `Pausa` compare `In pausa` e lettera e categorie spariscono. Il tempo resta fermo e con `Riprendi` riparte da dove era.
  - Un doppio tocco su "Via" e poi su "Stop!" subito dopo non chiude il turno.
  - `Più categorie` aumenta fino a 10 e poi si disattiva. `Meno categorie` diminuisce fino a 3 e poi si disattiva.
  - Spegnendo tutti i temi tranne "Musica" (6 frasi) con 10 categorie compaiono il messaggio e "Via" disattivato. Con `count` 7 "Via" torna attivo.
  - Le scelte vengono salvate: `app.ncc` e `localStorage` `fg:v1:ncc` contengono durata, count e `off`. `used` cresce a ogni turno.
  - Premendo "Indietro" durante il turno si torna in Home. Dopo 10 minuti simulati nessun allarme è suonato e `release` è stato chiamato.
  - "Nuovo turno" riporta alla fase pronto con le scelte mantenute.
- [ ] **Passo 2:** lanciare i test. Risultato atteso: FAIL.
- [ ] **Passo 3:** implementare copiando lo schema di Paroliere: `go(phase)` con il blocco del doppio tocco di 400 ms, `check` ogni 250 ms e a `visibilitychange`, `lock` e `unlock`.
  - **Stop:** ammesso solo in `running`. Esegue la stessa `finish(reason)` del timeout, che fa `go('over')`, `unlock`, `buzz` e `beep`.
  - **Rotolamento:** mostra lettere casuali di `NCC_LETTERS`. Viene annullato se la schermata si chiude.
- [ ] **Passo 4:** lanciare `npm test` e `npm run check`. Risultato atteso: tutto verde.
- [ ] **Passo 5:** commit `feat: schermata Nomi Cose Città`.

### Task 3: Home e verifica

**File:** modificare `src/screens/Home.svelte` e `README.md`. Test in `tests/screens/home.test.ts`.

- [ ] **Passo 1: scrivere il test.** Il pulsante "Nomi Cose Città" porta `app.screen` a `'ncc'`. Lanciarlo: FAIL.
- [ ] **Passo 2: implementare.**
  - Griglia della Home: Intesa | Contatto, poi Paroliere | Nomi Cose Città.
  - Dado su una riga intera, bianca e orizzontale, come prima del Paroliere.
  - README: aggiungere la riga del gioco.
- [ ] **Passo 3:** lanciare `npm test`, `npm run check`, `npm run build` e `npm run check:pwa`. Risultato atteso: tutto verde.
  - Nel browser a 375×812, verificare l'intero giro con 10 categorie: niente scorrimento durante il turno, o al massimo uno scorrimento minimo con "Stop!" sempre visibile.
- [ ] **Passo 4:** commit `feat: Nomi Cose Città in Home`. Unione a main e pubblicazione solo dopo il sì dell'utente.
