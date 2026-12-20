// Il gesto / tasto "indietro" del telefono.
// Le schermate dell'app non sono pagine: senza una voce nella cronologia,
// "indietro" chiuderebbe l'app. Fuori dalla Home teniamo quindi una voce in più:
// "indietro" la consuma e noi decidiamo cosa fare (di solito tornare alla Home).
import { app } from './store.svelte';

type Handler = () => void;
const handlers: Handler[] = [];

const MARK = { m8s: true };
const inner = () => (history.state as { m8s?: boolean } | null)?.m8s === true;

/** Una schermata che vuole gestire "indietro" da sé (es. chiedere conferma). Restituisce la funzione per smettere. */
export function onBack(h: Handler): () => void {
  handlers.push(h);
  return () => {
    const i = handlers.lastIndexOf(h);
    if (i >= 0) handlers.splice(i, 1);
  };
}

function sync(screen: string) {
  if (screen !== 'home' && !inner()) history.pushState(MARK, '');
  else if (screen === 'home' && inner()) history.back(); // tornati con un pulsante: togliamo la voce in più
}

function onPop() {
  if (app.screen === 'home') return; // è la voce in più che abbiamo tolto noi
  const h = handlers.at(-1);
  if (h) {
    history.pushState(MARK, ''); // restiamo dove siamo
    h();
    return;
  }
  app.screen = 'home';
}

export function installBackNav(): () => void {
  window.addEventListener('popstate', onPop);
  const stop = $effect.root(() => {
    $effect(() => sync(app.screen));
  });
  return () => {
    window.removeEventListener('popstate', onPop);
    stop();
  };
}
