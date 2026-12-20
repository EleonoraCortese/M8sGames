<script lang="ts">
  import { onMount } from 'svelte';
  import { app } from '../lib/store.svelte';
  import { NCC_THEMES } from '../data/ncc';
  import { NCC_LETTERS, availablePhrases, drawCategories, drawLetter } from '../lib/ncc';
  import { isWarning, pause, remainingMs, resume, startTimer, type TimerState } from '../lib/games/timer';
  import { beep, buzz, keepAwake, primeAudio } from '../lib/device';
  import Icon from '../components/Icon.svelte';
  import { onBack } from '../lib/backnav.svelte';

  type Phase = 'ready' | 'rolling' | 'running' | 'paused' | 'over';

  const MINUTES = [1, 2, 3, 4, 5];
  const ROLL_STEPS = 8;
  const ROLL_MS = 60;

  let phase = $state<Phase>('ready');
  let letter = $state('');
  let categories = $state<string[]>([]);
  let timer = $state<TimerState | null>(null);
  let now = $state(Date.now());
  let ending = $state<'time' | 'stop'>('time');

  const enough = $derived(availablePhrases(app.ncc.off).length >= app.ncc.count - 1);
  const ms = $derived(timer ? remainingMs(timer, now) : app.ncc.seconds * 1000);
  const clock = $derived.by(() => {
    const total = Math.ceil(ms / 1000);
    return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
  });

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

  function finish(reason: 'time' | 'stop') {
    if (phase !== 'running' && phase !== 'paused') return;
    ending = reason;
    go('over');
    unlock();
    buzz();
    beep();
  }

  function check() {
    now = Date.now();
    if (phase === 'running' && timer && remainingMs(timer, now) <= 0) finish('time');
  }

  let rollId: ReturnType<typeof setInterval> | null = null;
  function start() {
    if (phase !== 'ready' || !enough || tooSoon()) return;
    primeAudio();
    go('rolling');
    let steps = 0;
    rollId = setInterval(() => {
      letter = NCC_LETTERS[Math.floor(Math.random() * NCC_LETTERS.length)];
      if (++steps < ROLL_STEPS) return;
      clearInterval(rollId!);
      rollId = null;
      const r = drawLetter(app.ncc.used);
      letter = r.letter;
      app.ncc.used = r.used;
      categories = drawCategories(app.ncc.count, app.ncc.off);
      now = Date.now();
      timer = startTimer(now, app.ncc.seconds);
      go('running');
      lock();
    }, ROLL_MS);
  }

  function stop() {
    if (tooSoon()) return;
    check();
    finish('stop');
  }

  function doPause() {
    check(); // se il tempo è appena scaduto, il turno finisce invece di andare in pausa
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

  function newTurn() {
    if (phase !== 'over' || tooSoon()) return;
    timer = null;
    categories = [];
    letter = '';
    go('ready');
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
    app.ncc.seconds = m * 60;
  }
  function changeCount(d: number) {
    app.ncc.count = Math.min(10, Math.max(3, app.ncc.count + d));
  }
  function toggleTheme(id: string, on: boolean) {
    app.ncc.off = on ? app.ncc.off.filter((x) => x !== id) : [...app.ncc.off, id];
  }

  onMount(() => {
    const id = setInterval(check, 250);
    document.addEventListener('visibilitychange', check);
    return () => {
      clearInterval(id);
      if (rollId) clearInterval(rollId);
      document.removeEventListener('visibilitychange', check);
      unlock();
    };
  });
</script>

<main class="ncc">
  <button class="back" onclick={goBack}><Icon name="arrow-left" /> Indietro</button>
  {#if phase === 'ready'}
    <h1>Nomi Cose Città</h1>

    <section>
      <h2>Durata</h2>
      <div class="seg" role="group" aria-label="Durata">
        {#each MINUTES as m (m)}
          {@const on = app.ncc.seconds === m * 60}
          <button class:on aria-pressed={on} onclick={() => setMinutes(m)}>{m} min</button>
        {/each}
      </div>
    </section>

    <section>
      <h2>Categorie</h2>
      <div class="stepper">
        <button aria-label="Meno categorie" disabled={app.ncc.count <= 3} onclick={() => changeCount(-1)}>−</button>
        <span>{app.ncc.count} categorie</span>
        <button aria-label="Più categorie" disabled={app.ncc.count >= 10} onclick={() => changeCount(1)}>+</button>
      </div>
    </section>

    <section>
      <h2>Temi</h2>
      <div class="chips">
        {#each NCC_THEMES as t (t.id)}
          <label class="chip">
            <input
              type="checkbox"
              checked={!app.ncc.off.includes(t.id)}
              onchange={(e) => toggleTheme(t.id, e.currentTarget.checked)}
            />
            <span>{t.name}</span>
          </label>
        {/each}
      </div>
    </section>

    {#if !enough}
      <p class="notice">Troppo pochi temi per {app.ncc.count} categorie: accendine altri o scegli meno categorie</p>
    {/if}

    <div class="actions">
      <button class="btn primary" disabled={!enough} onclick={start}><Icon name="play" /> Via</button>
    </div>
  {:else}
    <div class="top">
      <span class="letter" class:rolling={phase === 'rolling'} aria-label={phase === 'paused' ? undefined : 'Lettera'}>
        {phase === 'paused' ? '?' : letter}
      </span>
      {#if phase === 'over'}
        <p class="end" role="status">{ending === 'stop' ? 'Stop!' : 'Tempo scaduto'}</p>
      {:else if phase !== 'rolling'}
        <p class="clock" class:warn={phase === 'running' && isWarning(ms, app.ncc.seconds * 1000)}>{clock}</p>
      {/if}
    </div>

    {#if phase === 'paused'}
      <div class="covered">In pausa</div>
    {:else if phase !== 'rolling'}
      <ol class="cats">
        {#each categories as c, i (i)}
          <li class:classic={i === 0}>{c}</li>
        {/each}
      </ol>
    {/if}

    <div class="actions">
      {#if leaving}
      <p class="ask">Abbandonare la partita?</p>
      <div class="pair">
        <button class="btn danger" onclick={() => (app.screen = 'home')}>Esci</button>
        <button class="btn" onclick={() => (leaving = false)}>Annulla</button>
      </div>
    {:else if phase === 'running'}
        <div class="pair">
          <button class="btn outline" onclick={doPause}><Icon name="pause" /> Pausa</button>
          <button class="btn danger stop" onclick={stop}><Icon name="hand-stop" /> Stop!</button>
        </div>
      {:else if phase === 'paused'}
        <div class="pair">
          <button class="btn primary" onclick={doResume}><Icon name="play" /> Riprendi</button>
          <button class="btn outline stop-off" onclick={stop}><Icon name="hand-stop" /> Stop!</button>
        </div>
      {:else if phase === 'over'}
        <button class="btn primary" onclick={newTurn}><Icon name="refresh" /> Nuovo turno</button>
      {/if}
    </div>
  {/if}
</main>

<style>
  .ncc { text-align: left; display: flex; flex-direction: column; min-height: 100vh; min-height: 100dvh; gap: 0.75rem; }
  .back { align-self: flex-start; background: none; border: 0; padding: 0.5rem 0; font-size: 0.95rem; display: inline-flex; align-items: center; gap: 0.35rem; }
  h1 { margin: 0; }
  h2 { margin: 0 0 0.4rem; font-size: 0.75rem; font-weight: 600; letter-spacing: 0.12em; color: var(--muted); }
  .seg { display: grid; grid-template-columns: repeat(var(--n, 5), 1fr); gap: 0.4rem; }
  .seg button {
    border: 2px solid color-mix(in srgb, var(--accent) 60%, transparent); border-radius: 0.8rem; min-height: 48px;
    background: none; color: var(--accent); font-family: var(--font-display); font-size: 0.9rem; font-weight: 700; padding: 0;
  }
  .seg button.on { background: var(--accent); border-color: var(--accent); color: var(--accent-ink); box-shadow: 0 0 5px color-mix(in srgb, var(--accent) 60%, transparent); }
  .stepper { display: grid; grid-template-columns: 56px 1fr 56px; align-items: center; gap: 0.4rem; }
  .stepper span { text-align: center; font-family: var(--font-display); font-size: 1.1rem; font-weight: 700; }
  .stepper button { min-height: 48px; border: 2px solid var(--accent); border-radius: 0.8rem; background: none; color: var(--accent); font-size: 1.5rem; }
  .stepper button:disabled { opacity: 0.35; }
  .chips { display: flex; flex-wrap: wrap; gap: 0.5rem; }
  .chip { position: relative; padding: 0; border: 0; background: none; box-shadow: none; }
  .chip input { position: absolute; opacity: 0; inset: 0; width: 100%; height: 100%; margin: 0; cursor: pointer; }
  .chip span { display: inline-block; padding: 0.55rem 0.9rem; border-radius: 0.8rem; border: 2px solid var(--line); color: var(--muted); font-weight: 700; font-size: 0.95rem; }
  .chip input:checked + span { background: color-mix(in srgb, var(--accent) 18%, var(--bg)); border-color: var(--accent); color: #fafafa; box-shadow: 0 0 5px color-mix(in srgb, var(--accent) 60%, transparent); }
  .chip input:focus-visible + span { outline: 2px solid #fafafa; outline-offset: 2px; }
  .notice { margin: 0; color: var(--warn); font-size: 0.95rem; }
  .top { display: flex; align-items: center; gap: 1rem; }
  .letter {
    width: 4.8rem; aspect-ratio: 1; flex: none; display: flex; align-items: center; justify-content: center;
    border-radius: 1.2rem; border: 2px solid var(--accent); background: color-mix(in srgb, var(--accent) 10%, var(--bg)); color: #fafafa;
    box-shadow: 0 0 14px var(--accent), inset 0 0 12px color-mix(in srgb, var(--accent) 35%, transparent);
    font-family: var(--font-display); font-size: 3rem; font-weight: 700; transition: transform 0.1s;
  }
  .letter.rolling { transform: rotate(-8deg) scale(0.94); }
  .clock { margin: 0; font-size: 2.6rem; font-family: var(--font-display); font-weight: 700; font-variant-numeric: tabular-nums; color: var(--accent); text-shadow: 0 0 12px var(--accent); }
  .end { margin: 0; font-family: var(--font-display); font-size: 1.8rem; font-weight: 700; text-transform: uppercase; color: var(--bad); text-shadow: 0 0 12px var(--bad); }
  .cats { margin: 0; padding: 0; list-style: none; counter-reset: c; display: flex; flex-direction: column; gap: 0.3rem; }
  .cats li {
    counter-increment: c; display: flex; gap: 0.6rem; align-items: baseline;
    padding: 0.45rem 0.75rem; border-radius: 0.8rem; background: var(--surface); border: 1px solid var(--line); font-size: 1rem; font-weight: 600; line-height: 1.25;
  }
  .cats li::before { content: counter(c); color: var(--accent); font-family: var(--font-display); font-weight: 700; min-width: 1.2em; }
  .cats li.classic { border: 2px solid var(--accent); }
  .covered {
    flex: 1; min-height: 12rem; display: flex; align-items: center; justify-content: center;
    color: var(--muted); font-size: 1.1rem; text-transform: uppercase; letter-spacing: 0.1em; border: 2px dashed var(--line); border-radius: 1.25rem;
  }
  .actions {
    /* Si allarga sopra il margine in basso della pagina: i pulsanti restano sopra la barretta dell'iPhone anche mentre si scorre. */
    position: sticky; bottom: 0; margin-top: auto; margin-bottom: calc(-1rem - env(safe-area-inset-bottom));
    padding: 0.5rem 0 calc(1rem + env(safe-area-inset-bottom)); display: flex; flex-direction: column; gap: 0.5rem;
    background: linear-gradient(to bottom, transparent, var(--bg) 35%);
  }
  .pair { display: grid; grid-template-columns: 1fr 2fr; gap: 0.5rem; }
  .actions .btn { display: inline-flex; align-items: center; justify-content: center; gap: 0.4rem; }
  .stop { font-size: 1.3rem; }
  .stop-off { --accent: var(--bad); }
</style>
