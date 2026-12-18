<script lang="ts">
  import { app, drawWord } from '../lib/store.svelte';
  import { beginTurn } from '../lib/games/session';
  import { primeAudio } from '../lib/device';
  import ExitGame from './game/ExitGame.svelte';

  const session = $derived(app.session!);
  const name = $derived(session.settings.participants[session.turnIndex % session.settings.participants.length]);

  let empty = $state(false);

  function go() {
    primeAudio();
    const word = drawWord();
    if (!word) {
      empty = true;
      return;
    }
    empty = false;
    app.session = beginTurn(app.session!, Date.now(), word);
  }
</script>

<main class="handoff">
  <p class="big">Passa il telefono a <strong>{name}</strong></p>
  {#if empty}
    <p class="error">Parole finite: cambia categorie o azzera le parole uscite</p>
  {/if}
  <button class="btn primary go" onclick={go}>Vai</button>
  <ExitGame />
</main>

<style>
  .handoff { display: flex; flex-direction: column; justify-content: center; min-height: 100vh; min-height: 100dvh; gap: 1.5rem; }
  .big { font-size: 2.2rem; line-height: 1.2; margin: 0; }
  .big strong { display: block; font-size: 3rem; color: var(--accent-soft); overflow-wrap: anywhere; }
  .go { min-height: 96px; font-size: 2rem; }
</style>
