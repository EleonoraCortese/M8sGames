<script lang="ts">
  import { app } from './lib/store.svelte';
  import Home from './screens/Home.svelte';
  import Setup from './screens/Setup.svelte';
  import Handoff from './screens/Handoff.svelte';
  import Turn from './screens/Turn.svelte';
  import Summary from './screens/Summary.svelte';
  import Standings from './screens/Standings.svelte';
  import Contatto from './screens/Contatto.svelte';
</script>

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
{:else}
  <main>
    <h1>In arrivo</h1>
    <button class="btn" onclick={() => (app.screen = 'home')}>Torna alla Home</button>
  </main>
{/if}
