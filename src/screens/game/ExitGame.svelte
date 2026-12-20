<script lang="ts">
  import { app } from '../../lib/store.svelte';
  import { onBack } from '../../lib/backnav.svelte';

  // back=false: la schermata che ci contiene gestisce da sé l'"indietro" del telefono.
  // onopen: chiamata quando la scelta si apre dal pulsante (Turn ferma il tempo).
  let {
    small = false,
    open = $bindable(false),
    back = true,
    onopen,
  }: { small?: boolean; open?: boolean; back?: boolean; onopen?: () => void } = $props();

  // "Indietro" del telefono: apre (o chiude) la scelta, come il pulsante.
  $effect(() => {
    if (back) return onBack(() => (open = !open));
  });

  function keep() {
    open = false;
    app.screen = 'home';
  }
  function abandon() {
    open = false;
    app.screen = 'home';
    app.session = null;
  }
</script>

{#if open}
  <div class="exit-confirm">
    <button class="btn primary" onclick={keep}>Torna alla Home (la partita resta salvata)</button>
    <button class="btn danger" onclick={abandon}>Abbandona partita</button>
    <button class="btn" onclick={() => (open = false)}>Annulla</button>
  </div>
{:else}
  <button class="btn" class:small class:exit={!small} onclick={() => {
      onopen?.();
      open = true;
    }}>Esci dalla partita</button>
{/if}

<style>
  .exit-confirm { display: flex; flex-direction: column; gap: 0.5rem; margin-top: 0.75rem; }
  .danger { background: #b91c1c; color: #fff; }
  .small { flex: 1; min-height: 52px; font-size: 0.8rem; line-height: 1.15; padding: 0.3rem 0.5rem; }
  .exit { margin-top: 0.75rem; background: transparent; border: 2px solid #404040; min-height: 56px; font-size: 1rem; }
</style>
