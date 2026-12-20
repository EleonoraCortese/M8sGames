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
  <p class="total" class:neg={points < 0}>{fmt(points)}</p>
  <button class="btn primary" onclick={() => (app.session = confirmSummary(app.session!))}>Conferma</button>
  <ExitGame />
</main>

<style>
  .mode { margin: -0.5rem 0 0.75rem; font-family: var(--font-display); font-weight: 700; text-transform: uppercase; color: var(--accent); }
  .who { font-family: var(--font-display); color: var(--accent-soft); font-size: 1.3rem; margin: 0 0 0.5rem; overflow-wrap: anywhere; }
  .list { list-style: none; padding: 0; margin: 0 0 1rem; display: flex; flex-direction: column; gap: 0.4rem; }
  .row {
    width: 100%; min-height: 60px; display: flex; flex-direction: column; align-items: flex-start; gap: 0.15rem; padding: 0.5rem 1rem;
    border: 1px solid var(--line); border-left: 4px solid var(--muted); border-radius: 0; background: var(--surface); font-size: 1.15rem; text-align: left;
  }
  .row.correct { border-left-color: var(--good); }
  .row.taboo { border-left-color: var(--bad); }
  .row.correct .o { color: var(--good); }
  .row.taboo .o { color: var(--bad); }
  .row.pass .o { color: var(--muted); }
  .w { font-weight: 700; overflow-wrap: break-word; word-break: normal; hyphens: none; }
  .o { font-size: 0.85rem; font-weight: 700; }
  .late { font-weight: 600; font-size: 0.8rem; color: var(--warn); }
  .empty { color: var(--muted); }
  .total { font-family: var(--font-display); font-size: 2.4rem; font-weight: 700; margin: 0.5rem 0 1rem; color: var(--good); text-shadow: 0 0 12px var(--good); }
  .total.neg { color: var(--bad); text-shadow: 0 0 12px var(--bad); }
</style>
