# Guess the Word — documento di progetto (evolutiva 1)

Data: 2026-12-18
Si appoggia a: `2026-12-05-funny-games-design.md` (l'app, ora "M8s Games").

## Intento e perché

Mimo, Disegno e Taboo oggi sono tre giochi separati, ma si giocano con lo stesso materiale (parole, squadre, timer, punti). L'utente vuole un solo gioco, "Guess the Word", personalizzabile serata per serata: si scelgono le modalità con cui far indovinare (ad esempio senza fogli si toglie il disegno), e un dado a 6 facce decide la modalità di ogni turno. Telefono sulla fronte viene tolto perché è una replica del mimo.

È la prima di una serie di evolutive, da fare una alla volta. Le successive (Paroliere, Nomi Cose Città e altri giochi ispirati agli screenshot dell'utente) non fanno parte di questo documento.

## Obiettivi

- Nuovo gioco **Guess the Word** al posto di Mimo, Disegno e Taboo.
- In impostazione si sceglie quali modalità usare: Mimo, Disegno, Taboo (almeno una).
- **Dado delle modalità** a 6 facce, tirato all'inizio di ogni turno:
  - 3 modalità: 2 facce ciascuna;
  - 2 modalità: 2 facce ciascuna più 2 facce "Scegli tu": il giocatore sceglie lui la modalità per quel turno, tra quelle attive;
  - 1 modalità: il dado non si usa.
- Il turno segue la modalità uscita:
  - la parola si pesca solo tra quelle adatte a quella modalità (campo `g` del dizionario);
  - pulsanti e punteggi sono quelli della modalità: Taboo mostra le parole vietate e ha "Parola vietata" (−1 di default), Mimo e Disegno no.
- **Telefono sulla fronte rimosso.**
- **Intesa Vincente resta un gioco a parte**, invariato (decisione dell'utente).
- **1-2-3 Contatto resta esattamente com'è.**
- Il dado generico (1 o 2 dadi) resta disponibile da solo in Home.

## Non obiettivi

- Nuovi giochi (Paroliere, Nomi Cose Città, Spia, ecc.): evolutive successive.
- Durate diverse per modalità.
- Modifiche al dizionario.

## Anti-obiettivi

- Pescare una parola non adatta alla modalità uscita (es. una parola astratta da mimare).
- Perdere una partita in corso salvata con il vecchio formato.
- Rendere l'inizio del turno lento: il tiro del dado deve essere un tocco.

## Approcci considerati

1. **Un nuovo gioco "Guess the Word" con un elenco di modalità; ogni turno ha la sua modalità** — *scelto*. Un'unica partita, un'unica classifica; il turno legge la modalità per pulsanti, punti e parole.
2. Tenere i tre giochi e passare dall'uno all'altro a ogni turno — scartato: spezza punteggi e classifica tra tre partite e complica il salvataggio.

## Come funziona

### Impostazione
Come oggi (squadre, durata, difficoltà, categorie, fine partita, regole) più la scelta delle modalità. **(Scelta del costruttore, approvata)** Una sola durata del turno per tutte le modalità. Il punteggio di "Parola vietata" resta configurabile come oggi in Taboo.

### Inizio turno (schermata di passaggio)
"Passa il telefono a Squadra Blu", poi il dado: si tocca, rotola brevemente e mostra la faccia uscita (icona e nome della modalità). Se esce "Scegli tu" compaiono i pulsanti delle modalità attive. Poi "Vai". Con una sola modalità la schermata resta come oggi, senza dado. Le facce del dado mostrano le icone delle modalità.

### Turno
**(Scelta del costruttore, approvata)** La carta della parola prende il colore della modalità: arancione mimo, azzurro disegno, rosa taboo. Pulsanti, parole vietate e punti seguono la modalità.

### Riepilogo e classifica
Come oggi. Il riepilogo indica la modalità del turno.

### Home
**(Scelta del costruttore, approvata)** Tessere: Guess the Word, Intesa Vincente, 1-2-3 Contatto, più la tessera Dado.

## Lasciato al costruttore

- Struttura del codice, forma dei dati salvati e conversione dei dati vecchi: una partita in corso di Mimo/Disegno/Taboo diventa una partita Guess the Word con quella sola modalità; una partita in corso di Telefono sulla fronte viene scartata senza errori; le impostazioni salvate dei tre giochi diventano quelle di Guess the Word.
- Colore e icona della tessera Guess the Word.
- Grafica del dado delle modalità, coerente con il resto dell'app (minimal, icone a linea).
