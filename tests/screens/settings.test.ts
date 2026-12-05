import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import Settings from '../../src/screens/Settings.svelte';
import { app, resetApp } from '../../src/lib/store.svelte';

beforeEach(() => {
  localStorage.clear();
  resetApp();
});

describe('Settings screen', () => {
  it('resets history after confirm', async () => {
    app.history = { ciao: 1 };
    render(Settings);
    await fireEvent.click(screen.getByText('Azzera parole già uscite'));
    expect(Object.keys(app.history).length).toBe(1);
    await fireEvent.click(screen.getByText('Sì, azzera'));
    expect(app.history).toEqual({});
  });

  it('restores a reported word', async () => {
    app.reported = ['ciao', 'mare'];
    render(Settings);
    await fireEvent.click(screen.getByRole('button', { name: 'Ripristina ciao' }));
    expect(app.reported).toEqual(['mare']);
  });
});
