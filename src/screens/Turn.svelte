<script lang="ts">
  import { onMount } from 'svelte';
  import { app, drawWord, reportWord } from '../lib/store.svelte';
  import { passesLeft, recordOutcome, showsForbidden, skipCurrent, timeUp, turnOutcomes } from '../lib/games/session';
  import { pause, remainingMs, resume } from '../lib/games/timer';
  import type { Outcome } from '../lib/types';
  import { fitFontSize } from '../lib/fit';
  import { beep, buzz, keepAwake } from '../lib/device';
  import ExitGame from './game/ExitGame.svelte';
  import { onBack } from '../lib/backnav.svelte';

  const session = $derived(app.session!);
  const name = $derived(session.settings.participants[session.turnIndex % session.settings.participants.length]);
  const paused = $derived(session.timer?.pausedRemainingMs != null);
  const left = $derived(passesLeft(session));

  let now = $state(Date.now());
  let confirming = $state(false);
  let exiting = $state(false);
  let areaWidth = $state(0);
  let lockedUntil = 0; // double-tap guard: answers ignored until this time

  const wordText = $derived(session.current ? session.current.w + (session.current.d === 3 ? ' ★' : '') : '');
  const wordSize = $derived(fitFontSize(wordText, 3.2, Math.max(0, areaWidth - 40))); // 40px = padding della carta
  const forbidden = $derived(showsForbidden(session) ? (session.current?.t ?? []) : []);

  const ms = $derived(session.timer ? remainingMs(session.timer, now) : 0);
  const clock = $derived.by(() => {
    const total = Math.ceil(ms / 1000);
    const m = Math.floor(total / 60);
    return `${m}:${String(total % 60).padStart(2, '0')}`;
  });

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
    <span class="who">{name}</span>
    <span class="clock" aria-label="Tempo rimasto">{clock}</span>
  </header>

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
            class="btn big {o}"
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
  header { flex: none; display: flex; justify-content: space-between; align-items: baseline; font-size: 0.9rem; color: var(--muted); }
  .clock { font-variant-numeric: tabular-nums; font-size: 1.2rem; color: #e5e5e5; }
  .word-area { flex: 1 1 0; min-height: 0; overflow: hidden; background: var(--accent); color: var(--accent-ink); border-radius: 1.6rem; padding: 1rem; display: flex; flex-direction: column; justify-content: center; align-items: stretch; gap: 0.6rem; }
  /* Size comes from fitFontSize: words shrink instead of breaking; break inside a word only as a last resort. */
  .word { font-weight: 800; line-height: 1.1; margin: 0; overflow-wrap: break-word; word-break: normal; hyphens: none; }
  .paused { font-size: 2.5rem; margin: 0; opacity: 0.6; }
  .forbidden { list-style: none; margin: 0; padding: 0; font-size: 1.4rem; line-height: 1.2; color: inherit; font-weight: 600; opacity: 0.8; text-decoration: line-through; text-decoration-thickness: 2px; display: grid; grid-template-columns: 1fr; gap: 0.15rem 0.75rem; }
  .forbidden.two { grid-template-columns: 1fr 1fr; font-size: 1.05rem; }
  .actions { flex: none; display: flex; flex-direction: column; gap: 0.5rem; }
  .main-buttons { display: flex; flex-direction: column; gap: 0.5rem; }
  .big { min-height: 68px; font-size: 1.4rem; padding: 0.4rem 1rem; }
  .big.correct { background: #fafafa; color: #0a0a0a; }
  .big.pass { background: var(--surface-2); }
  .big.taboo { background: #ef4444; color: #fff; }
  .small-row { display: flex; gap: 0.5rem; align-items: center; justify-content: center; }
  .small-row span { font-size: 0.8rem; color: #d4d4d4; }
  .btn.small { flex: 1; min-height: 52px; font-size: 0.8rem; line-height: 1.15; padding: 0.3rem 0.5rem; }
</style>
