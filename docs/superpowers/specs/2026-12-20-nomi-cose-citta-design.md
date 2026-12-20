# Nomi Cose Città: design

## Perché

È la terza evolutiva di M8s Games, l'app italiana e offline per le serate tra amici (giovani adulti: skate, serate, università, lavoro).

Il gioco è il classico Nomi Cose Città, rifatto nello stile dell'app:
- l'app estrae la lettera con un dado;
- propone colonne divertenti al posto delle solite;
- tiene il tempo.

Ognuno scrive su carta o sul proprio telefono. Il telefono dell'app resta fermo al centro del tavolo.

## Obiettivi

- Prima di iniziare si sceglie:
  - la durata del turno;
  - il numero di categorie, fino a 10;
  - i temi da escludere, per esempio "Skate e strada" con un gruppo che non va in skate.
- A ogni turno:
  - un dado estrae la lettera;
  - compaiono la lettera e le categorie, e parte il tempo.
- Il turno finisce in uno di due modi, entrambi con suono e vibrazione:
  - il tempo scade;
  - qualcuno preme "Stop!", la regola classica di chi finisce per primo.
- Le categorie sono:
  - una classica, pescata a caso tra Un nome, Una cosa, Una città, Un animale, Un cibo;
  - le altre pescate dalla lista di 100 frasi approvata dall'utente (`nomi-cose-citta-categorie.md`, versione 2).

## Non obiettivi

- Nessun controllo delle risposte e nessun punteggio.
- Nessuna rotazione dello schermo.
- Nessuna categoria personalizzata scritta dai giocatori: non è stata chiesta.
- Il turno in corso non viene salvato se si esce o si ricarica la pagina.

## Da evitare

- Una schermata piena di comandi durante il turno: il turno mostra solo lettera, tempo, categorie e Stop.
- Frasi banali o legate ai social: la lista è stata scelta apposta.

## Approcci considerati

1. **Schema del Paroliere (scelto).** Una schermata unica con le fasi pronto, turno e fine. Riusa il timer a orari, il suono e la vibrazione, il blocco schermo e la protezione dal doppio tocco. Le frasi stanno in un file dati dell'app.
2. **Categorie dai pacchetti personalizzati.** È più flessibile, ma complica i pacchetti senza che sia stato chiesto. Scartato.
3. **Categorie prese dai temi del dizionario.** I temi del dizionario sono argomenti per estrarre parole, non colonne da riempire con una lettera. Scartato.

## Come funziona

### Schermata "pronto"

- **Durata:** pulsanti da 1 a 5 minuti, si parte da 2.
- **Categorie:** un contatore da 3 a 10, si parte da 6. Il numero include la categoria classica.
- **Temi:** 10 pulsanti, tutti accesi all'inizio, uno per sezione della lista: Skate e strada, Serate sfascio, Amici, Università, Lavoro, Cibo da sopravvivenza, Musica, Vita da grandi, Viaggi e vacanze, Per ridere.
  - Toccando un tema lo si spegne e le sue frasi non vengono più estratte.
  - Le categorie classiche non si possono spegnere.
  - Se i temi accesi hanno meno frasi di quelle che servono (numero di categorie − 1), compare il messaggio "Troppo pochi temi per N categorie: accendine altri o scegli meno categorie" e "Via" è disattivato.
- Durata, numero di categorie e temi spenti restano salvati sul telefono. Si salvano i temi **spenti**, così un tema aggiunto in futuro parte acceso.
- Sotto c'è il pulsante "Via".

### Turno

- "Via" fa partire il dado della lettera: circa mezzo secondo di facce che scorrono, come il dado delle modalità. Poi:
  - la lettera si ferma, grande;
  - compaiono le categorie numerate, la classica prima e poi le altre;
  - parte il tempo.
- La lettera e le categorie restano a schermo per tutto il turno.
- Sotto c'è un grande pulsante "Stop!" e accanto un pulsante "Pausa" (richiesto dall'utente). La pausa ferma il tempo e copre lettera e categorie finché non si preme "Riprendi", così nessuno scrive a tempo fermo.
- Lo schermo resta acceso finché il tempo corre.

### Fine del turno

- Succede quando il tempo scade o qualcuno preme "Stop!":
  - suono e vibrazione, una volta sola;
  - compare la scritta "Tempo scaduto" oppure "Stop!";
  - la lettera e le categorie restano visibili per confrontare le risposte.
- Il pulsante "Nuovo turno" riporta alla schermata "pronto", con le scelte già impostate.

### Lettere

- Le lettere sono A B C D E F G I L M N O P R S T U V Z. H, J, K, Q, W, X e Y sono escluse.
- Nella stessa serata una lettera non esce di nuovo finché non sono uscite tutte. Poi si ricomincia, evitando la lettera appena uscita.
- Le lettere già uscite si salvano sul telefono insieme alle scelte, così ricaricare la pagina non le rimette in gioco.

### Categorie del turno

- La classica è una a caso fra le 5.
- Le altre sono pescate a caso, senza ripetizioni nello stesso turno, dalle frasi dei temi accesi.

### Home

- Tessera "Nomi Cose Città": colore lime `#a3e635`, testo `#1a2e05`, icona `abc`.
- Le tessere piccole diventano:
  - Intesa | Contatto;
  - Paroliere | Nomi Cose Città;
  - Dado, su una riga intera bianca come prima del Paroliere.

## Vincoli

- Testi in italiano, nessuna emoji, stessa grafica "B" del resto dell'app (sfondo nero, tessere colorate, icone Tabler).
- Funziona offline (PWA). Va testata con i test dell'app (Vitest + Testing Library).
- La lista delle frasi è quella della versione 2, senza modifiche.

## Scelte lasciate a chi costruisce

Sono decisioni prese da me, non dall'utente:
- "Nuovo turno" passa dalla schermata "pronto" invece di partire subito, così si ha il tempo di preparare i fogli.
- La disposizione precisa del contatore e dei pulsanti dei temi.
- La "serata" delle lettere coincide con il giro completo: le lettere uscite si azzerano solo dopo che sono uscite tutte e 19.
- "Stop!" chiude il turno come se il tempo fosse scaduto: suono e vibrazione partono una volta sola e il tempo si ferma. Vale la stessa protezione dal doppio tocco del Paroliere.
