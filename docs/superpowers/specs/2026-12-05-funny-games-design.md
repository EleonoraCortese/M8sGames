# Funny Games — documento di progetto

Data: 2026-12-05

## Intento e perché

Un'app per le serate tra amici quando non c'è un gioco da tavolo a disposizione. Il gruppo gioca soprattutto a giochi in cui si fa indovinare una parola (mimo, disegno, Taboo e varianti come Intesa Vincente, 1-2-3 Contatto). Oggi le parole le genera Gemini o le inventano sul momento. L'app deve sostituire questo passaggio con un generatore di parole sensate e adatte al gioco, più timer e segnapunti, e aggiungere un gioco nuovo (Telefono sulla fronte).

In questa prima fase non va sugli store: si condivide un link per provarla.

## Obiettivi

- Un solo telefono che passa di mano in mano. Nessun account, nessun server, nessuna connessione necessaria durante la partita.
- Giochi supportati: Mimo, Disegno, Taboo, Intesa Vincente, 1-2-3 Contatto, Telefono sulla fronte.
- Generatore di parole in italiano, filtrato per gioco, difficoltà (1-3, le difficili segnate con ★) e pacchetti tematici.
- Le parole sono sensate: niente articoli, preposizioni, congiunzioni, parole ambigue o troppo oscure.
- Timer per turno con avviso (suono + vibrazione) allo scadere.
- Segnapunti per squadre o per singoli giocatori, con riepilogo del turno correggibile e classifica.
- Pacchetti di parole personalizzati, anche incollando una lista (es. generata da Gemini).
- Le parole già uscite non si ripetono a breve.

## Non obiettivi (per ora)

- Pubblicazione su Play Store / App Store.
- Multi-dispositivo, partite online, account utente.
- Generazione di parole con AI dentro l'app (niente chiavi API, niente internet richiesto).
- Disegno sullo schermo: per il gioco del disegno si usa carta e penna; l'app dà parola, timer e punti.

## Anti-obiettivi (sarebbe un fallimento anche se funziona)

- Parole insensate, grammaticali o fuori contesto per il gioco (es. una parola astratta da mimare).
- Parole che si ripetono nella stessa serata.
- Interfaccia lenta o con testo piccolo: si usa in piedi, al buio, passandosi il telefono in fretta.
- Far vedere la parola per sbaglio a chi non deve vederla quando si passa il telefono.

## Vincoli

- Lingua: italiano.
- Deve funzionare offline una volta aperta la prima volta.
- Deve funzionare su Android (Chrome) e, per quanto possibile, su iPhone (Safari) degli amici.
- Hosting gratuito, distribuzione tramite link.

## Approcci considerati

1. **Web app installabile (PWA)** — *scelta*. Sito statico che si aggiunge alla schermata Home e funziona offline. Si apre da un link su qualsiasi telefono, gli aggiornamenti arrivano da soli.
2. **App Android nativa (APK)** — accesso diretto a sensori e vibrazione, ma solo Android, installazione da "origini sconosciute" e reinstallazione a ogni aggiornamento. Nessun vantaggio concreto per questi giochi.
3. **PWA impacchettata come APK (Capacitor)** — ha senso solo per andare sugli store. Raggiungibile in futuro partendo dalla 1 senza riscrivere.

Scelta dell'utente: **1**, per semplicità di distribuzione e aggiornamento, lasciando aperta la strada agli store.

## Come funziona (deciso con l'utente)

### Flusso generale di una partita

1. Scelta del gioco.
2. Impostazione: squadre o singoli giocatori (con nomi), durata del turno, difficoltà, pacchetti tematici attivi, punteggio per vincere o numero di round.
3. Schermata di passaggio: "Passa il telefono a Marco (Squadra Blu)" — la parola non è visibile finché il giocatore non preme "Vai".
4. Turno: parte il timer, compare la parola (con ★ se difficile). Pulsanti grandi: ✓ Indovinata, ✗ Passa. Nei giochi che lo prevedono, pulsanti extra (es. "Parola vietata detta" in Taboo, penalità −1).
5. Fine tempo: suono + vibrazione, riepilogo del turno con le parole e l'esito, modificabile per contestazioni.
6. Classifica e passaggio al turno successivo.

Bozza della schermata di turno:

```
┌─────────────────────┐
│  Squadra Blu  ⏱ 0:42 │
│                     │
│      ELICOTTERO ★★  │
│   ─────────────     │
│   vietate: volare,  │
│   elica, pilota...  │
│                     │
│  [✗ Passa] [✓ Presa] │
└─────────────────────┘
```

### Dizionario adattato al gioco

Il dizionario è incluso nell'app (file dati statici) e ogni parola ha:

- testo
- difficoltà: 1, 2, 3 (3 = ★ visibile)
- giochi adatti (una parola può essere adatta a più giochi):
  - **mimo**: azioni, oggetti, animali, mestieri mimabili
  - **disegno**: cose concrete e raffigurabili
  - **taboo / intesa**: anche concetti astratti; per Taboo servono 4-5 parole vietate per voce
  - **fronte**: parole molto note, personaggi famosi, film, ecc.
  - (1-2-3 Contatto non usa il dizionario: la parola la scrive il custode)
- categoria tematica (es. animali, cibo, cinema, sport, mestieri, luoghi...)

Ogni gioco pesca solo tra le parole marcate per lui e nei pacchetti attivi.

**Pubblico (deciso dall'utente):** giovani adulti, nessuna censura necessaria. "Famoso", "difficile" e "oscuro" si tarano su questo pubblico. Oltre alle categorie generali, il dizionario di base include anche (in quantità moderata, come categorie/pacchetti attivabili):
- **skateboard**: termini e trick semplici e noti (non troppi, non tecnicismi da specialisti);
- **gergo giovanile**: parole e modi di dire entrati nel linguaggio tra ragazzi (es. "il malessere", "aura");
- **serate e svago**: feste, alcol, locali, situazioni da serata;
- **musica**: generi, strumenti, artisti, situazioni (concerti, festival);
- **università**: esami, sessione, fuorisede, vita universitaria.

Il dizionario di base viene generato una volta in fase di sviluppo e poi ripulito e verificato (niente articoli/preposizioni, niente duplicati, niente parole troppo oscure).

**Verifica del dizionario (scelta del costruttore):** controlli automatici in fase di build (duplicati, parole grammaticali, parole vietate di Taboo che contengono o derivano dalla parola stessa, campi mancanti) più una revisione manuale del costruttore. Il dizionario sta in un formato sorgente leggibile e modificabile a mano. In gioco c'è un pulsante "segnala parola" che la esclude per sempre su quel telefono.

### Pacchetti personalizzati

- L'utente può creare un pacchetto incollando una lista di parole (una per riga) e scegliendo per quali giochi vale.
- Per Taboo una parola senza parole vietate non è utilizzabile: il formato di import permette di aggiungerle (es. `parola: vietata1, vietata2, ...`).
- I pacchetti personalizzati restano salvati sul telefono.

### Anti-ripetizione

Le parole uscite vengono ricordate sul telefono; si ripescano solo dopo aver esaurito le altre compatibili (o dopo un periodo lungo).

**(Scelta del costruttore)** Lo storico è unico per tutti i giochi e indicizzato per parola: una parola uscita a Mimo non ricompare a Taboo. Non esiste un concetto di "serata"; c'è un pulsante per azzerare lo storico.

### Giochi

- **Mimo** — a squadre, a turni a tempo; chi mima vede la parola, la squadra indovina. +1 per indovinata.
- **Disegno** — come Mimo, ma si disegna su carta.
- **Taboo** — chi descrive vede parola e parole vietate; un avversario controlla. +1 indovinata, −1 parola vietata detta, passo senza penalità (configurabile).
- **Intesa Vincente** — variante a tempo: due della squadra descrivono dicendo una parola a testa alternandosi, un terzo indovina; si contano le parole indovinate nel tempo; numero di passi limitato.
- **1-2-3 Contatto** (regole decise dall'utente) — il telefono lo vede solo il custode. Il custode scrive lui la parola segreta (l'app non la genera). L'app mostra la parola come lettere separate e cliccabili: il custode tocca una lettera per segnarla come scoperta, e la può deselezionare se l'ha toccata per sbaglio. Tutto il resto (indizi, "contatto", conto 1-2-3) avviene a voce. Chi indovina la parola diventa il nuovo custode e scrive una nuova parola. Niente punti, niente timer. Eccezione al flusso generale: nessuna schermata di passaggio a squadre, nessun segnapunti.
- **Telefono sulla fronte** (regole decise dall'utente) — il giocatore tiene il telefono sulla fronte con lo schermo rivolto verso gli altri, che gli fanno indovinare la parola. Solo pulsanti a schermo (✓ Indovinata, ✗ Passa), grandi e premuti dagli altri giocatori direttamente sul telefono che il giocatore ha in fronte. Nessun uso dei sensori di inclinazione: cambierebbero parola per sbaglio. Turno a tempo, punteggio per giocatore.

## Scelte tecniche (decise dal costruttore, segnalate all'utente)

- PWA statica: Vite + TypeScript + Svelte, nessun backend.
- Service worker per funzionamento offline, manifest per l'installazione sulla Home.
- Dati salvati sul telefono (localStorage/IndexedDB): impostazioni, giocatori, pacchetti personalizzati, cronologia parole, partita in corso (per non perderla se si chiude per sbaglio).
- Schermo mantenuto acceso durante il turno (Wake Lock API, dove supportata).
- Hosting: GitHub Pages (gratuito).

## Lasciato al costruttore

- Struttura del codice e dei file dati del dizionario.
- Dimensione iniziale del dizionario (indicativamente qualche centinaio di parole per gioco, con buona copertura delle tre difficoltà).
- Grafica, colori e suoni, rispettando: testo grande, pulsanti grandi, buon contrasto, uso in verticale.
- Valori predefiniti (durata turno, punteggio per vincere) e quali regole rendere configurabili.
