<script lang="ts">
  import { GAMES } from '../lib/games/registry';
  import { resumeAfterReload } from '../lib/games/session';
  import type { WordGame } from '../lib/types';
  import { app } from '../lib/store.svelte';
  import { THEMES, themeStyle } from '../lib/games/theme';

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
  <h1>🎉 Funny Games</h1>
  {#if resumable}
    <button class="btn primary resume" onclick={resume}>▶️ Riprendi partita</button>
  {/if}
  {#each order as g (g)}
    <button class="card game" style={themeStyle(g)} onclick={() => open(g)}>
      <span class="icon" aria-hidden="true">{THEMES[g].icon}</span>
      <span class="text">
        <strong>{GAMES[g].name}</strong>
        <span>{GAMES[g].description}</span>
      </span>
    </button>
  {/each}
  <button class="card game" style={themeStyle('contatto')} onclick={() => (app.screen = 'contatto')}>
    <span class="icon" aria-hidden="true">{THEMES.contatto.icon}</span>
    <span class="text">
      <strong>1-2-3 Contatto</strong>
      <span>Il custode scrive una parola, gli altri la indovinano lettera per lettera</span>
    </span>
  </button>
  <button class="btn" onclick={() => (app.screen = 'packs')}>📦 Pacchetti</button>
  <button class="btn nav" onclick={() => (app.screen = 'settings')}>⚙️ Impostazioni</button>
</main>

<style>
  main { text-align: left; }
  h1 { text-align: center; }
  .resume { margin-bottom: 1rem; }
  .nav { margin-top: 0.75rem; }
  .game {
    display: flex; align-items: center; gap: 0.9rem;
    border-left: 6px solid var(--accent);
    background: linear-gradient(90deg, color-mix(in srgb, var(--accent) 22%, transparent), transparent 70%), #1f2937;
  }
  .game strong { color: var(--accent-soft); }
  .icon { font-size: 2.2rem; line-height: 1; flex: none; }
  .text { display: flex; flex-direction: column; min-width: 0; }
</style>
