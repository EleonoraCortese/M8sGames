import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import Home from '../../src/screens/Home.svelte';
import Dado from '../../src/screens/Dado.svelte';
import { app, resetApp } from '../../src/lib/store.svelte';

beforeEach(() => {
  localStorage.clear();
  resetApp();
  vi.useFakeTimers();
});
afterEach(() => vi.useRealTimers());

describe('Dado', () => {
  it('opens from Home', async () => {
    render(Home);
    await fireEvent.click(screen.getByText('Dado'));
    expect(app.screen).toBe('dado');
  });

  it('rolls one die, then two with a total', async () => {
    render(Dado);
    await fireEvent.click(screen.getByRole('button', { name: 'Lancia' }));
    await vi.advanceTimersByTimeAsync(1000);
    expect(screen.getAllByRole('img')).toHaveLength(1);

    await fireEvent.click(screen.getByText('2 dadi'));
    await fireEvent.click(screen.getByRole('button', { name: 'Lancia' }));
    await vi.advanceTimersByTimeAsync(1000);
    const faces = screen.getAllByRole('img').map((e) => Number(e.getAttribute('aria-label')));
    expect(faces).toHaveLength(2);
    expect(screen.getByText(`Totale ${faces[0] + faces[1]}`)).toBeTruthy();
  });

  it('goes back home', async () => {
    render(Dado);
    await fireEvent.click(screen.getByText('Indietro'));
    expect(app.screen).toBe('home');
  });
});
