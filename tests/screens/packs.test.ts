import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import Packs from '../../src/screens/Packs.svelte';
import { app, resetApp } from '../../src/lib/store.svelte';

beforeEach(() => {
  localStorage.clear();
  resetApp();
});

describe('Packs screen', () => {
  it('creates a pack from pasted text and warns about Taboo entries without forbidden words', async () => {
    render(Packs);
    await fireEvent.click(screen.getByText('Nuovo pacchetto'));
    expect((screen.getByText('Salva') as HTMLButtonElement).disabled).toBe(true);
    await fireEvent.input(screen.getByLabelText('Nome del pacchetto'), { target: { value: 'Skate' } });
    await fireEvent.input(screen.getByLabelText('Parole'), {
      target: { value: 'Ollie\nKickflip: tavola, girare, piede, salto' },
    });
    await fireEvent.click(screen.getByRole('button', { name: 'Mimo' }));
    await fireEvent.click(screen.getByRole('button', { name: 'Taboo' }));
    expect(screen.getByText('1 parola non verrà usata a Taboo')).toBeTruthy();
    expect(screen.getByText('2 parole')).toBeTruthy();
    await fireEvent.click(screen.getByText('Salva'));
    expect(app.packs.length).toBe(1);
    expect(app.packs[0].name).toBe('Skate');
    expect(app.packs[0].games).toEqual(['mimo', 'taboo']);
    expect(app.packs[0].entries).toEqual([{ w: 'Ollie' }, { w: 'Kickflip', t: ['tavola', 'girare', 'piede', 'salto'] }]);
  });

  it('edits and deletes with inline confirm', async () => {
    app.packs.push({ id: 'p1', name: 'A', games: ['mimo'], entries: [{ w: 'x', t: ['a', 'b'] }, { w: 'y' }] });
    render(Packs);
    await fireEvent.click(screen.getByText('Modifica'));
    expect((screen.getByLabelText('Parole') as HTMLTextAreaElement).value).toBe('x: a, b\ny');
    await fireEvent.click(screen.getByText('Annulla'));
    await fireEvent.click(screen.getByText('Elimina'));
    expect(app.packs.length).toBe(1);
    await fireEvent.click(screen.getByText('Sì, elimina'));
    expect(app.packs.length).toBe(0);
  });
});

describe('Packs after Guess the Word', () => {
  it('offers the three modes and Intesa Vincente, never Telefono sulla fronte', async () => {
    app.screen = 'packs';
    render(Packs);
    await fireEvent.click(screen.getByRole('button', { name: /Nuovo pacchetto/ }));
    for (const t of ['Mimo', 'Disegno', 'Taboo', 'Intesa Vincente']) expect(screen.getByRole('button', { name: t })).toBeTruthy();
    expect(screen.queryByText(/fronte/i)).toBeNull();
  });
});
