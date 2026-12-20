# Restyling Neon: design

## Perché

M8s Games ha già i giochi che servono. Adesso deve:
- **attirare di più:** l'attuale stile minimal (nero, tessere a colore pieno) è pulito ma piatto;
- **essere più intuitivo:** chi lo apre per la prima volta a una festa deve capire subito cosa fa ogni gioco e dove toccare, mentre il telefono passa di mano.

La proprietaria ha dato come spunti: Acid Rain (neon cyberpunk), synthwave, color psychology e un'arcade a schede. Ha visto tre direzioni (A Neon, B Synthwave, C Arcade) e una variante cyberpunk HUD, e ha scelto **A · Neon (Acid Rain)**. Ha poi visto e approvato le bozze di nove schermate in quello stile.

## Obiettivi

- Tutta l'app in stile Neon:
  - fondo quasi nero;
  - colori fluorescenti con bagliore;
  - titoli, numeri e pulsanti in un carattere "da videogioco".
- Ogni gioco mantiene un suo colore neon, e la schermata del gioco ne prende il colore.
- Regole di intuitività uguali in tutte le schermate (sotto).
- Home con una riga di spiegazione e il numero minimo di giocatori su ogni tessera.

## Non obiettivi

- Cambiare le regole o il funzionamento di un gioco. Il restyling cambia l'aspetto e la disposizione, non la logica. Le bozze erano indicative: ad esempio «Scopri una lettera» in Contatto non esiste e non si aggiunge.
- Nuovi giochi.
- Tema chiaro o scelta del tema.
- **«Come si gioca» passo passo prima della prima partita.** *Scelta mia:* è una funzione nuova con stato salvato ("già visto") e testi per ogni gioco, quindi la terrei come evolutiva successiva. Le righe di spiegazione in Home coprono il primo bisogno.

## Anti-obiettivi (sarebbe un fallimento anche se "funziona")

- Testo difficile da leggere al volo: la parola del turno e le categorie NCC vanno lette in un secondo da un metro di distanza.
- Bagliore ovunque, che stanca la vista o rende confusi i bordi.
- Il pulsante principale non è riconoscibile o cambia posto da una schermata all'altra.
- L'app smette di funzionare offline (ad esempio perché il carattere viene scaricato da internet).
- Tocchi più lenti: animazioni che ritardano la risposta ai pulsanti.

## Vincoli

- **Stack:** Svelte 5, CSS normale (variabili in `src/app.css` e blocchi `<style>` per schermata), icone Tabler. Non si aggiungono librerie di componenti né framework CSS.
- **Offline:** PWA con precache Workbox. Oggi `globPatterns` in `vite.config.ts` non include `woff2`, quindi va aggiunto se si inserisce un carattere.
- **Colori sul colore pieno:** il testo resta scuro (`--accent-ink`). I colori neon sono troppo chiari per avere sopra testo bianco.
- **Test:** devono passare tutti gli attuali (335) e svelte-check. I test cercano testi e ruoli, non colori. Le parole dei pulsanti si possono cambiare solo dove indicato qui sotto, aggiornando i test.
- `theme_color` e `background_color` del manifest seguono il nuovo fondo.

## Approcci considerati

1. **A · Neon (Acid Rain), scelto:** nero con contorni e scritte fluorescenti. È il più vicino all'app attuale, quindi il cambio è soprattutto di stile e meno di struttura. Il rischio di stancare la vista si gestisce dosando il bagliore.
2. **B · Synthwave:** sfumature viola e rosa, tramonto e griglia anni '80. È d'atmosfera ma meno leggibile durante il gioco. Scartato.
3. **C · Arcade a schede:** fondo blu notte e schede con «Gioca». È il più chiaro ma il meno scenografico. Dall'approccio C si prende solo l'idea della riga di spiegazione in Home.
4. **Cyberpunk HUD:** angoli tagliati e due colori. Mostrato e superato dalla scelta di A, che tiene un colore per gioco.

**Come si costruisce** (scelta mia): si parte dai token. Si ridefiniscono le variabili globali e i colori in `theme.ts`, si aggiungono poche classi condivise (bagliore, pulsante principale, scelta accesa e spenta) e poi si ritocca ogni schermata. Non si riscrivono le schermate da zero, perché la logica resta e i test la proteggono.

## Il design

### Palette

| Token | Valore | Uso |
|---|---|---|
| `--bg` | `#05050a` | fondo di tutte le schermate, manifest |
| `--surface` | `#0e0e16` | schede e righe |
| `--surface-2` | `#1a1a24` | pulsanti secondari pieni, campi |
| `--line` | `#26263a` | divisori |
| `--muted` | `#9a9aae` | testo secondario |
| `--good` | `#39ff14` | presa, giusto, punti guadagnati |
| `--bad` | `#ff3b3b` | passo, stop, esci, elimina (sostituisce `#b91c1c` di `.btn.danger`) |
| `--warn` | `#ffe600` | tempo che sta per finire, avvisi |
| `--cyan` | `#00e5ff` | sottotitolo "M8s Inc." e dettagli neutri |

Colori dei giochi e delle modalità (`THEMES` in `src/lib/games/theme.ts`; `ink` è il testo scuro da usare sopra il colore):

| Id | accent | ink |
|---|---|---|
| guess | `#ff2bd6` | `#3d0033` |
| mimo | `#ff8a00` | `#3d1d00` |
| disegno | `#00e5ff` | `#00323a` |
| taboo | `#ff4f8b` | `#40001a` |
| intesa | `#39ff14` | `#0b3d00` |
| contatto | `#ffe600` | `#3d3700` |
| paroliere | `#00e5ff` | `#00323a` |
| ncc | `#b026ff` | `#f5e6ff` (testo chiaro: il viola è scuro) |
| dado (nuovo id `dado`, icona `dice`) | `#ff8a00` | `#3d1d00` |

Per NCC, che è viola, sopra il colore pieno si usa testo chiaro. Il builder controlla il contrasto (almeno 4.5:1) di ogni coppia accent/ink e corregge la ink se serve. *Scelta mia:* il ciano è condiviso da Paroliere e Disegno, e l'arancio da Mimo e Dado. Non compaiono mai nella stessa schermata.

### Bagliore

- Va **solo** su: titolo della schermata, pulsante principale, timer, cornice della parola o lettera di gioco, scelte "accese", tessere della Home.
- È fatto con `box-shadow` / `text-shadow` sul colore del gioco, con raggio di 8–14 px. Nessun bagliore sul testo lungo, sulle righe delle liste o sui pulsanti secondari.
- È una classe o variabile condivisa (`.glow`, `--glow`), così si regola in un posto solo.
- Con `prefers-reduced-motion` non cambia niente, perché il bagliore è statico. Animazioni nuove: nessuna, salvo il cambio colore del timer.

### Caratteri

- **Titoli, numeri, timer, pulsanti e parola del turno:** un carattere tecnico squadrato, servito dall'app stessa. *Scelta mia:* **Chakra Petch 700**, sottoinsieme latin (copre le lettere accentate italiane), dal pacchetto `@fontsource/chakra-petch`. Si aggiunge `woff2` a `globPatterns`, e il fallback è `ui-monospace, monospace`.
- **Testo corrente** (descrizioni, categorie NCC, parole vietate di Taboo, campi): resta `system-ui`.
- **Titoli di schermata in maiuscolo** con spaziatura larga. I pulsanti sono anche loro in maiuscolo. La parola del turno resta come è scritta nella lista, perché va letta, non decorata.

### Regole di intuitività (valgono ovunque)

1. **Un solo pulsante principale per schermata:** pieno, nel colore del gioco, con bagliore, sempre in fondo all'area azioni, largo quanto lo schermo, alto almeno 64 px. Gli altri pulsanti sono "contornati" (bordo colorato, fondo trasparente) o grigi.
2. **Scelte a "interruttore":** chip con contorno quando sono spente, piene e con bagliore quando sono accese. Vale per modalità, difficoltà, numero di dadi e temi NCC.
3. **Colori con significato fisso:**
   - verde vuol dire giusto o presa;
   - rosso vuol dire passo, stop o esci;
   - giallo vuol dire tempo quasi finito.
   Nella schermata del turno il pulsante della risposta giusta è verde e più alto, quello del passo è contornato di rosso.
4. **Il timer avvisa:** negli ultimi 10 secondi (o il 15% del tempo, se è più corto) diventa giallo. *Scelta mia:* vale per Turno, Paroliere e NCC, ed è solo un cambio di colore, senza suoni nuovi.
5. **Indietro**, nelle schermate che lo hanno già (Setup, Dado, Paroliere, NCC, Pacchetti, Impostazioni), è sempre in alto a sinistra con la stessa forma (freccia più «Indietro», grigio). Il comportamento dell'evolutiva mobile resta uguale.

### Schermate

- **Home**
  - In alto: "M8s Inc." piccolo in ciano, poi "M8S" verde e "GAMES" magenta in corsivo con bagliore.
  - «Riprendi partita», se c'è, è il pulsante principale (verde) subito sotto il titolo, con il nome del gioco.
  - Guess the Word resta la tessera grande. Le altre quattro sono in griglia 2×2 e il Dado sta in una riga intera. Pacchetti e Impostazioni sono pulsanti grigi in fondo.
  - Le tessere sono contornate con bagliore nel colore del gioco, con icona e nome. Ognuna ha una **riga di spiegazione e i giocatori minimi** (testi sotto).
- **Preparazione (Setup):** titolo nel colore del gioco; sezioni con etichetta piccola maiuscola grigia; scelte a interruttore; squadre o giocatori come righe con un pallino colorato; «INIZIA» come pulsante principale.
- **Passa il telefono (Handoff):** icona grande, "PASSA IL TELEFONO A" piccolo, il nome della squadra o del giocatore grande con bagliore e il turno o la modalità sotto. Sotto va la frase piccola «Gli altri non guardano lo schermo», perché in tutti i giochi che passano dall'Handoff la parola la vede solo chi la fa indovinare. Il pulsante principale è «VAI».
- **Turno:**
  - In alto chi gioca (colore della squadra) e la modalità.
  - Il timer è grande, sopra una barretta che si svuota.
  - La parola sta in una cornice con bagliore. Le parole vietate stanno sotto in testo normale.
  - Pulsanti con le etichette di oggi: «✓ Indovinata» (verde, pieno, più alto: è il principale), «✗ Passa (n)» (contornato rosso), «Parola vietata −1» (rosso pieno, solo in Taboo). La riga piccola resta con Segnala, Pausa ed Esci.
- **Riepilogo del turno:** righe con ✓ verde e ✗ rossa; la parola "allo scadere" in giallo; il totale del turno grande in verde ("+4"); «CONFERMA» come principale.
- **Classifica (Standings):**
  - Il primo è evidenziato con corona e cornice gialla, gli altri sono righe con posizione, nome e punti.
  - Ogni riga ha una barretta proporzionale ai punti, nel colore della squadra.
  - Se il gioco finisce a punti, una riga dice «Si vince a N punti».
  - «PROSSIMO TURNO» (o «NUOVA PARTITA» a partita finita) è il pulsante principale, Home è secondario.
- **Paroliere:** timer grande in ciano, griglia 4×4 con caselle contornate e bagliore leggero, «Griglia coperta» quando la griglia è nascosta. I pulsanti esistenti seguono la regola 1.
- **Nomi Cose Città:**
  - La lettera sta in un riquadro grande con bagliore viola, con il timer accanto.
  - Le categorie sono un elenco numerato in testo normale, leggibile.
  - Stop! è rosso pieno, Pausa è contornato.
- **Dado:** scelta tra 1 e 2 dadi come interruttore; dadi con contorno e puntini arancio con bagliore; totale grande; «LANCIA» come principale.
- **1-2-3 Contatto:** stessi passaggi di oggi (custode, parola segreta, conferma, nuovo custode) con lo stile giallo. Le lettere svelate stanno in caselle con cornice e bagliore.
- **Pacchetti e Impostazioni:**
  - Stile neutro (grigio e ciano), con meno bagliore: si usano poco e servono a leggere e scrivere.
  - Le conferme di eliminazione o reset usano `--bad`.
  - Le domande «Abbandonare la partita?» e simili usano `.ask` e `.btn.danger` con i nuovi colori.

### Testi delle tessere in Home

| Gioco | Riga | Giocatori |
|---|---|---|
| Guess the Word | Mimo · Disegno · Taboo (testo di oggi, un test lo controlla) | 4+ |
| Intesa Vincente | Indovina la parola, una parola per volta | 4+ |
| 1-2-3 Contatto | Indovina la parola segreta del custode | 3+ |
| Paroliere | Trova più parole nella griglia | 2+ |
| Nomi Cose Città | Una lettera, tante categorie | 2+ |
| Dado | Uno o due dadi | — |

I minimi sono *una mia stima*: il builder li controlla con i minimi impostati nel Setup di ogni gioco, e se il Setup ne fissa uno diverso vale quello del Setup.

## Chiarimenti dopo la revisione (scelte mie)

- **Colore delle squadre e dei giocatori:** si ricava dalla posizione nell'elenco, solo CSS, senza toccare i dati salvati. La palette è di 6 colori che si ripetono: ciano, verde, magenta, giallo, arancio, viola. Il colore serve per pallino, nome nel turno e barretta della classifica.
- **Dado:** `dado` entra solo in `TileId` e `THEMES`, non in `GameId`.
- **Turno, Passa il telefono e Classifica** non hanno Indietro: tengono `ExitGame` e gli stessi pulsanti di oggi, cambiano solo stile e ordine.
- **Testo sui colori pieni:** sempre la ink scura della tabella, anche sul rosso (`--bad-ink: #3d0000`), sul verde (`#0b3d00`) e sul giallo (`#3d3700`). L'unica eccezione è NCC (viola), con ink chiara su tessere, pulsante principale e chip accese.
- **Pulsante principale:** nel Turno è «✓ Indovinata», in NCC durante il turno è «Stop!» (rosso pieno). Sono le uniche schermate con il principale non nel colore del gioco.
- **«Si vince a N punti»:** si mostra solo se dalla configurazione della partita si capisce che finisce a punti. Altrimenti si omette.
- **Soglia del timer:** diventa giallo quando mancano 10 secondi oppure il 15% della durata, dei due il valore più piccolo. Vale per Turno, Paroliere e NCC.

## Cosa resta al builder

- I valori di spaziature e raggi, la misura esatta del bagliore e la tonalità delle ink che passano il contrasto.
- Come organizzare le classi condivise in `app.css`, purché il bagliore e il pulsante principale si regolino in un solo posto.
- La soglia del timer, entro la regola qui sopra.
- Le icone Tabler più adatte, dove ne serve una nuova (ad esempio per Passa il telefono).
- Una verifica finale nel browser a 375×812 di tutte le schermate elencate, con uno screenshot di ognuna.
