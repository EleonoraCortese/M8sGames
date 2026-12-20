import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import { flushSync } from 'svelte';
import App from '../../src/App.svelte';
import { app, resetApp } from '../../src/lib/store.svelte';

vi.mock('../../src/lib/device', () => ({
  keepAwake: vi.fn(async () => () => {}),
  buzz: vi.fn(),
  beep: vi.fn(),
  primeAudio: vi.fn(),
}));

window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;

beforeEach(() => {
  localStorage.clear();
  resetApp();
});

const phoneBack = () => {
  window.dispatchEvent(new PopStateEvent('popstate'));
  flushSync();
};
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));

describe('phone back closes an open question instead of leaving the screen', () => {
  it('Pacchetti: delete question', async () => {
    app.packs.push({ id: 'p1', name: 'A', games: ['mimo'], entries: [{ w: 'x' }] });
    app.screen = 'packs';
    render(App);
    await click('Elimina');
    phoneBack();
    expect(app.screen).toBe('packs');
    expect(screen.queryByText('Sì, elimina')).toBeNull();
    phoneBack();
    expect(app.screen).toBe('home');
  });

  it('Pacchetti: an untouched editor just closes', async () => {
    app.screen = 'packs';
    render(App);
    await click('Nuovo pacchetto');
    phoneBack();
    expect(app.screen).toBe('packs');
    expect(screen.getByRole('heading', { name: 'Pacchetti' })).toBeTruthy();
  });

  it('Pacchetti: with words typed, asks before throwing them away', async () => {
    app.screen = 'packs';
    render(App);
    await click('Nuovo pacchetto');
    await fireEvent.input(screen.getByLabelText('Parole'), { target: { value: 'Ollie' } });
    phoneBack();
    expect(screen.getByText('Uscire senza salvare?')).toBeTruthy();
    await click('Continua a modificare');
    expect((screen.getByLabelText('Parole') as HTMLTextAreaElement).value).toBe('Ollie');
    phoneBack();
    phoneBack(); // un secondo indietro chiude la domanda
    expect(screen.queryByText('Uscire senza salvare?')).toBeNull();
    phoneBack();
    await click('Esci senza salvare');
    expect(screen.getByRole('heading', { name: 'Pacchetti' })).toBeTruthy();
    expect(app.packs).toEqual([]);
  });

  it('Impostazioni: reset question', async () => {
    app.screen = 'settings';
    render(App);
    await click('Azzera parole già uscite');
    phoneBack();
    expect(app.screen).toBe('settings');
    expect(screen.queryByText('Sì, azzera')).toBeNull();
  });

  it('Contatto: new keeper question', async () => {
    app.contatto = { word: 'CANE', found: [false, false, false, false] };
    app.screen = 'contatto';
    render(App);
    await click(/nuovo custode/);
    phoneBack();
    expect(app.screen).toBe('contatto');
    expect(screen.queryByText('Sì, nuovo custode')).toBeNull();
  });
});
