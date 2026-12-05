import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import { flushSync } from 'svelte';
import Setup from '../../src/screens/Setup.svelte';
import { app, resetApp } from '../../src/lib/store.svelte';
import { CATEGORIES } from '../../src/lib/words/dictionary';

beforeEach(() => {
  localStorage.clear();
  resetApp();
  app.setupGame = 'taboo';
});

const startBtn = () => screen.getByRole('button', { name: 'Inizia' }) as HTMLButtonElement;

describe('Setup', () => {
  it('start disabled when pool empty', async () => {
    render(Setup);
    expect(startBtn().disabled).toBe(false);
    for (const c of CATEGORIES) {
      await fireEvent.click(screen.getByRole('checkbox', { name: c.name }));
    }
    expect(startBtn().disabled).toBe(true);
    expect(screen.getByText(/Nessuna parola disponibile/)).toBeTruthy();
  });

  it('shows no-words message when every difficulty is off', async () => {
    render(Setup);
    for (const d of [1, 2, 3]) {
      await fireEvent.click(screen.getByRole('checkbox', { name: `Difficoltà ${d}` }));
    }
    expect(startBtn().disabled).toBe(true);
    expect(screen.getByText(/Nessuna parola disponibile/)).toBeTruthy();
  });

  it('start disabled with duplicate team names', async () => {
    render(Setup);
    const inputs = screen.getAllByLabelText(/Nome partecipante/) as HTMLInputElement[];
    await fireEvent.input(inputs[1], { target: { value: 'Squadra 1' } });
    expect(startBtn().disabled).toBe(true);
    expect(screen.getByText('I nomi devono essere diversi')).toBeTruthy();
  });

  it('start creates the session, goes to game and persists', async () => {
    render(Setup);
    await fireEvent.click(startBtn());
    flushSync();
    expect(app.screen).toBe('game');
    expect(app.session?.settings.game).toBe('taboo');
    expect(app.session?.settings.end).toEqual({ type: 'score', value: 15 });
    expect(app.lastSettings.taboo).toBeTruthy();
    expect(JSON.parse(localStorage.getItem('fg:v1:session')!).settings.game).toBe('taboo');
  });
});
