// Il gesto / tasto "indietro" del telefono.
// Le schermate dell'app non sono pagine: senza una voce nella cronologia,
// "indietro" chiuderebbe l'app. Fuori dalla Home teniamo quindi una voce in più:
// "indietro" la consuma e noi decidiamo cosa fare (di solito tornare alla Home).
import { app } from './store.svelte';

type Handler = () => void;
const handlers: Handler[] = [];

const MARK = { m8s: true };
// true dopo un history.back() chiesto da noi, finché non arriva il suo popstate.
let dropping = false;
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
  else if (screen === 'home' && inner()) {
    // tornati con un pulsante: togliamo la voce in più
    dropping = true;
    history.back();
  }
}

function onPop() {
  if (dropping) {
    // è il back chiesto da noi; se nel frattempo è stata aperta un'altra schermata, le ridiamo la sua voce
    dropping = false;
    if (app.screen !== 'home') history.pushState(MARK, '');
    return;
  }
  if (app.screen === 'home') {
    // in Home su una voce in più (es. "Avanti" del browser): la togliamo
    if (inner()) {
      dropping = true;
      history.back();
    }
    return;
  }
  const h = handlers.at(-1);
  if (h) {
    history.pushState(MARK, ''); // restiamo dove siamo
    h();
    return;
  }
  app.screen = 'home';
}

export function installBackNav(): () => void {
  dropping = false;
  window.addEventListener('popstate', onPop);
  const stop = $effect.root(() => {
    $effect(() => sync(app.screen));
  });
  return () => {
    window.removeEventListener('popstate', onPop);
    stop();
  };
}
