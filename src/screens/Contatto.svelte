<script lang="ts">
  import { app } from '../lib/store.svelte';
  import { setWord, toggle, isLetter } from '../lib/games/contatto';
  import { onBack } from '../lib/backnav.svelte';

  let draft = $state('');
  let confirming = $state(false);
  // "Indietro" del telefono con la domanda aperta: chiude la domanda.
  $effect(() => {
    if (confirming) return onBack(() => (confirming = false));
  });
  const words = $derived.by(() => {
    const out: { ch: string; i: number }[][] = [];
    let cur: { ch: string; i: number }[] = [];
    [...(app.contatto.word ?? '')].forEach((ch, i) => {
      if (/\s/u.test(ch)) {
        if (cur.length) out.push(cur);
        cur = [];
      } else cur.push({ ch, i });
    });
    if (cur.length) out.push(cur);
    return out;
  });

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
      {#each words as word, w (w)}
        <div class="word" data-testid="word" style:--n={word.length}>
          {#each word as { ch, i } (i)}
            {#if isLetter(ch)}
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
      {/each}
    </div>
    {#if confirming}
      <p>Iniziare con un nuovo custode?</p>
      <button class="btn primary" onclick={reset}>Sì, nuovo custode</button>
      <button class="btn outline" onclick={() => (confirming = false)}>Annulla</button>
    {:else}
      <button class="btn primary" onclick={() => (confirming = true)}>Parola indovinata — nuovo custode</button>
    {/if}
  {/if}
  <button class="btn back" onclick={() => (app.screen = 'home')}>Home</button>
</main>

<style>
  form { display: flex; flex-direction: column; gap: 0.75rem; margin-bottom: 1rem; }
  label { font-size: 1.1rem; color: var(--muted); }
  input {
    font-family: var(--font-display); font-size: 1.6rem; padding: 0.8rem; border-radius: 0.75rem; text-transform: uppercase;
    border: 2px solid var(--accent); background: var(--bg); color: inherit; box-shadow: 0 0 10px color-mix(in srgb, var(--accent) 50%, transparent);
  }
  input:focus { outline: none; box-shadow: 0 0 14px var(--accent); }
  /* Tiles are sized from the board width so a word of ~14 letters stays on one line at 335px. */
  .board { container-type: inline-size; display: flex; flex-wrap: wrap; gap: 0.75rem 1.5rem; margin: 1rem 0 1.5rem; }
  .word {
    --tile: clamp(20px, calc((100cqi - (var(--n) - 1) * 4px) / var(--n)), 56px);
    display: inline-flex; flex-wrap: wrap; gap: 4px; max-width: 100%;
  }
  .tile {
    width: var(--tile); height: calc(var(--tile) * 1.3); padding: 0; font-family: var(--font-display); font-size: calc(var(--tile) * 0.6); font-weight: 700;
    border-radius: calc(var(--tile) * 0.18); border: 2px dashed color-mix(in srgb, var(--accent) 45%, transparent); background: transparent; color: inherit; cursor: pointer;
  }
  .tile.found { border: 2px solid var(--accent); background: color-mix(in srgb, var(--accent) 12%, var(--bg)); color: var(--accent); box-shadow: 0 0 10px var(--accent); }
  .punct { display: inline-flex; align-items: center; font-size: calc(var(--tile) * 0.6); font-weight: 700; }
  .btn + .btn, p + .btn, .board + .btn { margin-top: 0.75rem; }
  .back { margin-top: 1rem; color: var(--muted); }
</style>
