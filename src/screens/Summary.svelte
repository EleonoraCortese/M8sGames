<script lang="ts">
  import { app } from '../lib/store.svelte';
  import { confirmSummary, editOutcome, turnOutcomes, turnPoints } from '../lib/games/session';
  import { MODES } from '../lib/games/modes';
  import type { Outcome } from '../lib/types';
  import ExitGame from './game/ExitGame.svelte';

  const session = $derived(app.session!);
  const outcomes = $derived(turnOutcomes(session));
  const points = $derived(turnPoints(session.turn, session.settings.points));
  const name = $derived(session.settings.participants[session.turnIndex % session.settings.participants.length]);

  const labels: Record<Outcome, string> = { correct: '✓ Indovinata', pass: '✗ Passata', taboo: 'Parola vietata' };

  function cycle(i: number) {
    const s = app.session!;
    const cur = outcomes.indexOf(s.turn[i].outcome);
    const next = outcomes[(cur + 1) % outcomes.length];
    app.session = editOutcome(s, i, next);
  }
  function fmt(n: number): string {
    const a = Math.abs(n);
    return `${n < 0 ? "−" : "+"}${a} ${a === 1 ? "punto" : "punti"}`;
  }
</script>

<main>
  <h1>Riepilogo del turno</h1>
  {#if session.settings.game === 'guess' && session.mode}
    <p class="mode">{MODES[session.mode].name}</p>
  {/if}
  <p class="who">{name}</p>
  <ul class="list">
    {#each session.turn as en, i (i)}
      <li>
        <button class="row {en.outcome}" onclick={() => cycle(i)}>
          <span class="w">{en.word.w}{#if en.late}<small class="late"> (allo scadere)</small>{/if}</span>
          <span class="o">{labels[en.outcome]}</span>
        </button>
      </li>
    {:else}
      <li class="empty">Nessuna parola in questo turno</li>
    {/each}
  </ul>
  <p class="total">{fmt(points)}</p>
  <button class="btn primary" onclick={() => (app.session = confirmSummary(app.session!))}>Conferma</button>
  <ExitGame />
</main>

<style>
  .mode { margin: -0.5rem 0 0.75rem; font-weight: 700; color: var(--accent); }
  .who { color: var(--accent-soft); font-size: 1.4rem; margin: 0 0 0.5rem; }
  .list { list-style: none; padding: 0; margin: 0 0 1rem; display: flex; flex-direction: column; gap: 0.5rem; }
  .row { width: 100%; min-height: 64px; display: flex; flex-direction: column; align-items: flex-start; gap: 0.15rem; padding: 0.5rem 1rem; border: 0; border-radius: 0.75rem; background: var(--surface); font-size: 1.2rem; text-align: left; }
  .row.correct .o { color: #86efac; }
  .row.taboo .o { color: #fca5a5; }
  .row.pass .o { color: var(--muted); }
  .w { font-weight: 700; overflow-wrap: break-word; word-break: normal; hyphens: none; }
  .o { font-size: 0.9rem; }
  .late { font-weight: 400; font-size: 0.8rem; color: var(--muted); }
  .empty { color: var(--muted); }
  .total { font-size: 2.4rem; font-weight: 800; margin: 0.5rem 0 1rem; }
</style>
