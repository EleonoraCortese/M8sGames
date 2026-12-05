<script lang="ts">
  import { app } from '../lib/store.svelte';
  import { setWord, toggle, isLetter } from '../lib/games/contatto';

  let draft = $state('');
  let confirming = $state(false);
  const chars = $derived(app.contatto.word === null ? [] : [...app.contatto.word]);

  function confirm(e: Event) {
    e.preventDefault();
    app.contatto = setWord(draft);
    draft = '';
  }

  function reset() {
    app.contatto = { word: null, found: [] };
    confirming = false;
  }
</script>

<main>
  <h1>1-2-3 Contatto</h1>
  {#if app.contatto.word === null}
    <form onsubmit={confirm}>
      <label for="secret">Custode, scrivi la parola segreta</label>
      <input
        id="secret"
        type="text"
        autocomplete="off"
        autocapitalize="characters"
        spellcheck="false"
        bind:value={draft}
      />
      <button class="btn primary" type="submit" disabled={!draft.trim()}>Conferma</button>
    </form>
  {:else}
    <div class="board">
      {#each chars as ch, i (i)}
        {#if ch === ' '}
          <span class="gap" aria-hidden="true"></span>
        {:else if isLetter(ch)}
          <button
            class="tile"
            class:found={app.contatto.found[i]}
            aria-pressed={app.contatto.found[i]}
            onclick={() => (app.contatto = toggle(app.contatto, i))}
          >{ch}</button>
        {:else}
          <span class="punct">{ch}</span>
        {/if}
      {/each}
    </div>
    {#if confirming}
      <p>Iniziare con un nuovo custode?</p>
      <button class="btn primary" onclick={reset}>Sì, nuovo custode</button>
      <button class="btn" onclick={() => (confirming = false)}>Annulla</button>
    {:else}
      <button class="btn" onclick={() => (confirming = true)}>Parola indovinata — nuovo custode</button>
    {/if}
  {/if}
  <button class="btn back" onclick={() => (app.screen = 'home')}>Home</button>
</main>

<style>
  form { display: flex; flex-direction: column; gap: 0.75rem; margin-bottom: 1rem; }
  label { font-size: 1.3rem; }
  input { font-size: 1.6rem; padding: 0.8rem; border-radius: 0.75rem; border: 2px solid #4b5563; background: #111827; color: inherit; }
  .board { display: flex; flex-wrap: wrap; gap: 0.5rem; margin: 1rem 0 1.5rem; }
  .tile { width: 3.5rem; height: 4rem; min-width: 56px; font-size: 1.8rem; font-weight: 700; border-radius: 0.6rem; border: 2px solid #6b7280; background: #1f2937; color: inherit; cursor: pointer; }
  .tile.found { background: #7c3aed; border-color: #a78bfa; color: #fff; }
  .gap { width: 1.5rem; }
  .punct { display: inline-flex; align-items: center; font-size: 1.8rem; font-weight: 700; }
  .btn + .btn, p + .btn, .board + .btn { margin-top: 0.75rem; }
  .back { margin-top: 1rem; }
</style>
