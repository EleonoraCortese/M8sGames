<script lang="ts">
  import { app, drawWord } from '../lib/store.svelte';
  import { beginTurn, setMode } from '../lib/games/session';
  import { MODES } from '../lib/games/modes';
  import { THEMES } from '../lib/games/theme';
  import type { Mode } from '../lib/types';
  import ModeDie from '../components/ModeDie.svelte';
  import Icon from '../components/Icon.svelte';
  import { primeAudio } from '../lib/device';
  import ExitGame from './game/ExitGame.svelte';

  const session = $derived(app.session!);
  const name = $derived(session.settings.participants[session.turnIndex % session.settings.participants.length]);

  const isGuess = $derived(session.settings.game === 'guess');
  const needsRoll = $derived(isGuess && session.mode === null);

  let empty = $state(false);

  function pick(m: Mode) {
    if (app.session) app.session = setMode(app.session, m);
  }

  function go() {
    primeAudio();
    const word = drawWord();
    if (!word) {
      empty = true;
      return;
    }
    empty = false;
    app.session = beginTurn(app.session!, Date.now(), word);
  }
</script>

<main class="handoff">
  <p class="big">Passa il telefono a <strong>{name}</strong></p>
  {#if needsRoll}
    <ModeDie modes={session.settings.modes ?? []} onpick={pick} />
  {:else}
    {#if isGuess && session.mode}
      <div class="mode">
        <Icon name={THEMES[session.mode].icon} size="2.4rem" />
        <span>{MODES[session.mode].name}</span>
      </div>
    {/if}
    {#if empty}
      <p class="error">Parole finite: cambia categorie o azzera le parole uscite</p>
    {/if}
    <button class="btn primary go" onclick={go}>Vai</button>
  {/if}
  <ExitGame />
</main>

<style>
  .handoff { display: flex; flex-direction: column; justify-content: center; min-height: 100vh; min-height: 100dvh; gap: 1.5rem; }
  .big { font-size: 2.2rem; line-height: 1.2; margin: 0; }
  .big strong { display: block; font-size: 3rem; color: var(--accent-soft); overflow-wrap: anywhere; }
  .go { min-height: 96px; font-size: 2rem; }
  .mode {
    align-self: center; display: flex; align-items: center; gap: 0.75rem; padding: 0.9rem 1.4rem;
    border-radius: 1.4rem; background: var(--accent); color: var(--accent-ink); font-size: 1.5rem; font-weight: 700;
  }
</style>
