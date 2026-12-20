<script lang="ts">
  import { onMount } from 'svelte';
  import { app } from './lib/store.svelte';
  import { installBackNav } from './lib/backnav.svelte';
  import Home from './screens/Home.svelte';
  import Setup from './screens/Setup.svelte';
  import Handoff from './screens/Handoff.svelte';
  import Turn from './screens/Turn.svelte';
  import Summary from './screens/Summary.svelte';
  import Standings from './screens/Standings.svelte';
  import Contatto from './screens/Contatto.svelte';
  import Packs from './screens/Packs.svelte';
  import Settings from './screens/Settings.svelte';
  import Dado from './screens/Dado.svelte';
  import Paroliere from './screens/Paroliere.svelte';
  import Ncc from './screens/Ncc.svelte';
  import { themeStyle, type TileId } from './lib/games/theme';

  // Ogni gioco ha il suo colore: lo applichiamo a tutte le sue schermate.
  const game = $derived<TileId | null>(
    app.screen === 'setup' ? app.setupGame
    : app.screen === 'game' ? (app.session?.mode ?? app.session?.settings.game ?? null)
    : app.screen === 'contatto' ? 'contatto'
    : app.screen === 'paroliere' ? 'paroliere'
    : app.screen === 'ncc' ? 'ncc'
    : app.screen === 'dado' ? 'dado'
    : null,
  );

  // Gesto / tasto "indietro" del telefono: resta nell'app.
  onMount(installBackNav);

  // A new screen or game phase starts at the top, not at the previous scroll position.
  $effect(() => {
    void [app.screen, app.session?.phase];
    window.scrollTo(0, 0);
  });
</script>

<div class="theme" style={themeStyle(game)}>
{#if app.screen === 'home'}
  <Home />
{:else if app.screen === 'setup'}
  <Setup />
{:else if app.screen === 'game' && app.session}
  {#if app.session.phase === 'handoff'}
    <Handoff />
  {:else if app.session.phase === 'turn'}
    <Turn />
  {:else if app.session.phase === 'summary'}
    <Summary />
  {:else}
    <Standings />
  {/if}
{:else if app.screen === 'contatto'}
  <Contatto />
{:else if app.screen === 'packs'}
  <Packs />
{:else if app.screen === 'settings'}
  <Settings />
{:else if app.screen === 'dado'}
  <Dado />
{:else if app.screen === 'paroliere'}
  <Paroliere />
{:else if app.screen === 'ncc'}
  <Ncc />
{/if}
</div>
