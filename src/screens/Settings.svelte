<script lang="ts">
  import { app } from '../lib/store.svelte';
  import { BASE_WORDS } from '../lib/words/dictionary';
  import { normalizeKey } from '../lib/normalize';
  import pkg from '../../package.json';
  import { onBack } from '../lib/backnav.svelte';

  let confirmingReset = $state(false);
  // "Indietro" del telefono con la domanda aperta: chiude la domanda.
  $effect(() => {
    if (confirmingReset) return onBack(() => (confirmingReset = false));
  });

  const custom = $derived(
    new Map(app.packs.flatMap((p) => p.entries).map((e) => [normalizeKey(e.w), e.w] as const)),
  );
  const label = (key: string) =>
    BASE_WORDS.find((e) => normalizeKey(e.w) === key)?.w ?? custom.get(key) ?? key;

  function resetHistory() {
    app.history = {};
    confirmingReset = false;
  }

  function restore(key: string) {
    app.reported = app.reported.filter((k) => k !== key);
  }
</script>

<main>
  <h1>Impostazioni</h1>

  <section>
    <h2>Parole già uscite</h2>
    {#if confirmingReset}
      <p>Azzerare le parole già uscite? Torneranno tutte disponibili.</p>
      <button class="btn danger" onclick={resetHistory}>Sì, azzera</button>
      <button class="btn outline" onclick={() => (confirmingReset = false)}>Annulla</button>
    {:else}
      <button class="btn outline" onclick={() => (confirmingReset = true)}>Azzera parole già uscite</button>
    {/if}
  </section>

  <section>
    <h2>Parole segnalate</h2>
    {#if app.reported.length === 0}
      <p class="hint">Nessuna parola segnalata.</p>
    {/if}
    {#each app.reported as key (key)}
      <div class="row">
        <span>{label(key)}</span>
        <button class="btn outline restore" aria-label={`Ripristina ${label(key)}`} onclick={() => restore(key)}>Ripristina</button>
      </div>
    {/each}
  </section>

  <p class="hint">Versione {pkg.version}</p>
  <button class="btn back" onclick={() => (app.screen = 'home')}>Home</button>
</main>

<style>
  section { margin-bottom: 1.5rem; padding: 1rem; border-radius: 0.9rem; background: var(--surface); border: 1px solid var(--line); }
  section h2 { margin-top: 0; }
  .btn + .btn, p + .btn { margin-top: 0.6rem; }
  .hint { color: var(--muted); }
  .row { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; padding: 0.5rem 0; font-size: 1.1rem; border-top: 1px solid var(--line); }
  .restore { width: auto; min-height: 48px; font-size: 0.9rem; }
</style>
