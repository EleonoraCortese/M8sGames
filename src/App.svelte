<script lang="ts">
  import { app } from './lib/store.svelte';
  import Home from './screens/Home.svelte';
  import Setup from './screens/Setup.svelte';
</script>

{#if app.screen === 'home'}
  <Home />
{:else if app.screen === 'setup'}
  <Setup />
{:else}
  <main>
    <h1>In arrivo</h1>
    <button class="btn" onclick={() => (app.screen = 'home')}>Torna alla Home</button>
  </main>
{/if}
