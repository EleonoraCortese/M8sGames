<script lang="ts">
  import { onMount } from 'svelte';
  import { app, drawWord, reportWord } from '../lib/store.svelte';
  import { passesLeft, recordOutcome, showsForbidden, skipCurrent, timeUp, turnOutcomes } from '../lib/games/session';
  import { isWarning, pause, remainingMs, resume } from '../lib/games/timer';
  import { THEMES, teamColor } from '../lib/games/theme';
  import { MODES } from '../lib/games/modes';
  import Icon from '../components/Icon.svelte';
  import type { Outcome } from '../lib/types';
  import { fitFontSize } from '../lib/fit';
  import { beep, buzz, keepAwake } from '../lib/device';
  import ExitGame from './game/ExitGame.svelte';
  import { onBack } from '../lib/backnav.svelte';

  const session = $derived(app.session!);
  const name = $derived(session.settings.participants[session.turnIndex % session.settings.participants.length]);
  const team = $derived(teamColor(session.turnIndex % session.settings.participants.length));
  const paused = $derived(session.timer?.pausedRemainingMs != null);
  const left = $derived(passesLeft(session));

  let now = $state(Date.now());
  let confirming = $state(false);
  let exiting = $state(false);
  let areaWidth = $state(0);
  let lockedUntil = 0; // double-tap guard: answers ignored until this time

  const wordText = $derived(session.current ? session.current.w + (session.current.d === 3 ? ' ★' : '') : '');
  // 40px = padding della cornice; il carattere neon è più largo di quello di sistema.
  const wordSize = $derived(fitFontSize(wordText, 3.2, Math.max(0, areaWidth - 40), { charEm: 0.72 }));
  const forbidden = $derived(showsForbidden(session) ? (session.current?.t ?? []) : []);

  const ms = $derived(session.timer ? remainingMs(session.timer, now) : 0);
  const clock = $derived.by(() => {
    const total = Math.ceil(ms / 1000);
    const m = Math.floor(total / 60);
    return `${m}:${String(total % 60).padStart(2, '0')}`;
  });
  const totalMs = $derived(session.settings.seconds * 1000);
  const warn = $derived(!paused && isWarning(ms, totalMs));

  function check() {
    now = Date.now();
    const s = app.session;
    if (!s || s.phase !== 'turn' || !s.timer) return;
    if (remainingMs(s.timer, now) <= 0) {
      buzz();
      beep();
      app.session = timeUp(s);
    }
  }

  // "Indietro" del telefono: ferma il tempo e mostra la scelta Home / Abbandona.
  // Un secondo "indietro" chiude la scelta (resta in pausa).
  function phoneBack() {
    if (exiting) {
      exiting = false;
      return;
    }
    pauseNow();
    exiting = true;
  }
  function pauseNow() {
    if (!paused) togglePause();
    confirming = false;
  }

  onMount(() => {
    const offBack = onBack(phoneBack);
    const id = setInterval(check, 250);
    document.addEventListener('visibilitychange', check);
    let release: (() => void) | null = null;
    let gone = false;
    void keepAwake().then((r) => {
      if (gone) r();
      else release = r;
    });
    check();
    return () => {
      gone = true;
      offBack();
      clearInterval(id);
      document.removeEventListener('visibilitychange', check);
      release?.();
    };
  });

  function answer(o: Outcome) {
    if (paused || Date.now() < lockedUntil) return;
    if (o === 'pass' && passesLeft(app.session!) === 0) return;
    app.session = recordOutcome(app.session!, o, drawWord());
    lockedUntil = Date.now() + 300;
  }
  function report() {
    const cur = app.session?.current;
    confirming = false;
    if (!cur) return;
    reportWord(cur);
    app.session = skipCurrent(app.session!, drawWord());
  }
  function togglePause() {
    const s = app.session!;
    if (!s.timer) return;
    const t = Date.now();
    app.session = { ...s, timer: paused ? resume(s.timer, t) : pause(s.timer, t) };
    confirming = false;
  }

  const labels: Record<Outcome, string> = {
    correct: '✓ Indovinata',
    pass: '✗ Passa',
    taboo: 'Parola vietata −1',
  };
  function label(o: Outcome): string {
    if (o === 'pass' && left !== null) return `${labels.pass} (${left})`;
    return labels[o];
  }
</script>

<main class="turn">
  <header>
    <span class="who" style:color={team}>{name}</span>
    {#if session.settings.game === 'guess' && session.mode}
      <span class="mode" aria-label="Modalità del turno"><Icon name={THEMES[session.mode].icon} /> {MODES[session.mode].name}</span>
    {/if}
    <span class="clock" class:warn aria-label="Tempo rimasto">{clock}</span>
  </header>
  <div class="bar" class:warn><span style:width="{Math.min(100, (ms / totalMs) * 100)}%"></span></div>

  <section class="word-area" bind:clientWidth={areaWidth}>
    {#if paused}
      <p class="paused">In pausa</p>
    {:else if session.current}
      <p class="word" style:font-size="{wordSize}rem">{wordText}</p>
      {#if forbidden.length}
        <ul class="forbidden" class:two={forbidden.length > 3}>
          {#each forbidden as f (f)}
            <li>{f}</li>
          {/each}
        </ul>
      {/if}
    {/if}
  </section>

  <section class="actions">
    {#if exiting}
      <ExitGame bind:open={exiting} back={false} />
    {:else if paused}
      <button class="btn primary big" onclick={togglePause}>Riprendi</button>
    {:else}
      <div class="main-buttons">
        {#each turnOutcomes(session) as o (o)}
          <button
            class="btn big {o}" class:good={o === 'correct'} class:outline={o === 'pass'} class:danger={o === 'taboo'}
            disabled={o === 'pass' && left === 0}
            onclick={() => answer(o)}>{label(o)}</button>
        {/each}
      </div>
      <div class="small-row">
        {#if confirming}
          <span>Segnalare la parola?</span>
          <button class="btn small" onclick={report}>Sì, segnala</button>
          <button class="btn small" onclick={() => (confirming = false)}>Annulla</button>
        {:else}
          <button class="btn small" onclick={() => (confirming = true)}>Segnala parola</button>
          <button class="btn small" onclick={togglePause}>Pausa</button>
          <ExitGame small bind:open={exiting} back={false} onopen={pauseNow} />
        {/if}
      </div>
    {/if}
  </section>
</main>

<style>
  /* Fixed to the viewport: header on top, buttons at the bottom, the word area takes what is left. */
  .turn {
    display: flex; flex-direction: column; gap: 0.5rem;
    height: 100vh; height: 100dvh; overflow: hidden;
    padding: calc(0.5rem + env(safe-area-inset-top)) calc(0.75rem + env(safe-area-inset-right))
      calc(0.5rem + env(safe-area-inset-bottom)) calc(0.75rem + env(safe-area-inset-left));
  }
  header { flex: none; display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; }
  /* Un nome lunghissimo va a capo invece di spingere fuori modalità e tempo. */
  .who { flex: 1 1 0; min-width: 0; overflow-wrap: anywhere; line-height: 1.1; font-family: var(--font-display); font-weight: 700; text-transform: uppercase; font-size: 1rem; text-shadow: 0 0 8px currentColor; }
  .mode { flex: none; display: inline-flex; align-items: center; gap: 0.3rem; color: var(--accent); font-family: var(--font-display); font-size: 0.85rem; text-transform: uppercase; }
  .clock { flex: none; font-family: var(--font-display); font-weight: 700; font-variant-numeric: tabular-nums; font-size: 1.8rem; color: #fafafa; }
  .bar { flex: none; height: 4px; border-radius: 2px; background: var(--surface-2); overflow: hidden; --c: var(--accent); }
  .bar.warn { --c: var(--warn); }
  .bar span { display: block; height: 100%; background: var(--c); box-shadow: 0 0 8px var(--c); }
  .word-area {
    flex: 1 1 0; min-height: 0; overflow: hidden; color: #fafafa; border-radius: 1.6rem; padding: 1rem;
    border: 2px solid var(--accent); background: color-mix(in srgb, var(--accent) 7%, var(--bg));
    box-shadow: 0 0 14px var(--accent), inset 0 0 14px color-mix(in srgb, var(--accent) 30%, transparent);
    display: flex; flex-direction: column; justify-content: center; align-items: stretch; gap: 0.6rem;
  }
  /* Size comes from fitFontSize: words shrink instead of breaking; break inside a word only as a last resort. */
  .word { font-family: var(--font-display); font-weight: 700; line-height: 1.1; margin: 0; overflow-wrap: break-word; word-break: normal; hyphens: none; }
  .paused { font-family: var(--font-display); font-size: 2.2rem; margin: 0; color: var(--muted); text-transform: uppercase; }
  .forbidden { list-style: none; margin: 0; padding: 0; font-size: 1.4rem; line-height: 1.2; color: #d4d4d8; font-weight: 600; text-decoration: line-through; text-decoration-color: var(--bad); text-decoration-thickness: 2px; display: grid; grid-template-columns: 1fr; gap: 0.15rem 0.75rem; }
  .forbidden.two { grid-template-columns: 1fr 1fr; font-size: 1.05rem; }
  .actions { flex: none; display: flex; flex-direction: column; gap: 0.5rem; }
  .main-buttons { display: flex; flex-direction: column; gap: 0.5rem; }
  .big { min-height: 68px; font-size: 1.3rem; padding: 0.4rem 1rem; }
  .big.correct { order: 3; min-height: 84px; font-size: 1.5rem; }
  .big.pass { --accent: var(--bad); font-family: var(--font-display); text-transform: uppercase; }
  .small-row { display: flex; gap: 0.5rem; align-items: center; justify-content: center; }
  .small-row span { font-size: 0.8rem; color: #d4d4d4; }
  .btn.small { flex: 1; min-height: 52px; font-size: 0.8rem; line-height: 1.15; padding: 0.3rem 0.5rem; color: var(--muted); }
</style>
