import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import ModeDie from '../../src/components/ModeDie.svelte';

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

async function roll() {
  await fireEvent.click(screen.getByRole('button', { name: 'Tira il dado' }));
  await vi.advanceTimersByTimeAsync(1000);
}

describe('ModeDie', () => {
  it('rolls and picks the mode on the face', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const onpick = vi.fn();
    render(ModeDie, { modes: ['mimo', 'disegno', 'taboo'], onpick });
    expect(onpick).not.toHaveBeenCalled();
    await roll();
    expect(onpick).toHaveBeenCalledExactlyOnceWith('mimo');
    expect(screen.getByText('Mimo')).toBeTruthy();
  });

  it('on "Scegli tu" lets the player pick one of the active modes', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.9);
    const onpick = vi.fn();
    render(ModeDie, { modes: ['mimo', 'taboo'], onpick });
    await roll();
    expect(screen.getByText('Scegli tu')).toBeTruthy();
    expect(onpick).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'Disegno' })).toBeNull();
    await fireEvent.click(screen.getByRole('button', { name: 'Taboo' }));
    expect(onpick).toHaveBeenCalledExactlyOnceWith('taboo');
  });

  it('ignores taps after the pick', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const onpick = vi.fn();
    render(ModeDie, { modes: ['mimo', 'taboo'], onpick });
    await roll();
    const die = screen.queryByRole('button', { name: 'Tira il dado' });
    if (die) {
      await fireEvent.click(die);
      await vi.advanceTimersByTimeAsync(1000);
    }
    expect(onpick).toHaveBeenCalledTimes(1);
  });
});
