<script lang="ts">
  import { onMount } from 'svelte';
  import { app } from '../lib/store.svelte';
  import { generateGrid } from '../lib/paroliere';
  import { isWarning, pause, remainingMs, resume, startTimer, type TimerState } from '../lib/games/timer';
  import { beep, buzz, keepAwake, primeAudio } from '../lib/device';
  import Icon from '../components/Icon.svelte';
  import { onBack } from '../lib/backnav.svelte';

  type Phase = 'ready' | 'running' | 'paused' | 'over';

  const MINUTES = [1, 2, 3, 4, 5];

  let phase = $state<Phase>('ready');
  let cells = $state<string[]>(generateGrid());
  let timer = $state<TimerState | null>(null);
  let now = $state(Date.now());

  const visible = $derived(phase === 'running' || phase === 'over');
  const ms = $derived(timer ? remainingMs(timer, now) : app.paroliere.seconds * 1000);
  const clock = $derived.by(() => {
    const total = Math.ceil(ms / 1000);
    return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
  });

  // Schermo acceso solo mentre il tempo corre.
  let release: (() => void) | null = null;
  let lockWanted = false;
  function lock() {
    if (lockWanted) return;
    lockWanted = true;
    void keepAwake().then((r) => {
      if (lockWanted && !release) release = r;
      else r();
    });
  }
  function unlock() {
    lockWanted = false;
    release?.();
    release = null;
  }

  // Dopo ogni cambio di fase il pulsante nuovo compare nello stesso punto:
  // per un attimo ignoriamo i tocchi, così un doppio tocco non lo preme.
  const TAP_GUARD_MS = 400;
  let lastChange = 0;
  function go(next: Phase) {
    phase = next;
    lastChange = Date.now();
    leaving = false;
  }
  const tooSoon = () => Date.now() - lastChange < TAP_GUARD_MS;

  function check() {
    now = Date.now();
    if (phase !== 'running' || !timer) return;
    if (remainingMs(timer, now) <= 0) {
      go('over');
      unlock();
      buzz();
      beep();
    }
  }

  function start() {
    if (phase !== 'ready' || tooSoon()) return;
    primeAudio();
    now = Date.now();
    timer = startTimer(now, app.paroliere.seconds);
    go('running');
    lock();
  }

  function doPause() {
    if (phase !== 'running' || !timer || tooSoon()) return;
    timer = pause(timer, Date.now());
    go('paused');
    unlock();
  }

  function doResume() {
    if (phase !== 'paused' || !timer || tooSoon()) return;
    primeAudio();
    now = Date.now();
    timer = resume(timer, now);
    go('running');
    lock();
  }

  function newGrid() {
    if (tooSoon()) return;
    cells = generateGrid();
    timer = null;
    go('ready');
    unlock();
  }

  // Uscire a partita in corso: prima mettiamo in pausa e chiediamo.
  // Vale per "Indietro" e per l'indietro del telefono (un secondo indietro chiude la domanda).
  let leaving = $state(false);
  const inGame = $derived(phase === 'running' || phase === 'paused');
  function askLeave() {
    if (leaving) {
      leaving = false;
      return;
    }
    check(); // se il tempo è appena scaduto, il turno finisce e non c'è niente da chiedere
    if (phase === 'running' && timer) {
      timer = pause(timer, Date.now());
      go('paused');
      unlock();
    }
    if (phase === 'paused') leaving = true;
  }
  function goBack() {
    if (inGame) {
      if (!leaving) askLeave(); // il pulsante apre soltanto: un doppio tocco non richiude la domanda
    }
    else app.screen = 'home';
  }
  $effect(() => {
    if (inGame) return onBack(askLeave);
  });

  function setMinutes(m: number) {
    if (phase !== 'ready') return;
    app.paroliere.seconds = m * 60;
  }

  onMount(() => {
    const id = setInterval(check, 250);
    document.addEventListener('visibilitychange', check);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', check);
      unlock();
    };
  });
</script>

<main class="paroliere">
  <button class="back" onclick={goBack}><Icon name="arrow-left" /> Indietro</button>
  <h1>Paroliere</h1>

  {#if phase === 'ready'}
    <div class="seg" role="group" aria-label="Durata">
      {#each MINUTES as m (m)}
        {@const on = app.paroliere.seconds === m * 60}
        <button class:on aria-pressed={on} onclick={() => setMinutes(m)}>{m} min</button>
      {/each}
    </div>
  {:else}
    <p class="clock" class:over={phase === 'over'} class:warn={phase === 'running' && isWarning(ms, app.paroliere.seconds * 1000)} aria-live="polite">
      {phase === 'over' ? 'Tempo scaduto' : clock}
    </p>
  {/if}

  {#if visible}
    <div class="board" role="grid" aria-label="Griglia">
      {#each [0, 1, 2, 3] as r (r)}
        <div class="row" role="row">
          {#each cells.slice(r * 4, r * 4 + 4) as c, i (i)}
            <span class="cell" role="gridcell">{c}</span>
          {/each}
        </div>
      {/each}
    </div>
  {:else}
    <div class="board covered"><span>Griglia coperta</span></div>
  {/if}

  <div class="actions">
    {#if leaving}
      <p class="ask">Abbandonare la partita?</p>
      <div class="pair">
        <button class="btn danger" onclick={() => (app.screen = 'home')}>Esci</button>
        <button class="btn" onclick={() => (leaving = false)}>Annulla</button>
      </div>
    {:else if phase === 'ready'}
      <button class="btn primary" onclick={start}><Icon name="play" /> Via</button>
    {:else if phase === 'running'}
      <button class="btn outline" onclick={doPause}><Icon name="pause" /> Pausa</button>
    {:else if phase === 'paused'}
      <button class="btn primary" onclick={doResume}><Icon name="play" /> Riprendi</button>
      <button class="btn outline" onclick={newGrid}><Icon name="refresh" /> Nuova griglia</button>
    {:else}
      <button class="btn primary" onclick={newGrid}><Icon name="refresh" /> Nuova griglia</button>
    {/if}
  </div>
</main>

<style>
  .paroliere { text-align: left; display: flex; flex-direction: column; min-height: 100vh; min-height: 100dvh; gap: 0.75rem; }
  .back { align-self: flex-start; background: none; border: 0; padding: 0.5rem 0; font-size: 0.95rem; display: inline-flex; align-items: center; gap: 0.35rem; }
  h1 { margin: 0; }
  .seg { display: grid; grid-template-columns: repeat(var(--n, 5), 1fr); gap: 0.4rem; }
  .seg button {
    border: 2px solid color-mix(in srgb, var(--accent) 60%, transparent); border-radius: 0.8rem; min-height: 48px;
    background: none; color: var(--accent); font-family: var(--font-display); font-size: 0.9rem; font-weight: 700; padding: 0;
  }
  .seg button.on { background: var(--accent); border-color: var(--accent); color: var(--accent-ink); box-shadow: 0 0 10px var(--accent); }
  .clock { margin: 0; min-height: 56px; display: flex; align-items: center; justify-content: center; font-size: 2.8rem; font-family: var(--font-display); font-weight: 700; font-variant-numeric: tabular-nums; color: var(--accent); text-shadow: 0 0 12px var(--accent); }
  .clock.over { color: var(--bad); text-shadow: 0 0 12px var(--bad); font-size: 2rem; text-transform: uppercase; }
  .board { width: 100%; aspect-ratio: 1; display: flex; flex-direction: column; gap: 0.5rem; padding: 0.25rem; }
  .row { flex: 1; display: grid; grid-template-columns: repeat(4, 1fr); gap: 0.5rem; }
  .cell {
    display: flex; align-items: center; justify-content: center; border-radius: 0.9rem;
    border: 2px solid var(--accent); background: color-mix(in srgb, var(--accent) 8%, var(--bg)); color: #fafafa;
    box-shadow: 0 0 8px color-mix(in srgb, var(--accent) 70%, transparent), inset 0 0 8px color-mix(in srgb, var(--accent) 25%, transparent);
    font-family: var(--font-display); font-weight: 700; font-size: clamp(1.8rem, 11vw, 3.4rem);
  }
  .covered { align-items: center; justify-content: center; color: var(--muted); font-size: 1.1rem; text-transform: uppercase; letter-spacing: 0.1em; border: 2px dashed var(--line); border-radius: 1.25rem; }
  .actions { display: flex; flex-direction: column; gap: 0.5rem; margin-top: auto; padding-bottom: 0.5rem; }
  .pair { display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem; }
  .actions .btn { display: inline-flex; align-items: center; justify-content: center; gap: 0.4rem; }
</style>
