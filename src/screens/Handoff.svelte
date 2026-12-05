<script lang="ts">
  import { onDestroy } from 'svelte';
  import { app, drawWord } from '../lib/store.svelte';
  import { beginTurn } from '../lib/games/session';
  import { primeAudio } from '../lib/device';
  import ExitGame from './game/ExitGame.svelte';

  const session = $derived(app.session!);
  const name = $derived(session.settings.participants[session.turnIndex % session.settings.participants.length]);
  const isFronte = $derived(session.settings.game === 'fronte');

  let empty = $state(false);
  let countdown = $state<number | null>(null);
  let tick: ReturnType<typeof setInterval> | undefined;

  function go() {
    primeAudio();
    const word = drawWord();
    if (!word) {
      empty = true;
      return;
    }
    empty = false;
    if (!isFronte) {
      app.session = beginTurn(app.session!, Date.now(), word);
      return;
    }
    // Telefono sulla fronte: the holder must not see the word, so count down before showing it.
    countdown = 3;
    tick = setInterval(() => {
      if (countdown !== null && countdown > 1) {
        countdown -= 1;
        return;
      }
      clearInterval(tick);
      tick = undefined;
      if (app.session?.phase === 'handoff') app.session = beginTurn(app.session, Date.now(), word);
    }, 1000);
  }

  onDestroy(() => clearInterval(tick));
</script>

{#if countdown !== null}
  <main class="countdown">
    <p class="hint">Mettilo sulla fronte</p>
    <p class="num">{countdown}</p>
  </main>
{:else}
  <main class="handoff">
    <p class="handicon" aria-hidden="true">📱</p>
    <p class="big">Passa il telefono a <strong>{name}</strong></p>
    {#if isFronte}
      <p class="hint">Tienilo sulla fronte con lo schermo verso gli altri</p>
    {/if}
    {#if empty}
      <p class="error">Parole finite: cambia categorie o azzera le parole uscite</p>
    {/if}
    <button class="btn primary go" onclick={go}>Vai</button>
    <ExitGame />
  </main>
{/if}

<style>
  .handoff, .countdown { display: flex; flex-direction: column; justify-content: center; min-height: 100vh; min-height: 100dvh; gap: 1.5rem; }
  .handicon { font-size: 3.5rem; margin: 0; line-height: 1; }
  .big { font-size: 2.2rem; line-height: 1.2; margin: 0; }
  .big strong { display: block; font-size: 3rem; color: var(--accent-soft); overflow-wrap: anywhere; }
  .hint { font-size: 1.3rem; color: #d1d5db; margin: 0; }
  .go { min-height: 96px; font-size: 2rem; }
  .num { font-size: 8rem; font-weight: 800; margin: 0; color: var(--accent-soft); font-variant-numeric: tabular-nums; }
</style>
