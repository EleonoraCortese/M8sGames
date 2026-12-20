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

describe('Home after Guess the Word', () => {
  it('lists Guess the Word, Intesa, Contatto and Dado, and not the old games', () => {
    render(Home);
    for (const t of ['Guess the Word', 'Intesa Vincente', '1-2-3 Contatto', 'Dado']) expect(screen.getByText(t)).toBeTruthy();
    for (const t of [/^Mimo$/, /^Disegno$/, /^Taboo$/, /fronte/i]) expect(screen.queryByText(t)).toBeNull();
  });

  it('shows Guess the Word as the big tile, with what it is', () => {
    render(Home);
    const tile = screen.getByRole('button', { name: /Guess the Word/ });
    expect(tile.classList.contains('hero')).toBe(true);
    expect(tile.textContent).toMatch(/Mimo · Disegno · Taboo/);
  });

  it('opens the Paroliere from its tile', async () => {
    render(Home);
    await fireEvent.click(screen.getByRole('button', { name: /Paroliere/ }));
    expect(app.screen).toBe('paroliere');
  });

  it('opens Nomi Cose Città from its tile', async () => {
    render(Home);
    await fireEvent.click(screen.getByRole('button', { name: /Nomi Cose Città/ }));
    expect(app.screen).toBe('ncc');
  });

  it('explains every game on its tile', () => {
    render(Home);
    const lines: [RegExp, RegExp][] = [
      [/Guess the Word/, /Mimo · Disegno · Taboo.*4\+/],
      [/Intesa Vincente/, /una parola per volta.*4\+/],
      [/1-2-3 Contatto/, /parola segreta del custode.*3\+/],
      [/Paroliere/, /parole nella griglia.*2\+/],
      [/Nomi Cose Città/, /tante categorie.*2\+/],
      [/Dado/, /Uno o due dadi/],
    ];
    for (const [name, line] of lines) expect(screen.getByRole('button', { name }).textContent).toMatch(line);
  });
});
