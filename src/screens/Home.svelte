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
  /** Una riga per capire il gioco al volo, e quanti servono per giocarlo. */
  const blurb: Record<GameId | 'paroliere' | 'ncc', { line: string; players: string }> = {
    guess: { line: 'Mimo · Disegno · Taboo', players: '4+' },
    intesa: { line: 'Indovina la parola, una parola per volta', players: '4+' },
    contatto: { line: 'Indovina la parola segreta del custode', players: '3+' },
    paroliere: { line: 'Trova più parole nella griglia', players: '2+' },
    ncc: { line: 'Una lettera, tante categorie', players: '2+' },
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
  <h1 aria-label="M8s Games"><span class="m8s">M8S</span><span class="games">GAMES</span></h1>
  {#if resumable && app.session}
    <button class="btn primary resume" onclick={resume}>
      <Icon name="play" /> Riprendi partita
      <small>{short[app.session.settings.game]}</small>
    </button>
  {/if}
  <button class="tile hero" style={themeStyle('guess')} onclick={() => open('guess')}>
    <Icon name={THEMES.guess.icon} size="2rem" />
    <span class="name">{short.guess}</span>
    <span class="sub">{blurb.guess.line} <b>· {blurb.guess.players}</b></span>
  </button>
  <div class="grid">
    {#each order as g (g)}
      <button class="tile" style={themeStyle(g)} onclick={() => open(g)}
        aria-label={g === 'contatto' ? '1-2-3 Contatto' : GAMES[g].name}>
        <Icon name={THEMES[g].icon} size="1.6rem" />
        <span class="name">{short[g]}</span>
        <span class="sub">{blurb[g].line} <b>· {blurb[g].players}</b></span>
      </button>
    {/each}
    <button class="tile" style={themeStyle('paroliere')} onclick={() => (app.screen = 'paroliere')}>
      <Icon name={THEMES.paroliere.icon} size="1.6rem" />
      <span class="name">Paroliere</span>
      <span class="sub">{blurb.paroliere.line} <b>· {blurb.paroliere.players}</b></span>
    </button>
    <button class="tile" style={themeStyle('ncc')} onclick={() => (app.screen = 'ncc')}>
      <Icon name={THEMES.ncc.icon} size="1.6rem" />
      <span class="name">Nomi Cose Città</span>
      <span class="sub">{blurb.ncc.line} <b>· {blurb.ncc.players}</b></span>
    </button>
  </div>
  <button class="tile dice" style={themeStyle('dado')} onclick={() => (app.screen = 'dado')}>
    <Icon name="dice" size="1.6rem" />
    <span class="name">Dado</span>
    <span class="sub">Uno o due dadi</span>
  </button>
  <div class="row">
    <button class="btn" onclick={() => (app.screen = 'packs')}><Icon name="package" /> Pacchetti</button>
    <button class="btn" onclick={() => (app.screen = 'settings')}><Icon name="settings" /> Impostazioni</button>
  </div>
</main>

<style>
  main { text-align: left; }
  .kicker { margin: 0.75rem 0 0; font-size: 0.7rem; letter-spacing: 0.3em; text-transform: uppercase; color: var(--cyan); }
  h1 { margin: 0.2rem 0 1.25rem; font-size: 2.6rem; line-height: 0.9; text-shadow: none; display: flex; flex-direction: column; }
  .m8s { color: var(--good); text-shadow: 0 0 12px var(--good); }
  .games { color: #ff2bd6; font-style: italic; text-shadow: 0 0 12px #ff2bd6; }
  .resume { --accent: var(--good); --accent-ink: var(--good-ink); margin-bottom: 0.9rem; flex-wrap: wrap; }
  .resume small { width: 100%; font-family: system-ui, sans-serif; text-transform: none; letter-spacing: 0; font-size: 0.8rem; font-weight: 600; opacity: 0.8; }
  .tile {
    display: flex; flex-direction: column; justify-content: flex-end; align-items: flex-start; gap: 0.25rem;
    min-height: 9rem; padding: 0.9rem; border: 2px solid var(--accent); border-radius: 1.2rem; text-align: left;
    background: color-mix(in srgb, var(--accent) 8%, var(--bg)); color: #fafafa; line-height: 1.15;
    box-shadow: 0 0 12px color-mix(in srgb, var(--accent) 60%, transparent), inset 0 0 12px color-mix(in srgb, var(--accent) 20%, transparent);
    transition: transform 0.1s;
  }
  .tile :global(.icon) { color: var(--accent); margin-bottom: auto; filter: drop-shadow(0 0 6px var(--accent)); }
  .tile:active { transform: scale(0.97); }
  .name { font-family: var(--font-display); font-size: 1rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.03em; }
  .sub { font-size: 0.72rem; color: var(--muted); }
  .sub b { color: var(--accent); }
  .tile.hero { width: 100%; min-height: 10rem; margin-bottom: 0.6rem; }
  .hero .name { font-size: 1.6rem; color: var(--accent); text-shadow: 0 0 10px var(--accent); }
  .hero .sub { font-size: 0.85rem; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 0.6rem; }
  .tile.dice { width: 100%; margin-top: 0.6rem; min-height: 0; flex-direction: row; align-items: center; gap: 0.75rem; }
  .tile.dice :global(.icon) { margin-bottom: 0; }
  .tile.dice .sub { margin-left: auto; }
  .row { display: grid; grid-template-columns: 1fr 1fr; gap: 0.6rem; margin-top: 0.6rem; }
  .row .btn { font-size: 0.95rem; color: var(--muted); }
</style>
