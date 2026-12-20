<script lang="ts">
  import { app } from '../lib/store.svelte';
  import { newSession, nextTurn } from '../lib/games/session';
  import ExitGame from './game/ExitGame.svelte';
  import Icon from '../components/Icon.svelte';
  import { teamColor } from '../lib/games/theme';

  const session = $derived(app.session!);
  const parts = $derived(session.settings.participants);
  const finished = $derived(session.phase === 'finished');
  const ranking = $derived(
    parts.map((name, i) => ({ name, i, score: session.scores[i] })).sort((a, b) => b.score - a.score),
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
    {#each ranking as r, pos (r.name)}
      <li class:lead={r.score === top && top > 0} style="--team: {teamColor(r.i)}">
        <span class="pos">{#if r.score === top && top > 0}<Icon name="crown" />{:else}{pos + 1}{/if}</span>
        <span class="who">
          <span>{r.name}</span>
          <span class="bar"><span style:width="{top > 0 ? Math.max(0, (r.score / top) * 100) : 0}%"></span></span>
        </span>
        <strong>{r.score}</strong>
      </li>
    {/each}
  </ol>
  {#if session.settings.end.type === 'score' && !finished}
    <p class="target">Si vince a {session.settings.end.value} punti</p>
  {/if}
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
  .winner { font-size: 1.2rem; }
  .winner strong { display: block; font-family: var(--font-display); font-size: 2.2rem; color: var(--warn); text-shadow: 0 0 14px var(--warn); }
  .rank { list-style: none; padding: 0; margin: 0 0 0.75rem; display: flex; flex-direction: column; gap: 0.5rem; }
  .rank li {
    display: flex; align-items: center; gap: 0.75rem; padding: 0.8rem 1rem; background: var(--surface);
    border: 2px solid transparent; border-radius: 0.9rem; font-size: 1.2rem; text-align: left;
  }
  .rank li.lead { border-color: var(--warn); box-shadow: 0 0 12px var(--warn); }
  .pos { width: 1.5rem; flex: none; font-family: var(--font-display); color: var(--muted); }
  .lead .pos { color: var(--warn); }
  .who { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 0.3rem; font-weight: 700; overflow-wrap: anywhere; }
  .bar { height: 4px; border-radius: 2px; background: var(--surface-2); overflow: hidden; }
  .bar span { display: block; height: 100%; background: var(--team); box-shadow: 0 0 6px var(--team); }
  .rank strong { font-family: var(--font-display); font-size: 1.5rem; }
  .target { margin: 0 0 0.75rem; font-size: 0.85rem; color: var(--muted); }
  .next { font-size: 1.1rem; color: var(--muted); }
  .btn + .btn { margin-top: 0.75rem; }
</style>
