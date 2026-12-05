import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import Contatto from '../../src/screens/Contatto.svelte';
import { app, resetApp } from '../../src/lib/store.svelte';

beforeEach(() => {
  localStorage.clear();
  resetApp();
});

describe('Contatto screen', () => {
  it('types a word, toggles letters, apostrophe is not a button', async () => {
    render(Contatto);
    await fireEvent.input(screen.getByLabelText('Custode, scrivi la parola segreta'), {
      target: { value: "all'a" },
    });
    await fireEvent.click(screen.getByText('Conferma'));
    const tiles = screen.getAllByRole('button', { pressed: false });
    expect(tiles.length).toBe(4);
    expect(screen.queryByRole('button', { name: "'" })).toBeNull();
    await fireEvent.click(tiles[0]);
    expect(screen.getAllByRole('button', { pressed: true }).length).toBe(1);
    expect(screen.getAllByRole('button', { pressed: true })[0].getAttribute('aria-pressed')).toBe('true');
    await fireEvent.click(screen.getAllByRole('button', { pressed: true })[0]);
    expect(screen.queryAllByRole('button', { pressed: true }).length).toBe(0);
  });

  it('new custode resets after inline confirm', async () => {
    render(Contatto);
    await fireEvent.input(screen.getByLabelText('Custode, scrivi la parola segreta'), { target: { value: 'ciao' } });
    await fireEvent.click(screen.getByText('Conferma'));
    await fireEvent.click(screen.getByText('Parola indovinata — nuovo custode'));
    expect(app.contatto.word).toBe('CIAO');
    await fireEvent.click(screen.getByText('Sì, nuovo custode'));
    expect(app.contatto).toEqual({ word: null, found: [] });
  });

  it('renders each word in its own wrapper', async () => {
    render(Contatto);
    await fireEvent.input(screen.getByLabelText('Custode, scrivi la parola segreta'), { target: { value: 'il  malessere' } });
    await fireEvent.click(screen.getByText('Conferma'));
    const words = screen.getAllByTestId('word');
    expect(words.length).toBe(2);
    expect(words[0].querySelectorAll('button').length).toBe(2);
    expect(words[1].querySelectorAll('button').length).toBe(9);
  });
});
