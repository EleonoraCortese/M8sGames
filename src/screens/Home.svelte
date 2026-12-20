<script lang="ts">
  import { GAMES } from '../lib/games/registry';
  import { resumeAfterReload } from '../lib/games/session';
  import type { GameId, WordGame } from '../lib/types';
  import { app } from '../lib/store.svelte';
  import { THEMES, themeStyle } from '../lib/games/theme';
  import Icon from '../components/Icon.svelte';

  const order: GameId[] = ['intesa', 'contatto'];
  const short: Record<GameId, string> = {
    guess: 'Guess the Word', intesa: 'Intesa Vincente', contatto: '1-2-3 Contatto',
  };
  const resumable = $derived(app.session !== null && app.session.phase !== 'finished');

  function open(g: GameId) {
    if (g === 'contatto') { app.screen = 'contatto'; return; }
    app.setupGame = g as WordGame;
    app.screen = 'setup';
  }
  function resume() {
    if (!app.session) return;
    app.session = resumeAfterReload(app.session);
    app.screen = 'game';
  }
</script>

<main>
  <p class="kicker">M8s Inc.</p>
  <h1>M8s Games</h1>
  {#if resumable}
    <button class="btn primary resume" onclick={resume}><Icon name="play" /> Riprendi partita</button>
  {/if}
  <button class="tile hero" style={themeStyle('guess')} onclick={() => open('guess')}>
    <Icon name={THEMES.guess.icon} size="2rem" />
    <span class="name">{short.guess}</span>
    <span class="sub">Mimo · Disegno · Taboo</span>
  </button>
  <div class="grid">
    {#each order as g (g)}
      <button class="tile" style={themeStyle(g)} onclick={() => open(g)}
        aria-label={g === 'contatto' ? '1-2-3 Contatto' : GAMES[g].name}>
        <Icon name={THEMES[g].icon} size="1.6rem" />
        <span>{short[g]}</span>
      </button>
    {/each}
    <button class="tile" style={themeStyle('paroliere')} onclick={() => (app.screen = 'paroliere')}>
      <Icon name={THEMES.paroliere.icon} size="1.6rem" />
      <span>Paroliere</span>
    </button>
    <button class="tile" style={themeStyle('ncc')} onclick={() => (app.screen = 'ncc')}>
      <Icon name={THEMES.ncc.icon} size="1.6rem" />
      <span>Nomi Cose Città</span>
    </button>
  </div>
  <button class="tile dice" onclick={() => (app.screen = 'dado')}>
    <Icon name="dice" size="1.6rem" />
    <span>Dado</span>
  </button>
  <div class="row">
    <button class="btn" onclick={() => (app.screen = 'packs')}><Icon name="package" /> Pacchetti</button>
    <button class="btn" onclick={() => (app.screen = 'settings')}><Icon name="settings" /> Impostazioni</button>
  </div>
</main>

<style>
  main { text-align: left; }
  .kicker { margin: 0.75rem 0 0; font-size: 0.75rem; letter-spacing: 0.06em; color: var(--muted); }
  h1 { margin: 0.1rem 0 1.25rem; font-size: 2.4rem; line-height: 1; }
  .resume { margin-bottom: 0.75rem; }
  .tile.hero { width: 100%; aspect-ratio: auto; min-height: 11rem; margin-bottom: 0.6rem; justify-content: flex-end; gap: 0.2rem; }
  .hero :global(.icon) { margin-bottom: auto; }
  .hero .name { font-size: 1.7rem; line-height: 1; }
  .hero .sub { font-size: 0.85rem; font-weight: 600; opacity: 0.75; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 0.6rem; }
  .tile {
    display: flex; flex-direction: column; justify-content: space-between; align-items: flex-start;
    aspect-ratio: 1 / 0.9; padding: 1rem; border: 0; border-radius: 1.4rem; text-align: left;
    background: var(--accent); color: var(--accent-ink); font-size: 1.05rem; font-weight: 700; line-height: 1.15;
    transition: transform 0.1s;
  }
  .tile:active { transform: scale(0.97); }
  .tile.dice {
    width: 100%; margin-top: 0.6rem; aspect-ratio: auto; flex-direction: row; align-items: center; justify-content: flex-start; gap: 0.75rem;
    background: #fafafa; color: #0a0a0a;
  }
  .row { display: grid; grid-template-columns: 1fr 1fr; gap: 0.6rem; margin-top: 0.6rem; }
  .row .btn { font-size: 0.95rem; }
</style>
