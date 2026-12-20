import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import { flushSync } from 'svelte';
import * as device from '../../src/lib/device';
import App from '../../src/App.svelte';
import { app, resetApp } from '../../src/lib/store.svelte';

const release = vi.hoisted(() => vi.fn());
vi.mock('../../src/lib/device', () => ({
  keepAwake: vi.fn(async () => release),
  buzz: vi.fn(),
  beep: vi.fn(),
  primeAudio: vi.fn(),
}));

window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers();
  localStorage.clear();
  resetApp();
  app.screen = 'paroliere';
});
afterEach(() => vi.useRealTimers());

const phoneBack = () => {
  window.dispatchEvent(new PopStateEvent('popstate'));
  flushSync();
};

const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const cells = () => screen.queryAllByRole('gridcell').map((c) => c.textContent?.trim());
const pressed = (name: string) => screen.getByRole('button', { name }).getAttribute('aria-pressed');

describe('Paroliere', () => {
  it('opens covered, with 3 min selected', () => {
    render(App);
    expect(screen.getByText('Griglia coperta')).toBeTruthy();
    expect(cells()).toEqual([]);
    expect(pressed('3 min')).toBe('true');
    expect(pressed('2 min')).toBe('false');
  });

  it('Via uncovers 16 cells and starts the chosen duration', async () => {
    render(App);
    await click('2 min');
    await click('Via');
    expect(cells()).toHaveLength(16);
    expect(screen.getByRole('grid', { name: 'Griglia' })).toBeTruthy();
    expect(screen.getByText('2:00')).toBeTruthy();
    expect(device.primeAudio).toHaveBeenCalled();
    expect(device.keepAwake).toHaveBeenCalledTimes(1);
  });

  it('time up: alarm once, grid stays visible, wake lock released', async () => {
    render(App);
    await click('1 min');
    await click('Via');
    const grid = cells();
    vi.advanceTimersByTime(61_000);
    await vi.runOnlyPendingTimersAsync();
    flushSync();
    expect(screen.getByText('Tempo scaduto')).toBeTruthy();
    expect(cells()).toEqual(grid);
    expect(device.buzz).toHaveBeenCalledTimes(1);
    expect(device.beep).toHaveBeenCalledTimes(1);
    expect(release).toHaveBeenCalled();
    vi.advanceTimersByTime(60_000);
    document.dispatchEvent(new Event('visibilitychange'));
    flushSync();
    expect(device.buzz).toHaveBeenCalledTimes(1);
    expect(device.beep).toHaveBeenCalledTimes(1);
  });

  it('pause covers the grid and stops the clock', async () => {
    render(App);
    await click('1 min');
    await click('Via');
    const grid = cells();
    vi.advanceTimersByTime(10_000);
    flushSync();
    await click('Pausa');
    expect(cells()).toEqual([]);
    expect(screen.getByText('Griglia coperta')).toBeTruthy();
    vi.advanceTimersByTime(120_000);
    flushSync();
    expect(device.buzz).not.toHaveBeenCalled();
    expect(screen.getByText('0:50')).toBeTruthy();
    await click('Riprendi');
    expect(cells()).toEqual(grid);
    expect(screen.getByText('0:50')).toBeTruthy();
  });

  it('Nuova griglia after time up gives a covered, different grid', async () => {
    render(App);
    await click('1 min');
    await click('Via');
    const first = cells();
    vi.advanceTimersByTime(61_000);
    flushSync();
    await click('Nuova griglia');
    expect(cells()).toEqual([]);
    expect(screen.getByText('Griglia coperta')).toBeTruthy();
    vi.advanceTimersByTime(500);
    await click('Via');
    expect(cells()).toHaveLength(16);
    expect(cells()).not.toEqual(first);
    expect(screen.getByText('1:00')).toBeTruthy();
  });

  it('a double tap on Via starts only one timer', async () => {
    render(App);
    const via = screen.getByRole('button', { name: 'Via' });
    await fireEvent.click(via);
    await fireEvent.click(via);
    expect(device.keepAwake).toHaveBeenCalledTimes(1);
  });

  it('saves the chosen duration', async () => {
    render(App);
    await click('2 min');
    expect(app.paroliere.seconds).toBe(120);
    flushSync();
    expect(JSON.parse(localStorage.getItem('fg:v1:paroliere')!)).toEqual({ seconds: 120 });
  });

  it('leaving while the timer runs: back home, no alarm later', async () => {
    render(App);
    await click('Via');
    await click('Indietro');
    await click('Esci');
    expect(app.screen).toBe('home');
    vi.advanceTimersByTime(600_000);
    document.dispatchEvent(new Event('visibilitychange'));
    flushSync();
    expect(device.buzz).not.toHaveBeenCalled();
    expect(device.beep).not.toHaveBeenCalled();
    expect(release).toHaveBeenCalled();
  });

  it('a double tap does not hit the button that takes the old one\'s place', async () => {
    render(App);
    await click('1 min');
    await click('Via');
    await click('Pausa');
    expect(cells()).toHaveLength(16);
    vi.advanceTimersByTime(500);
    flushSync();
    await click('Pausa');
    expect(cells()).toEqual([]);
    vi.advanceTimersByTime(500);
    flushSync();
    await click('Riprendi');
    await click('Pausa');
    expect(cells()).toHaveLength(16);
    vi.advanceTimersByTime(61_000);
    flushSync();
    await click('Nuova griglia');
    await click('Via');
    expect(cells()).toEqual([]);
  });

  it('phone back during a game pauses and asks before leaving', async () => {
    render(App);
    await click('Via');
    phoneBack();
    expect(app.screen).toBe('paroliere');
    expect(cells()).toEqual([]); // in pausa: griglia coperta
    expect(screen.getByText('Abbandonare la partita?')).toBeTruthy();
    await click('Annulla');
    expect(screen.queryByText('Abbandonare la partita?')).toBeNull();
    expect(app.screen).toBe('paroliere');
    vi.advanceTimersByTime(500);
    flushSync();
    await click('Riprendi');
    expect(cells()).toHaveLength(16);
    phoneBack();
    await click('Esci');
    expect(app.screen).toBe('home');
  });

  it('Indietro during a game asks too; before Via it just goes Home', async () => {
    render(App);
    await click('Via');
    await click('Indietro');
    expect(screen.getByText('Abbandonare la partita?')).toBeTruthy();
    expect(app.screen).toBe('paroliere');
    await click('Esci');
    expect(app.screen).toBe('home');
    await vi.runAllTimersAsync(); // il browser completa il "back" chiesto dall'app
    app.screen = 'paroliere';
    flushSync();
    phoneBack();
    expect(app.screen).toBe('home');
  });

  it('a double tap on Indietro keeps the question open', async () => {
    render(App);
    await click('Via');
    await click('Indietro');
    await click('Indietro');
    expect(screen.getByText('Abbandonare la partita?')).toBeTruthy();
  });
});

describe('Paroliere clock', () => {
  it('turns yellow near the end', async () => {
    render(App);
    await click('1 min');
    await click('Via');
    vi.advanceTimersByTime(30_000);
    flushSync();
    expect(document.querySelector('.clock')?.classList.contains('warn')).toBe(false);
    vi.advanceTimersByTime(22_000);
    flushSync();
    expect(document.querySelector('.clock')?.classList.contains('warn')).toBe(true);
  });
});
