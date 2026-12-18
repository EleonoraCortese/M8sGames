# Paroliere — documento di progetto (evolutiva 2)

Data: 2026-12-18
Si appoggia a: `2026-12-05-funny-games-design.md` (l'app "M8s Games").

## Intento e perché

È un nuovo gioco da tavolo, pensato per la stessa serata degli altri. L'app fa solo da "vassoio con i dadi": mostra una griglia di lettere e un timer. Ognuno scrive le parole che trova sul proprio foglio o telefono. L'app non controlla le parole e non tiene i punti (decisione dell'utente).

## Obiettivi

- Griglia 4×4 di lettere, estratte con pesi vicini alla frequenza delle lettere in italiano, con abbastanza vocali da formare parole. "Qu" occupa una sola casella.
- Timer di default 3 minuti, modificabile prima di iniziare. Allo scadere: suono e vibrazione. Lo schermo resta acceso mentre il timer corre.
- La griglia resta coperta finché non si preme "Via", così nessuno parte in vantaggio. A tempo scaduto resta visibile, per controllare le parole.
- "Nuova griglia" prepara la mano successiva, con la griglia di nuovo coperta.
- Pausa e ripresa del timer.
- Il telefono sta fermo al centro del tavolo: **nessuna rotazione** della griglia (decisione dell'utente). Le lettere devono essere grandi.

## Non obiettivi

- Controllare se le parole sono valide, contare i punti, tenere una classifica.
- Griglie di altre dimensioni.
- Funzioni di rotazione.

## Anti-obiettivi

- Griglie quasi senza vocali o piene di lettere rare (J, K, W, X, Y non esistono nel gioco).
- Mostrare la griglia prima del via.
- Lo schermo che si spegne durante la mano.

## Approcci considerati

C'è una sola strada sensata: una schermata autonoma, come 1-2-3 Contatto, che riusa il timer già esistente (`lib/games/timer.ts`) e gli avvisi di fine tempo (`lib/device.ts`). Agganciarla al motore delle partite a squadre non avrebbe senso: lì ci sono turni e punti, qui no.

## Come funziona

- **Home** — **(scelta del costruttore)** una nuova tessera "Paroliere", viola `#a78bfa` con testo `#2e1065` e icona `grid-4x4`. Le tessere piccole diventano Intesa | Contatto e Paroliere | Dado.
- **Schermata Paroliere:**
  - In alto "Indietro" e il titolo.
  - Prima del via: i pulsanti della durata (1, 2, 3, 4 o 5 minuti, default 3), la griglia coperta e il pulsante "Via".
  - Durante la mano: il timer grande, la griglia scoperta e "Pausa". In pausa la griglia torna coperta, così nessuno la studia a tempo fermo.
  - A tempo scaduto: "Tempo scaduto", la griglia visibile e "Nuova griglia".
- **Lettere** — **(scelta del costruttore)** pesi per lettera presi dalla frequenza in italiano. Una griglia si accetta solo se ha da 5 a 8 vocali (Qu non conta come vocale) e al massimo 2 caselle uguali per lettera; se no si rigenera.
- **Salvataggio** — **(scelta del costruttore)** la mano non viene salvata: se si chiude l'app si riparte da una nuova griglia. La durata scelta resta salvata sul telefono.

## Lasciato al costruttore

- I pesi esatti delle lettere.
- La grafica della griglia, coerente con il resto dell'app.
