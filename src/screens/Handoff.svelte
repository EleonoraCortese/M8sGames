<script lang="ts">
  import { app, drawWord } from '../lib/store.svelte';
  import { beginTurn } from '../lib/games/session';
  import { primeAudio } from '../lib/device';

  const session = $derived(app.session!);
  const name = $derived(session.settings.participants[session.turnIndex % session.settings.participants.length]);
  const isFronte = $derived(session.settings.game === 'fronte');

  function go() {
    primeAudio();
    app.session = beginTurn(app.session!, Date.now(), drawWord());
  }
</script>

<main class="handoff">
  <p class="big">Passa il telefono a <strong>{name}</strong></p>
  {#if isFronte}
    <p class="hint">Tienilo sulla fronte con lo schermo verso gli altri</p>
  {/if}
  <button class="btn primary go" onclick={go}>Vai</button>
</main>

<style>
  .handoff { display: flex; flex-direction: column; justify-content: center; min-height: 100vh; gap: 1.5rem; }
  .big { font-size: 2.2rem; line-height: 1.2; margin: 0; }
  .big strong { display: block; font-size: 3rem; color: #c4b5fd; word-break: break-word; }
  .hint { font-size: 1.3rem; color: #d1d5db; margin: 0; }
  .go { min-height: 96px; font-size: 2rem; }
</style>
