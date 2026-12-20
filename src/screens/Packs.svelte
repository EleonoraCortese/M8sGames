<script lang="ts">
  import { app } from '../lib/store.svelte';
  import { parsePackText } from '../lib/words/packs';
  import type { CustomPack, WordTag } from '../lib/types';
  import { onBack } from '../lib/backnav.svelte';

  // Per quali modalità di Guess the Word (o per Intesa Vincente) vale il pacchetto.
  const WORD_GAMES: WordTag[] = ['mimo', 'disegno', 'taboo', 'intesa'];
  const TAG_NAMES: Record<WordTag, string> = { mimo: 'Mimo', disegno: 'Disegno', taboo: 'Taboo', intesa: 'Intesa Vincente' };

  let editing = $state(false);
  let editId = $state<string | null>(null);
  let name = $state('');
  let games = $state<WordTag[]>([]);
  let text = $state('');
  let deleting = $state<string | null>(null);

  // "Indietro" del telefono: chiude l'editor o la domanda aperta, senza lasciare la schermata.
  // Se nell'editor è cambiato qualcosa, prima chiede (un secondo indietro chiude la domanda).
  let discarding = $state(false);
  let snapshot = '';
  const current = () => JSON.stringify({ name, games, text });
  $effect(() => {
    if (editing)
      return onBack(() => {
        if (discarding) discarding = false;
        else if (current() !== snapshot) discarding = true;
        else editing = false;
      });
    if (deleting) return onBack(() => (deleting = null));
  });

  const parsed = $derived(parsePackText(text));
  const noForbidden = $derived(parsed.filter((e) => !e.t).length);
  const tabooWarning = $derived(
    games.includes('taboo') && noForbidden > 0
      ? noForbidden === 1
        ? '1 parola non verrà usata a Taboo'
        : `${noForbidden} parole non verranno usate a Taboo`
      : '',
  );
  const reason = $derived(
    !name.trim()
      ? 'Scrivi un nome per il pacchetto'
      : games.length === 0
        ? 'Scegli almeno un gioco'
        : parsed.length === 0
          ? 'Aggiungi almeno una parola'
          : '',
  );

  function newId(): string {
    return typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  }

  function startNew() {
    editId = null;
    name = '';
    games = [];
    text = '';
    snapshot = current();
    discarding = false;
    editing = true;
  }

  function startEdit(p: CustomPack) {
    editId = p.id;
    name = p.name;
    games = [...p.games];
    text = p.entries.map((e) => (e.t?.length ? `${e.w}: ${e.t.join(', ')}` : e.w)).join('\n');
    snapshot = current();
    discarding = false;
    editing = true;
  }

  function toggleGame(g: WordTag) {
    games = games.includes(g) ? games.filter((x) => x !== g) : [...games, g];
  }

  function save() {
    if (reason) return;
    const pack: CustomPack = {
      id: editId ?? newId(),
      name: name.trim(),
      games: WORD_GAMES.filter((g) => games.includes(g)),
      entries: parsed,
    };
    const i = app.packs.findIndex((p) => p.id === pack.id);
    if (i === -1) app.packs.push(pack);
    else app.packs[i] = pack;
    editing = false;
  }

  function remove(id: string) {
    app.packs = app.packs.filter((p) => p.id !== id);
    deleting = null;
  }
</script>

<main>
  {#if editing}
    <h1>{editId ? 'Modifica pacchetto' : 'Nuovo pacchetto'}</h1>
    <label for="pack-name">Nome del pacchetto</label>
    <input id="pack-name" type="text" autocomplete="off" bind:value={name} />

    <p class="label">Giochi</p>
    <div class="games">
      {#each WORD_GAMES as g (g)}
        <button class="btn chip" class:primary={games.includes(g)} aria-pressed={games.includes(g)} onclick={() => toggleGame(g)}>
          {TAG_NAMES[g]}
        </button>
      {/each}
    </div>

    <label for="pack-words">Parole</label>
    <p class="hint">
      Una parola per riga: <code>parola</code> oppure <code>parola: vietata1, vietata2, ...</code> (le parole vietate
      servono a Taboo). Puoi incollare una lista generata da un'AI.
    </p>
    <textarea id="pack-words" rows="10" spellcheck="false" bind:value={text}></textarea>
    <p class="count">{parsed.length} {parsed.length === 1 ? 'parola' : 'parole'}</p>
    {#if tabooWarning}<p class="notice">{tabooWarning}</p>{/if}
    {#if reason}<p class="hint">{reason}</p>{/if}

    {#if discarding}
      <p class="ask">Uscire senza salvare?</p>
      <button class="btn danger" onclick={() => ((discarding = false), (editing = false))}>Esci senza salvare</button>
      <button class="btn outline" onclick={() => (discarding = false)}>Continua a modificare</button>
    {:else}
      <button class="btn primary" disabled={!!reason} onclick={save}>Salva</button>
      <button class="btn outline" onclick={() => (editing = false)}>Annulla</button>
    {/if}
  {:else}
    <h1>Pacchetti</h1>
    {#if app.packs.length === 0}
      <p class="hint">Nessun pacchetto personalizzato.</p>
    {/if}
    {#each app.packs as p (p.id)}
      <div class="pack">
        <strong>{p.name}</strong>
        <span class="hint">
          {p.entries.length} {p.entries.length === 1 ? 'parola' : 'parole'} · {p.games.map((g) => TAG_NAMES[g]).join(', ')}
        </span>
        {#if deleting === p.id}
          <p>Eliminare «{p.name}»?</p>
          <button class="btn danger" onclick={() => remove(p.id)}>Sì, elimina</button>
          <button class="btn outline" onclick={() => (deleting = null)}>Annulla</button>
        {:else}
          <button class="btn outline" onclick={() => startEdit(p)}>Modifica</button>
          <button class="btn outline" onclick={() => (deleting = p.id)}>Elimina</button>
        {/if}
      </div>
    {/each}
    <button class="btn primary" onclick={startNew}>Nuovo pacchetto</button>
    <button class="btn back" onclick={() => (app.screen = 'home')}>Home</button>
  {/if}
</main>

<style>
  label, .label { font-size: 0.8rem; letter-spacing: 0.12em; text-transform: uppercase; color: var(--muted); margin: 0.9rem 0 0.35rem; display: block; }
  input, textarea {
    width: 100%; box-sizing: border-box; font-size: 1.1rem; padding: 0.8rem; border-radius: 0.75rem;
    border: 1px solid var(--line); background: var(--surface); color: inherit; font-family: inherit;
  }
  input:focus, textarea:focus { outline: none; border-color: var(--accent); box-shadow: 0 0 8px var(--accent); }
  .games { display: flex; flex-wrap: wrap; gap: 0.5rem; }
  .chip { min-height: 3rem; width: auto; }
  .hint { color: var(--muted); margin: 0.25rem 0; }
  .count { font-weight: bold; color: var(--accent); }
  .notice { color: var(--warn); font-weight: bold; }
  .pack { display: flex; flex-direction: column; gap: 0.5rem; padding: 1rem; margin-bottom: 0.75rem; border-radius: 0.9rem; background: var(--surface); border: 1px solid var(--line); }
  .pack strong { font-family: var(--font-display); font-size: 1.2rem; text-transform: uppercase; }
</style>
