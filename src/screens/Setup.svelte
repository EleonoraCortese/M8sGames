<script lang="ts">
  import type { Difficulty, Mode, Outcome, WordGame, WordTag } from '../lib/types';
  import { onBack } from '../lib/backnav.svelte';
  import { GAMES } from '../lib/games/registry';
  import { THEMES, teamColor, themeStyle } from '../lib/games/theme';
  import { MODES, MODE_ORDER } from '../lib/games/modes';
  import Icon from '../components/Icon.svelte';
  import { newSession, validateSetup, type GameSettings } from '../lib/games/session';
  import { buildPool } from '../lib/words/picker';
  import { CATEGORIES } from '../lib/words/dictionary';
  import { app, allWords } from '../lib/store.svelte';

  const game = (app.setupGame ?? 'guess') as WordGame;
  const def = GAMES[game];
  const label = def.mode === 'teams' ? 'Squadra' : 'Giocatore';
  // Saved settings may come from an older version: validate each field, fall back to defaults.
  const raw: unknown = app.lastSettings[game];
  const last: Partial<Record<keyof GameSettings, unknown>> =
    typeof raw === 'object' && raw !== null && !Array.isArray(raw) ? raw : {};
  const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
  const strArr = (v: unknown): string[] | undefined =>
    Array.isArray(v) && v.every((x) => typeof x === 'string') ? v : undefined;
  const savedParts = strArr(last.participants);
  const savedCats = strArr(last.categories);
  const savedDiffs = Array.isArray(last.difficulties)
    ? (last.difficulties.filter((d) => d === 1 || d === 2 || d === 3) as Difficulty[])
    : undefined;
  const savedPoints = last.points as Partial<Record<Outcome, unknown>> | null | undefined;
  const savedEnd = (typeof last.end === 'object' && last.end !== null ? last.end : {}) as Record<string, unknown>;

  let participants = $state<string[]>(
    savedParts && savedParts.length >= 2 ? savedParts : [`${label} 1`, `${label} 2`],
  );
  let seconds = $state(isNum(last.seconds) ? last.seconds : def.defaultSeconds);
  let difficulties = $state<Difficulty[]>(savedDiffs ?? [1, 2, 3]);
  const baseIds = CATEGORIES.map((c) => c.id);
  const packIds = app.packs.map((p) => p.id);
  let categories = $state<string[]>(
    savedCats
      ? [
          ...savedCats.filter((id) => baseIds.includes(id) || packIds.includes(id)),
          ...packIds.filter((id) => !savedCats.includes(id)),
        ]
      : [...baseIds, ...packIds],
  );
  const pointOf = (o: Outcome) => {
    const v = typeof savedPoints === 'object' && savedPoints !== null ? savedPoints[o] : undefined;
    return isNum(v) ? v : def.points[o];
  };
  let points = $state({ correct: pointOf('correct'), pass: pointOf('pass'), taboo: pointOf('taboo') });
  let maxPasses = $state<number | undefined>(
    def.maxPasses === undefined ? undefined : isNum(last.maxPasses) ? last.maxPasses : def.maxPasses,
  );
  let endType = $state<'score' | 'rounds'>(savedEnd.type === 'rounds' ? 'rounds' : 'score');
  let endValue = $state(isNum(savedEnd.value) ? savedEnd.value : 15);

  const savedModes = Array.isArray(last.modes) ? MODE_ORDER.filter((m) => (last.modes as unknown[]).includes(m)) : [];
  let modes = $state<Mode[]>(savedModes.length > 0 ? savedModes : [...MODE_ORDER]);

  const settings = $derived<GameSettings>({
    game,
    ...(game === 'guess' ? { modes: [...modes] } : {}),
    participants: participants.map((p) => p.trim()),
    seconds,
    difficulties,
    categories,
    points: { ...points },
    ...(maxPasses !== undefined ? { maxPasses } : {}),
    end: { type: endType, value: endValue },
  });

  // Ogni modalità scelta (o Intesa) deve avere almeno una parola con i filtri attuali.
  const tags = $derived<WordTag[]>(game === 'intesa' ? ['intesa'] : MODE_ORDER.filter((m) => modes.includes(m)));
  const emptyTag = $derived(
    tags.find(
      (tag) =>
        buildPool(allWords(), { tag, difficulties, categories, reported: new Set(app.reported) }).length === 0,
    ),
  );
  const message = $derived(
    emptyTag === undefined
      ? validateSetup(settings)
      : emptyTag === 'intesa'
        ? 'Nessuna parola disponibile con questi filtri'
        : `Nessuna parola per ${MODES[emptyTag].name} con questi filtri`,
  );
  const hasTaboo = $derived(game === 'guess' ? modes.includes('taboo') : def.outcomes.includes('taboo'));

  function toggle<T>(list: T[], item: T): T[] {
    return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
  }

  let confirmReplace = $state(false);
  // "Indietro" del telefono con la domanda aperta: chiude la domanda.
  $effect(() => {
    if (confirmReplace) return onBack(() => (confirmReplace = false));
  });
  const unfinished = $derived(app.session !== null && app.session.phase !== 'finished');

  function start() {
    if (message) return;
    if (unfinished && !confirmReplace) {
      confirmReplace = true;
      return;
    }
    confirmReplace = false;
    const s = $state.snapshot(settings) as GameSettings;
    app.lastSettings[game] = s;
    app.session = newSession(s);
    app.screen = 'game';
  }
</script>

<main class="setup">
  <button class="back" onclick={() => (app.screen = 'home')}><Icon name="arrow-left" /> Indietro</button>
  <div class="hero">
    <Icon name={THEMES[game].icon} size="2rem" />
    <h1>{def.name}</h1>
    <p>{def.description}</p>
  </div>

  {#if game === 'guess'}
    <h2>Modalità</h2>
    <div class="chips">
      {#each MODE_ORDER as m (m)}
        <label class="chip mode" style={themeStyle(m)}>
          <input
            type="checkbox"
            aria-label={MODES[m].name}
            checked={modes.includes(m)}
            onchange={() => (modes = toggle(modes, m))}
          />
          <span><Icon name={THEMES[m].icon} /> {MODES[m].name}</span>
        </label>
      {/each}
    </div>
  {/if}

  <h2>{def.mode === 'teams' ? 'Squadre' : 'Giocatori'}</h2>
  {#each participants as _, i (i)}
    <div class="row">
      <span class="dot" style:background={teamColor(i)} style:box-shadow="0 0 8px {teamColor(i)}"></span>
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
    <button class="btn outline add" onclick={() => (participants = [...participants, `${label} ${participants.length + 1}`])}>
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
    {#if hasTaboo}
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
  {#if confirmReplace}
    <p class="error">C'è una partita in corso: iniziarne una nuova la cancella</p>
    <button class="btn primary" disabled={message !== null} onclick={start}>Inizia nuova partita</button>
    <button class="btn outline cancel" onclick={() => (confirmReplace = false)}>Annulla</button>
  {:else}
    <button class="btn primary" disabled={message !== null} onclick={start}>Inizia</button>
  {/if}
</main>

<style>
  .setup { text-align: left; }
  .back { background: none; border: 0; padding: 0.5rem 0; font-size: 0.95rem; display: inline-flex; align-items: center; gap: 0.35rem; }
  .hero {
    border: 2px solid var(--accent); border-radius: 1.4rem; padding: 1.1rem 1.1rem 1rem; margin: 0.25rem 0 0.5rem;
    background: color-mix(in srgb, var(--accent) 7%, var(--bg));
    box-shadow: 0 0 12px var(--accent), inset 0 0 12px color-mix(in srgb, var(--accent) 25%, transparent);
  }
  .hero :global(.icon) { color: var(--accent); }
  .hero h1 { margin: 0.4rem 0 0.25rem; font-size: 1.8rem; line-height: 1.05; }
  .hero p { margin: 0; font-size: 0.85rem; line-height: 1.35; color: var(--muted); }
  .row { display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.5rem; }
  .dot { width: 0.7rem; height: 0.7rem; border-radius: 50%; flex: none; }
  input:not([type='checkbox']):not([type='range']), select {
    flex: 1; min-height: 48px; padding: 0 0.75rem; font: inherit; color: inherit;
    background: var(--surface); border: 1px solid var(--line); border-radius: 0.75rem; min-width: 0;
  }
  input:not([type='checkbox']):not([type='range']):focus, select:focus { outline: none; border-color: var(--accent); box-shadow: 0 0 8px var(--accent); }
  input[type='range'] { width: 100%; }
  .small { min-width: 48px; min-height: 48px; border: 1px solid var(--line); border-radius: 0.75rem; background: transparent; color: var(--muted); }
  .add { min-height: 52px; font-size: 1rem; }
  .chips { display: flex; flex-wrap: wrap; gap: 0.5rem; }
  .chip { position: relative; padding: 0; border: 0; background: none; box-shadow: none; }
  .chip input { position: absolute; opacity: 0; inset: 0; width: 100%; height: 100%; margin: 0; cursor: pointer; }
  .chip span {
    display: flex; align-items: center; gap: 0.4rem; padding: 0.65rem 1rem; border-radius: 0.8rem; background: transparent;
    border: 2px solid var(--line); color: var(--muted); font-weight: 700;
  }
  /* Accesi: tinti e contornati nel colore del gioco; solo le modalità si riempiono del tutto. */
  .chip input:checked + span { background: color-mix(in srgb, var(--accent) 18%, var(--bg)); border-color: var(--accent); color: #fafafa; box-shadow: 0 0 5px color-mix(in srgb, var(--accent) 60%, transparent); }
  .chip.mode input:checked + span { background: var(--accent); color: var(--accent-ink); }
  .chip input:focus-visible + span { outline: 2px solid #fafafa; outline-offset: 2px; }
  .field { display: flex; justify-content: space-between; align-items: center; gap: 1rem; margin: 0.5rem 0; }
  .field input { max-width: 6rem; }
  .cancel { margin-top: 0.75rem; }
  summary { min-height: 48px; display: flex; align-items: center; font-size: 1rem; color: var(--muted); }
  .btn.primary { margin-top: 1rem; }
</style>
