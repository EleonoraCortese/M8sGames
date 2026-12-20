import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import { flushSync } from 'svelte';
import * as device from '../../src/lib/device';
import App from '../../src/App.svelte';
import { app, resetApp } from '../../src/lib/store.svelte';
import { NCC_CLASSICS, NCC_THEMES } from '../../src/data/ncc';
import { NCC_LETTERS } from '../../src/lib/ncc';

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
  app.screen = 'ncc';
});
afterEach(() => vi.useRealTimers());

const btn = (name: string | RegExp) => screen.getByRole('button', { name });
const phoneBack = () => {
  window.dispatchEvent(new PopStateEvent('popstate'));
  flushSync();
};

const click = (name: string | RegExp) => fireEvent.click(btn(name));
const items = () => screen.queryAllByRole('listitem').map((e) => e.textContent?.trim());
const letter = () => screen.queryByLabelText('Lettera')?.textContent?.trim();
const wait = (ms: number) => {
  vi.advanceTimersByTime(ms);
  flushSync();
};

async function startTurn() {
  await click('Via');
  wait(1000); // dado (8 x 60 ms) + protezione dal doppio tocco
}

describe('Nomi Cose Città', () => {
  it('opens with 2 min, 6 categories and every theme on', () => {
    render(App);
    expect(btn('2 min').getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByText('6 categorie')).toBeTruthy();
    const boxes = screen.getAllByRole('checkbox') as HTMLInputElement[];
    expect(boxes).toHaveLength(10);
    expect(boxes.every((b) => b.checked)).toBe(true);
  });

  it('Via rolls a letter, then shows the categories and starts the clock', async () => {
    render(App);
    await startTurn();
    expect(NCC_LETTERS).toContain(letter());
    const list = items();
    expect(list).toHaveLength(6);
    expect(NCC_CLASSICS).toContain(list[0]);
    expect(screen.getByText('2:00')).toBeTruthy();
    expect(device.keepAwake).toHaveBeenCalledTimes(1);
  });

  it('time up: alarm once, letter and categories stay', async () => {
    render(App);
    await click('1 min');
    await startTurn();
    const list = items();
    const l = letter();
    wait(61_000);
    expect(screen.getByText('Tempo scaduto')).toBeTruthy();
    expect(items()).toEqual(list);
    expect(letter()).toBe(l);
    expect(device.buzz).toHaveBeenCalledTimes(1);
    expect(device.beep).toHaveBeenCalledTimes(1);
    expect(release).toHaveBeenCalled();
  });

  it('Stop! ends the turn with one alarm, and time running out later does nothing', async () => {
    render(App);
    await click('1 min');
    await startTurn();
    await click('Stop!');
    expect(screen.getByRole('status').textContent).toMatch('Stop!');
    expect(device.buzz).toHaveBeenCalledTimes(1);
    wait(120_000);
    document.dispatchEvent(new Event('visibilitychange'));
    flushSync();
    expect(device.buzz).toHaveBeenCalledTimes(1);
    expect(device.beep).toHaveBeenCalledTimes(1);
  });

  it('Pausa covers letter and categories and stops the clock', async () => {
    render(App);
    await click('1 min');
    await startTurn();
    const list = items();
    wait(10_000);
    await click('Pausa');
    expect(screen.getByText('In pausa')).toBeTruthy();
    expect(items()).toEqual([]);
    expect(letter()).toBeUndefined();
    wait(120_000);
    expect(device.buzz).not.toHaveBeenCalled();
    expect(screen.getByText('0:50')).toBeTruthy();
    wait(500);
    await click('Riprendi');
    expect(items()).toEqual(list);
    expect(screen.getByText('0:50')).toBeTruthy();
  });

  it('a double tap does not hit the button that appears in the same place', async () => {
    render(App);
    await startTurn();
    await click('Stop!');
    await click('Nuovo turno');
    expect(btn('Nuovo turno')).toBeTruthy();
    expect(screen.getByRole('status').textContent).toMatch('Stop!');
  });

  it('a tap right after the letter appears does not stop the turn', async () => {
    render(App);
    await click('Via');
    wait(500);
    await click('Stop!');
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('the category count stays between 3 and 10', async () => {
    render(App);
    for (let i = 0; i < 6; i++) await click('Più categorie');
    expect(screen.getByText('10 categorie')).toBeTruthy();
    expect((btn('Più categorie') as HTMLButtonElement).disabled).toBe(true);
    for (let i = 0; i < 9; i++) await click('Meno categorie');
    expect(screen.getByText('3 categorie')).toBeTruthy();
    expect((btn('Meno categorie') as HTMLButtonElement).disabled).toBe(true);
  });

  it('too few themes on: message and Via disabled', async () => {
    render(App);
    for (let i = 0; i < 4; i++) await click('Più categorie');
    for (const t of NCC_THEMES) if (t.id !== 'musica') await fireEvent.click(screen.getByLabelText(t.name));
    expect(screen.getByText('Troppo pochi temi per 10 categorie: accendine altri o scegli meno categorie')).toBeTruthy();
    expect((btn('Via') as HTMLButtonElement).disabled).toBe(true);
    for (let i = 0; i < 3; i++) await click('Meno categorie');
    expect(screen.queryByText(/Troppo pochi temi/)).toBeNull();
    expect((btn('Via') as HTMLButtonElement).disabled).toBe(false);
  });

  it('saves the choices and the letters used', async () => {
    render(App);
    await click('3 min');
    await click('Meno categorie');
    await fireEvent.click(screen.getByLabelText('Skate e strada'));
    await startTurn();
    flushSync();
    expect(app.ncc.seconds).toBe(180);
    expect(app.ncc.count).toBe(5);
    expect(app.ncc.off).toEqual(['skate']);
    expect(app.ncc.used).toEqual([letter()]);
    const saved = JSON.parse(localStorage.getItem('fg:v1:ncc')!);
    expect(saved).toMatchObject({ seconds: 180, count: 5, off: ['skate'] });
  });

  it('Nuovo turno goes back to the choices, keeping them', async () => {
    render(App);
    await click('4 min');
    await startTurn();
    await click('Stop!');
    wait(500);
    await click('Nuovo turno');
    expect(btn('4 min').getAttribute('aria-pressed')).toBe('true');
    expect(btn('Via')).toBeTruthy();
  });

  it('leaving during the turn: no alarm later, wake lock released', async () => {
    render(App);
    await startTurn();
    await click('Indietro');
    await click('Esci');
    expect(app.screen).toBe('home');
    wait(600_000);
    document.dispatchEvent(new Event('visibilitychange'));
    expect(device.buzz).not.toHaveBeenCalled();
    expect(device.beep).not.toHaveBeenCalled();
    expect(release).toHaveBeenCalled();
  });

  it('leaving while the die rolls does not start a turn', async () => {
    render(App);
    await click('Via');
    await click('Indietro');
    wait(10_000);
    expect(device.keepAwake).not.toHaveBeenCalled();
    expect(app.ncc.used).toEqual([]);
  });

  it('Pausa tapped just as time runs out ends the turn instead of pausing', async () => {
    render(App);
    await click('1 min');
    await startTurn();
    vi.setSystemTime(Date.now() + 61_000); // il tempo è scaduto ma il controllo periodico non è ancora passato
    await click('Pausa');
    expect(screen.queryByText('In pausa')).toBeNull();
    expect(screen.getByText('Tempo scaduto')).toBeTruthy();
    expect(device.buzz).toHaveBeenCalledTimes(1);
  });

  it('phone back during a turn pauses and asks before leaving', async () => {
    render(App);
    await startTurn();
    phoneBack();
    expect(app.screen).toBe('ncc');
    expect(screen.getByText('In pausa')).toBeTruthy();
    expect(screen.getByText('Abbandonare la partita?')).toBeTruthy();
    phoneBack(); // un secondo indietro chiude la domanda
    expect(screen.queryByText('Abbandonare la partita?')).toBeNull();
    expect(app.screen).toBe('ncc');
    await click('Indietro');
    await click('Esci');
    expect(app.screen).toBe('home');
  });

  it('phone back after the turn ends goes straight Home', async () => {
    render(App);
    await startTurn();
    await click('Stop!');
    phoneBack();
    expect(app.screen).toBe('home');
  });
});

describe('Nomi Cose Città clock', () => {
  it('turns yellow near the end', async () => {
    render(App);
    await click('1 min');
    await startTurn();
    wait(30_000);
    expect(document.querySelector('.clock')?.classList.contains('warn')).toBe(false);
    wait(22_000);
    expect(document.querySelector('.clock')?.classList.contains('warn')).toBe(true);
  });
});
