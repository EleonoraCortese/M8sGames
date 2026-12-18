import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import Home from '../../src/screens/Home.svelte';
import { app, resetApp } from '../../src/lib/store.svelte';
import { newSession } from '../../src/lib/games/session';

beforeEach(() => {
  localStorage.clear();
  resetApp();
});

describe('Home', () => {
  it('lists six games and opens setup', async () => {
    render(Home);
    expect(screen.getByText('1-2-3 Contatto')).toBeTruthy();
    expect(screen.queryByText(/Riprendi partita/)).toBeNull();
    await fireEvent.click(screen.getByText('Guess the Word'));
    expect(app.screen).toBe('setup');
    expect(app.setupGame).toBe('guess');
  });

  it('offers resume for an unfinished session', async () => {
    app.session = newSession({
      game: 'guess', modes: ['mimo'], participants: ['A', 'B'], seconds: 60, difficulties: [1], categories: ['x'],
      points: { correct: 1, pass: 0, taboo: 0 }, end: { type: 'score', value: 15 },
    });
    render(Home);
    await fireEvent.click(screen.getByText(/Riprendi partita/));
    expect(app.screen).toBe('game');
  });
});
