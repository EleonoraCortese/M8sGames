<script lang="ts">
  import type { Mode } from '../lib/types';
  import { MODES, dieFaces, rollFace, type Face } from '../lib/games/modes';
  import { THEMES, themeStyle } from '../lib/games/theme';
  import Icon from './Icon.svelte';

  let { modes, onpick }: { modes: Mode[]; onpick: (m: Mode) => void } = $props();

  const faces = $derived(dieFaces(modes) ?? []);
  const choices = $derived(faces.filter((f): f is Mode => f !== 'choice').filter((m, i, a) => a.indexOf(m) === i));

  let face = $state<Face | null>(null); // null finché non si tira
  let rolling = $state(false);
  let done = $state(false); // modalità scelta: il dado non si tira più

  // Qualche faccia a caso in rapida successione, poi il risultato.
  function roll() {
    if (rolling || done || faces.length === 0) return;
    rolling = true;
    let steps = 0;
    const id = setInterval(() => {
      face = rollFace(faces);
      if (++steps < 8) return;
      clearInterval(id);
      face = rollFace(faces);
      rolling = false;
      try { navigator.vibrate?.(40); } catch { /* non supportato */ }
      if (face !== 'choice') pick(face);
    }, 60);
  }

  function pick(m: Mode) {
    if (done) return;
    done = true;
    face = m;
    onpick(m);
  }
</script>

{#if face === null || rolling}
  <button class="die idle" class:rolling onclick={roll} aria-label="Tira il dado">
    {#if face && face !== 'choice'}
      <Icon name={THEMES[face].icon} size="3rem" />
    {:else if face === 'choice'}
      <Icon name="question-mark" size="3rem" />
    {:else}
      <span class="hint">Tocca per tirare</span>
    {/if}
  </button>
{:else if face === 'choice'}
  <div class="die choice">
    <Icon name="question-mark" size="2.4rem" />
    <span class="label">Scegli tu</span>
  </div>
  <div class="options">
    {#each choices as m (m)}
      <button class="option" style={themeStyle(m)} onclick={() => pick(m)}>
        <Icon name={THEMES[m].icon} /> {MODES[m].name}
      </button>
    {/each}
  </div>
{:else}
  <div class="die result" style={themeStyle(face)}>
    <Icon name={THEMES[face].icon} size="3rem" />
    <span class="label">{MODES[face].name}</span>
  </div>
{/if}

<style>
  .die {
    align-self: center; width: min(52vw, 11rem); aspect-ratio: 1; border-radius: 22%;
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 0.4rem;
    border: 0; padding: 0.5rem; font-size: 1.1rem; font-weight: 700;
  }
  .idle, .choice { background: transparent; color: #fafafa; border: 2px solid var(--cyan); box-shadow: 0 0 14px var(--cyan), inset 0 0 12px color-mix(in srgb, var(--cyan) 30%, transparent); font-family: var(--font-display); text-transform: uppercase; }
  .idle { transition: transform 0.1s; }
  .idle.rolling { transform: rotate(-8deg) scale(0.95); }
  .hint { font-family: system-ui, sans-serif; text-transform: none; font-size: 0.85rem; font-weight: 600; color: var(--muted); }
  .result { background: var(--accent); color: var(--accent-ink); box-shadow: 0 0 16px var(--accent); font-family: var(--font-display); text-transform: uppercase; }
  .label { font-size: 1.15rem; }
  .options { display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; gap: 0.5rem; }
  .option {
    min-height: 60px; border: 0; border-radius: 1.1rem; font-size: 1.05rem; font-weight: 700;
    background: var(--accent); color: var(--accent-ink);
    display: flex; align-items: center; justify-content: center; gap: 0.4rem;
  }
</style>
