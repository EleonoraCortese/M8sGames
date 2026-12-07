<script lang="ts">
  import { app } from '../lib/store.svelte';
  import { rollDice, PIPS } from '../lib/dice';
  import Icon from '../components/Icon.svelte';

  let count = $state(1);
  let values = $state<number[]>([6]);
  let rolling = $state(false);
  const total = $derived(values.reduce((a, b) => a + b, 0));

  function setCount(n: number) {
    count = n;
    values = rollDice(n);
  }

  // Qualche faccia a caso in rapida successione, poi il risultato vero.
  function roll() {
    if (rolling) return;
    rolling = true;
    let steps = 0;
    const id = setInterval(() => {
      values = rollDice(count);
      if (++steps >= 8) {
        clearInterval(id);
        values = rollDice(count);
        rolling = false;
        try { navigator.vibrate?.(40); } catch { /* non supportato */ }
      }
    }, 60);
  }
</script>

<main class="dado">
  <button class="back" onclick={() => (app.screen = 'home')}><Icon name="arrow-left" /> Indietro</button>
  <h1>Dado</h1>

  <div class="seg" role="group" aria-label="Numero di dadi">
    <button class:on={count === 1} aria-pressed={count === 1} onclick={() => setCount(1)}>1 dado</button>
    <button class:on={count === 2} aria-pressed={count === 2} onclick={() => setCount(2)}>2 dadi</button>
  </div>

  <button class="table" onclick={roll} aria-label="Tocca i dadi per lanciare">
    <span class="dice" class:rolling>
      {#each values as v, i (i)}
        <span class="die" role="img" aria-label={String(v)}>
          {#each Array(9) as _, c (c)}
            <span class="cell">{#if PIPS[v].includes(c)}<span class="pip"></span>{/if}</span>
          {/each}
        </span>
      {/each}
    </span>
    {#if count === 2}
      <span class="total" aria-live="polite">{rolling ? '…' : `Totale ${total}`}</span>
    {/if}
  </button>

  <button class="btn primary" onclick={roll} disabled={rolling}>Lancia</button>
</main>

<style>
  .dado { text-align: left; display: flex; flex-direction: column; min-height: 100vh; min-height: 100dvh; gap: 0.75rem; }
  .back { align-self: flex-start; background: none; border: 0; padding: 0.5rem 0; color: var(--muted); font-size: 0.95rem; display: inline-flex; align-items: center; gap: 0.35rem; }
  h1 { margin: 0; }
  .seg { display: grid; grid-template-columns: 1fr 1fr; gap: 0.25rem; padding: 0.25rem; background: var(--surface); border-radius: 1rem; }
  .seg button { border: 0; border-radius: 0.8rem; min-height: 48px; background: none; color: var(--muted); font-size: 1rem; font-weight: 600; }
  .seg button.on { background: var(--surface-2); color: #fafafa; }
  .table { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1.25rem; border: 0; background: none; padding: 1rem 0; }
  .dice { display: flex; gap: 1rem; transition: transform 0.1s; }
  .dice.rolling { transform: rotate(-6deg) scale(0.96); }
  .die {
    width: min(38vw, 9rem); aspect-ratio: 1; padding: 12%; border-radius: 22%;
    background: #fafafa; display: grid; grid-template-columns: repeat(3, 1fr); grid-template-rows: repeat(3, 1fr);
  }
  .cell { display: flex; align-items: center; justify-content: center; }
  .pip { width: 70%; aspect-ratio: 1; border-radius: 50%; background: #0a0a0a; }
  .total { font-size: 1.6rem; font-weight: 700; font-variant-numeric: tabular-nums; }
</style>
