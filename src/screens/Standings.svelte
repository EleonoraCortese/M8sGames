<script lang="ts">
  import { app } from '../lib/store.svelte';
  import { newSession, nextTurn } from '../lib/games/session';
  import ExitGame from './game/ExitGame.svelte';

  const session = $derived(app.session!);
  const parts = $derived(session.settings.participants);
  const finished = $derived(session.phase === 'finished');
  const ranking = $derived(
    parts.map((name, i) => ({ name, score: session.scores[i] })).sort((a, b) => b.score - a.score),
  );
  const top = $derived(Math.max(...session.scores));
  const winners = $derived(ranking.filter((r) => r.score === top));
  const nextName = $derived(parts[(session.turnIndex + 1) % parts.length]);

  function home() {
    app.session = null;
    app.screen = 'home';
  }
</script>

<main>
  <h1>{finished ? 'Partita finita' : 'Classifica'}</h1>
  {#if finished}
    <p class="winner">
      {winners.length > 1 ? 'Pareggio tra' : 'Vince'}
      <strong>{winners.map((w) => w.name).join(', ')}</strong>
      con {top} {top === 1 ? 'punto' : 'punti'}
    </p>
  {/if}
  <ol class="rank">
    {#each ranking as r (r.name)}
      <li><span>{r.name}</span><strong>{r.score}</strong></li>
    {/each}
  </ol>
  {#if finished}
    <button class="btn primary" onclick={() => (app.session = newSession(app.session!.settings))}>Nuova partita</button>
    <button class="btn" onclick={home}>Home</button>
  {:else}
    <p class="next">Prossimo turno: {nextName}</p>
    <button class="btn primary" onclick={() => (app.session = nextTurn(app.session!))}>Prossimo turno</button>
    <ExitGame />
  {/if}
</main>

<style>
  .winner { font-size: 1.5rem; }
  .winner strong { display: block; font-size: 2.2rem; color: #fcd34d; }
  .rank { list-style: none; padding: 0; margin: 0 0 1rem; display: flex; flex-direction: column; gap: 0.5rem; }
  .rank li { display: flex; justify-content: space-between; padding: 0.9rem 1.2rem; background: var(--surface); border-radius: 0.75rem; font-size: 1.4rem; }
  .next { font-size: 1.3rem; color: var(--accent-soft); }
  .btn + .btn { margin-top: 0.75rem; }
</style>
