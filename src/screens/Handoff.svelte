<script lang="ts">
  import { app, drawWord } from '../lib/store.svelte';
  import { beginTurn, setMode } from '../lib/games/session';
  import { MODES } from '../lib/games/modes';
  import { THEMES, teamColor } from '../lib/games/theme';
  import type { Mode } from '../lib/types';
  import ModeDie from '../components/ModeDie.svelte';
  import Icon from '../components/Icon.svelte';
  import { primeAudio } from '../lib/device';
  import ExitGame from './game/ExitGame.svelte';

  const session = $derived(app.session!);
  const name = $derived(session.settings.participants[session.turnIndex % session.settings.participants.length]);

  const team = $derived(teamColor(session.turnIndex % session.settings.participants.length));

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
  <div class="who">
    <Icon name="device-mobile-share" size="3rem" />
    <p class="big">Passa il telefono a <strong style:color={team}>{name}</strong></p>
    <p class="hint">Gli altri non guardano lo schermo</p>
  </div>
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
  .who { display: flex; flex-direction: column; align-items: center; gap: 0.5rem; }
  .who :global(.icon) { color: var(--accent); filter: drop-shadow(0 0 8px var(--accent)); }
  .big { margin: 0; font-size: 0.8rem; letter-spacing: 0.2em; text-transform: uppercase; color: var(--muted); }
  .big strong {
    display: block; margin-top: 0.4rem; font-family: var(--font-display); font-size: 2.8rem; line-height: 1.05;
    letter-spacing: 0.02em; text-shadow: 0 0 14px currentColor; overflow-wrap: anywhere;
  }
  .hint { margin: 0; font-size: 0.8rem; color: var(--muted); }
  .go { min-height: 96px; font-size: 2rem; }
  .mode {
    align-self: center; display: flex; align-items: center; gap: 0.75rem; padding: 0.9rem 1.4rem;
    border-radius: 1.4rem; border: 2px solid var(--accent); color: var(--accent);
    box-shadow: 0 0 12px var(--accent); font-family: var(--font-display); font-size: 1.4rem; font-weight: 700; text-transform: uppercase;
  }
</style>
