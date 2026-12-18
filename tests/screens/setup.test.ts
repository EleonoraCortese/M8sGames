import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import { flushSync } from 'svelte';
import Setup from '../../src/screens/Setup.svelte';
import { app, resetApp } from '../../src/lib/store.svelte';
import { CATEGORIES } from '../../src/lib/words/dictionary';
import { newSession } from '../../src/lib/games/session';

beforeEach(() => {
  localStorage.clear();
  resetApp();
  app.setupGame = 'guess';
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
    expect(screen.getByText(/Nessuna parola/)).toBeTruthy();
  });

  it('shows no-words message when every difficulty is off', async () => {
    render(Setup);
    for (const d of [1, 2, 3]) {
      await fireEvent.click(screen.getByRole('checkbox', { name: `Difficoltà ${d}` }));
    }
    expect(startBtn().disabled).toBe(true);
    expect(screen.getByText(/Nessuna parola/)).toBeTruthy();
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
    expect(app.session?.settings.game).toBe('guess');
    expect(app.session?.settings.end).toEqual({ type: 'score', value: 15 });
    expect(app.lastSettings.guess).toBeTruthy();
    expect(JSON.parse(localStorage.getItem('fg:v1:session')!).settings.game).toBe('guess');
  });

  it('disables start when the end value is cleared', async () => {
    render(Setup);
    await fireEvent.input(screen.getByLabelText('Valore di fine'), { target: { value: '' } });
    expect(startBtn().disabled).toBe(true);
    expect(screen.getByText('Il traguardo deve essere almeno 1')).toBeTruthy();
  });

  it('keeps saved categories, drops stale ids and enables new packs', () => {
    app.packs = [{ id: 'p-new', name: 'Nuovo', games: ['taboo'], entries: [{ w: 'zzz', t: ['a', 'b', 'c', 'd'] }] }];
    app.lastSettings.guess = {
      game: 'guess', modes: ['mimo', 'disegno', 'taboo'], participants: ['A', 'B'], seconds: 60, difficulties: [1, 2, 3],
      categories: [CATEGORIES[0].id, 'gone'], points: { correct: 1, pass: 0, taboo: -1 },
      end: { type: 'score', value: 15 },
    };
    render(Setup);
    const on = (n: string) => (screen.getByRole('checkbox', { name: n }) as HTMLInputElement).checked;
    expect(on(CATEGORIES[0].name)).toBe(true);
    expect(on(CATEGORIES[1].name)).toBe(false);
    expect(on('Nuovo')).toBe(true);
  });

  it('tolerates a saved entry with missing or malformed fields', async () => {
    (app.lastSettings as Record<string, unknown>).guess = {
      participants: ['A', 'B'], categories: 'x', end: { type: 'score' }, points: null, difficulties: 7,
    };
    render(Setup);
    expect((screen.getAllByLabelText(/Nome partecipante/)[0] as HTMLInputElement).value).toBe('A');
    expect((screen.getByLabelText('Valore di fine') as HTMLInputElement).value).toBe('15');
    expect(startBtn().disabled).toBe(false);
    await fireEvent.click(startBtn());
    expect(app.session?.settings.points).toEqual({ correct: 1, pass: 0, taboo: -1 });
  });

  it('tolerates a saved entry that is not an object', () => {
    (app.lastSettings as Record<string, unknown>).guess = 'oops';
    render(Setup);
    expect(startBtn().disabled).toBe(false);
  });

  it('asks before replacing an unfinished game', async () => {
    app.session = newSession({
      game: 'guess', modes: ['mimo'], participants: ['X', 'Y'], seconds: 60, difficulties: [1], categories: ['x'],
      points: { correct: 1, pass: 0, taboo: 0 }, end: { type: 'score', value: 15 },
    });
    render(Setup);
    await fireEvent.click(startBtn());
    expect(screen.getByText("C'è una partita in corso: iniziarne una nuova la cancella")).toBeTruthy();
    expect(app.session?.settings.modes).toEqual(['mimo']);
    expect(app.screen).toBe('home');
    await fireEvent.click(screen.getByRole('button', { name: 'Annulla' }));
    expect(screen.queryByText(/partita in corso/)).toBeNull();
    await fireEvent.click(startBtn());
    await fireEvent.click(screen.getByRole('button', { name: 'Inizia nuova partita' }));
    expect(app.session?.settings.game).toBe('guess');
    expect(app.screen).toBe('game');
  });

  it('does not ask when the previous game is finished', async () => {
    const old = newSession({
      game: 'guess', modes: ['mimo'], participants: ['X', 'Y'], seconds: 60, difficulties: [1], categories: ['x'],
      points: { correct: 1, pass: 0, taboo: 0 }, end: { type: 'score', value: 15 },
    });
    app.session = { ...old, phase: 'finished' };
    render(Setup);
    await fireEvent.click(startBtn());
    expect(app.session?.settings.game).toBe('guess');
  });
});

describe('Setup: Guess the Word modes', () => {
  const mode = (name: string) => screen.getByRole('checkbox', { name }) as HTMLInputElement;

  it('offers the three modes, all on by default', () => {
    render(Setup);
    expect(screen.getByText('Modalità')).toBeTruthy();
    for (const m of ['Mimo', 'Disegno', 'Taboo']) expect(mode(m).checked).toBe(true);
  });

  it('starts from the saved modes', () => {
    app.lastSettings.guess = {
      game: 'guess', modes: ['taboo'], participants: ['A', 'B'], seconds: 60, difficulties: [1, 2, 3],
      categories: CATEGORIES.map((c) => c.id), points: { correct: 1, pass: 0, taboo: -1 }, end: { type: 'score', value: 15 },
    };
    render(Setup);
    expect(mode('Mimo').checked).toBe(false);
    expect(mode('Taboo').checked).toBe(true);
  });

  it('needs at least one mode', async () => {
    render(Setup);
    for (const m of ['Mimo', 'Disegno', 'Taboo']) await fireEvent.click(mode(m));
    expect(screen.getByText('Scegli almeno una modalità')).toBeTruthy();
    expect(startBtn().disabled).toBe(true);
  });

  it('names the mode that has no words with the current filters', async () => {
    app.packs = [{ id: 'solo-mimo', name: 'Solo mimo', games: ['mimo'], entries: [{ w: 'Saltare' }] }];
    render(Setup);
    for (const c of CATEGORIES) await fireEvent.click(screen.getByRole('checkbox', { name: c.name }));
    await fireEvent.click(mode('Taboo'));
    expect(screen.getByText('Nessuna parola per Disegno con questi filtri')).toBeTruthy();
    expect(startBtn().disabled).toBe(true);
    await fireEvent.click(mode('Disegno'));
    expect(startBtn().disabled).toBe(false);
  });

  it('shows the forbidden-word points only with Taboo on', async () => {
    render(Setup);
    expect(screen.getByText('Punti per parola vietata')).toBeTruthy();
    await fireEvent.click(mode('Taboo'));
    expect(screen.queryByText('Punti per parola vietata')).toBeNull();
  });

  it('saves the chosen modes in the game', async () => {
    render(Setup);
    await fireEvent.click(mode('Disegno'));
    await fireEvent.click(startBtn());
    expect(app.session?.settings.modes).toEqual(['mimo', 'taboo']);
    expect(app.lastSettings.guess?.modes).toEqual(['mimo', 'taboo']);
  });
});
