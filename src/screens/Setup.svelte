<script lang="ts">
  import type { Difficulty, WordGame } from '../lib/types';
  import { GAMES } from '../lib/games/registry';
  import { newSession, validateSetup, type GameSettings } from '../lib/games/session';
  import { buildPool } from '../lib/words/picker';
  import { CATEGORIES } from '../lib/words/dictionary';
  import { app, allWords } from '../lib/store.svelte';

  const game = (app.setupGame ?? 'mimo') as WordGame;
  const def = GAMES[game];
  const label = def.mode === 'teams' ? 'Squadra' : 'Giocatore';
  const last = app.lastSettings[game];

  let participants = $state<string[]>(last?.participants ?? [`${label} 1`, `${label} 2`]);
  let seconds = $state(last?.seconds ?? def.defaultSeconds);
  let difficulties = $state<Difficulty[]>(last?.difficulties ?? [1, 2, 3]);
  const baseIds = CATEGORIES.map((c) => c.id);
  const packIds = app.packs.map((p) => p.id);
  let categories = $state<string[]>(
    last
      ? [
          ...last.categories.filter((id) => baseIds.includes(id) || packIds.includes(id)),
          ...packIds.filter((id) => !last.categories.includes(id)),
        ]
      : [...baseIds, ...packIds],
  );
  let points = $state({ ...(last?.points ?? def.points) });
  let maxPasses = $state<number | undefined>(last?.maxPasses ?? def.maxPasses);
  let endType = $state<'score' | 'rounds'>(last?.end.type ?? 'score');
  let endValue = $state(last?.end.value ?? 15);

  const settings = $derived<GameSettings>({
    game,
    participants: participants.map((p) => p.trim()),
    seconds,
    difficulties,
    categories,
    points: { ...points },
    ...(maxPasses !== undefined ? { maxPasses } : {}),
    end: { type: endType, value: endValue },
  });

  const poolEmpty = $derived(
    buildPool(allWords(), {
      game,
      difficulties,
      categories,
      reported: new Set(app.reported),
    }).length === 0,
  );
  const message = $derived(
    poolEmpty ? 'Nessuna parola disponibile con questi filtri' : validateSetup(settings),
  );

  function toggle<T>(list: T[], item: T): T[] {
    return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
  }

  function start() {
    if (message) return;
    const s = $state.snapshot(settings) as GameSettings;
    app.lastSettings[game] = s;
    app.session = newSession(s);
    app.screen = 'game';
  }
</script>

<main class="setup">
  <button class="back" onclick={() => (app.screen = 'home')}>← Indietro</button>
  <h1>{def.name}</h1>

  <h2>{def.mode === 'teams' ? 'Squadre' : 'Giocatori'}</h2>
  {#each participants as _, i (i)}
    <div class="row">
      <input aria-label="Nome partecipante {i + 1}" bind:value={participants[i]} />
      {#if participants.length > 2}
        <button
          class="small"
          aria-label="Rimuovi {participants[i]}"
          onclick={() => (participants = participants.filter((_, j) => j !== i))}>✕</button
        >
      {/if}
    </div>
  {/each}
  {#if participants.length < 8}
    <button class="btn" onclick={() => (participants = [...participants, `${label} ${participants.length + 1}`])}>
      + Aggiungi
    </button>
  {/if}

  <h2>Durata: {seconds} secondi</h2>
  <input type="range" min="10" max="300" step="5" aria-label="Durata" bind:value={seconds} />

  <h2>Difficoltà</h2>
  <div class="chips">
    {#each [1, 2, 3] as d (d)}
      <label class="chip">
        <input
          type="checkbox"
          aria-label="Difficoltà {d}"
          checked={difficulties.includes(d as Difficulty)}
          onchange={() => (difficulties = toggle(difficulties, d as Difficulty))}
        />
        <span>{d === 3 ? '3 ★' : d}</span>
      </label>
    {/each}
  </div>

  <h2>Categorie</h2>
  <div class="chips">
    {#each [...CATEGORIES, ...app.packs.map((p) => ({ id: p.id, name: p.name }))] as c (c.id)}
      <label class="chip">
        <input
          type="checkbox"
          aria-label={c.name}
          checked={categories.includes(c.id)}
          onchange={() => (categories = toggle(categories, c.id))}
        />
        <span>{c.name}</span>
      </label>
    {/each}
  </div>

  <h2>Fine partita</h2>
  <div class="row">
    <select aria-label="Tipo di fine" bind:value={endType}>
      <option value="score">Punti</option>
      <option value="rounds">Round</option>
    </select>
    <input type="number" min="1" aria-label="Valore di fine" bind:value={endValue} />
  </div>

  <details>
    <summary>Regole</summary>
    <label class="field">Punti per indovinata
      <input type="number" bind:value={points.correct} />
    </label>
    {#if def.outcomes.includes('taboo')}
      <label class="field">Punti per parola vietata
        <input type="number" bind:value={points.taboo} />
      </label>
    {/if}
    <label class="field">Punti per passo
      <input type="number" bind:value={points.pass} />
    </label>
    {#if maxPasses !== undefined}
      <label class="field">Passi massimi
        <input type="number" min="0" bind:value={maxPasses} />
      </label>
    {/if}
  </details>

  {#if message}<p class="error">{message}</p>{/if}
  <button class="btn primary" disabled={message !== null} onclick={start}>Inizia</button>
</main>

<style>
  .setup { text-align: left; }
  .back { background: none; border: 0; padding: 0.5rem 0; color: #a78bfa; font-size: 1rem; }
  .row { display: flex; gap: 0.5rem; margin-bottom: 0.5rem; }
  input:not([type='checkbox']):not([type='range']), select {
    flex: 1; min-height: 48px; padding: 0 0.75rem; font: inherit; color: inherit;
    background: #1f2937; border: 1px solid #4b5563; border-radius: 0.75rem; min-width: 0;
  }
  input[type='range'] { width: 100%; }
  .small { min-width: 48px; border: 0; border-radius: 0.75rem; background: #374151; }
  .chips { display: flex; flex-wrap: wrap; gap: 0.5rem; }
  .chip { position: relative; }
  .chip input { position: absolute; opacity: 0; inset: 0; width: 100%; height: 100%; margin: 0; cursor: pointer; }
  .chip span {
    display: block; padding: 0.7rem 1rem; border-radius: 999px; background: #1f2937;
    border: 2px solid #4b5563;
  }
  .chip input:checked + span { background: #7c3aed; border-color: #a78bfa; }
  .field { display: flex; justify-content: space-between; align-items: center; gap: 1rem; margin: 0.5rem 0; }
  .field input { max-width: 6rem; }
  summary { min-height: 48px; display: flex; align-items: center; font-size: 1.1rem; }
</style>
