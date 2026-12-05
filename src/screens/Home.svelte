<script lang="ts">
  import { GAMES } from '../lib/games/registry';
  import { resumeAfterReload } from '../lib/games/session';
  import type { WordGame } from '../lib/types';
  import { app } from '../lib/store.svelte';

  const order: WordGame[] = ['mimo', 'disegno', 'taboo', 'intesa', 'fronte'];
  const resumable = $derived(app.session !== null && app.session.phase !== 'finished');

  function open(g: WordGame) {
    app.setupGame = g;
    app.screen = 'setup';
  }
  function resume() {
    if (!app.session) return;
    app.session = resumeAfterReload(app.session);
    app.screen = 'game';
  }
</script>

<main>
  <h1>Funny Games</h1>
  {#if resumable}
    <button class="btn primary resume" onclick={resume}>Riprendi partita</button>
  {/if}
  {#each order as g (g)}
    <button class="card" onclick={() => open(g)}>
      <strong>{GAMES[g].name}</strong>
      <span>{GAMES[g].description}</span>
    </button>
  {/each}
  <button class="card" onclick={() => (app.screen = 'contatto')}>
    <strong>1-2-3 Contatto</strong>
    <span>Il custode scrive una parola, gli altri la indovinano lettera per lettera</span>
  </button>
  <button class="btn" onclick={() => (app.screen = 'packs')}>Pacchetti</button>
  <button class="btn nav" onclick={() => (app.screen = 'settings')}>Impostazioni</button>
</main>

<style>
  main { text-align: left; }
  h1 { text-align: center; }
  .resume { margin-bottom: 1rem; }
  .nav { margin-top: 0.75rem; }
</style>
