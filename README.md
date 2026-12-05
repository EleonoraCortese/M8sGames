# Funny Games

Raccolta di giochi di società da fare in compagnia, tutto in italiano. Funziona interamente sul telefono, senza account e senza connessione: una volta installata, l'app si apre anche offline.

Link: https://eleonoracortese.github.io/M8sGames/

## I giochi

- **Mimo**: fai indovinare la parola alla tua squadra usando solo i gesti.
- **Disegno**: fai indovinare la parola alla tua squadra disegnando su carta.
- **Taboo**: fai indovinare la parola a parole, senza dire quelle vietate.
- **Intesa Vincente**: fai indovinare la parola con una sola parola per volta, con pochi passi a disposizione.
- **Telefono sulla fronte**: tieni il telefono sulla fronte e indovina la parola dagli indizi degli altri.
- **Contatto**: un giocatore sceglie una parola segreta e gli altri cercano di scoprirla lettera dopo lettera.

## Installazione

**Android (Chrome)**: apri il link, tocca il menu (tre puntini) e scegli "Installa app" oppure "Aggiungi a schermata Home".

**iPhone (Safari)**: apri il link, tocca Condividi e poi "Aggiungi alla schermata Home".

Su iPhone la vibrazione non è supportata e il suono non si sente con il silenzioso attivo.

## Sviluppo

```
npm install
npm run dev
npm test
```

Altri comandi utili: `npm run build` (build di produzione con service worker), `npm run check` (svelte-check), `npm run check:pwa` (verifica manifest e precache dopo la build), `npm run generate-pwa-assets` (rigenera le icone da `public/icon.svg`).

La pubblicazione su GitHub Pages è automatica a ogni push su `main` (vedi `.github/workflows/deploy.yml`).
