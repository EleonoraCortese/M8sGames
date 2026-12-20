import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import { flushSync } from 'svelte';
import * as device from '../../src/lib/device';
import App from '../../src/App.svelte';
import { app, resetApp } from '../../src/lib/store.svelte';
import { GAMES } from '../../src/lib/games/registry';
import { newSession, type GameSettings } from '../../src/lib/games/session';
import type { WordTag } from '../../src/lib/types';

const release = vi.hoisted(() => vi.fn());
vi.mock('../../src/lib/device', () => ({
  keepAwake: vi.fn(async () => release),
  buzz: vi.fn(),
  beep: vi.fn(),
  primeAudio: vi.fn(),
}));

const WORDS = ['Alfabeto1', 'Bicicletta2', 'Cammello3', 'Dirigibile4', 'Elefante5', 'Farfalla6'];

/** Avvia una partita: una modalità di Guess the Word (fissa, quindi senza dado) oppure Intesa. */
function start(kind: WordTag, over: Partial<GameSettings> = {}) {
  const game = kind === 'intesa' ? 'intesa' : 'guess';
  const g = GAMES[game];
  app.packs = [
    {
      id: 'tp',
      name: 'Test',
      games: [kind],
      entries: WORDS.map((w) => ({ w, t: ['uno', 'due', 'tre', 'quattro'] })),
    },
  ];
  app.session = newSession({
    game,
    ...(game === 'guess' ? { modes: [kind as Exclude<WordTag, 'intesa'>] } : {}),
    participants: ['Ale', 'Bea'],
    seconds: 30,
    difficulties: [1, 2, 3],
    categories: ['tp'],
    points: { ...g.points },
    ...(g.maxPasses !== undefined ? { maxPasses: g.maxPasses } : {}),
    end: { type: 'score', value: 15 },
    ...over,
  });
  app.screen = 'game';
}

// jsdom lacks ResizeObserver (used by bind:clientWidth in Turn).
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver;

const scrollTo = vi.fn();
window.scrollTo = scrollTo as unknown as typeof window.scrollTo;

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers();
  localStorage.clear();
  resetApp();
});
afterEach(() => {
  vi.useRealTimers();
});

const phoneBack = () => {
  window.dispatchEvent(new PopStateEvent('popstate'));
  flushSync();
};

const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const shownWords = () => WORDS.filter((w) => screen.queryByText(new RegExp(w)));

describe('game flow', () => {
  it('handoff hides the word', () => {
    start('mimo');
    render(App);
    expect(screen.getByText(/Passa il telefono a/)).toBeTruthy();
    expect(screen.getByText('Ale')).toBeTruthy();
    expect(shownWords()).toEqual([]);
    expect(screen.queryByText(/fronte/)).toBeNull();
  });

  it('full turn', async () => {
    start('mimo');
    render(App);
    await click('Vai');
    expect(shownWords()).toHaveLength(1);
    await click('✓ Indovinata');
    vi.advanceTimersByTime(300);
    await click('✓ Indovinata');
    vi.advanceTimersByTime(31_000);
    flushSync();
    expect(screen.getByText(/Riepilogo del turno/)).toBeTruthy();
    expect(device.buzz).toHaveBeenCalledTimes(1);
    expect(device.beep).toHaveBeenCalledTimes(1);
    expect(release).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(10_000);
    document.dispatchEvent(new Event('visibilitychange'));
    flushSync();
    expect(device.buzz).toHaveBeenCalledTimes(1);
    expect(device.beep).toHaveBeenCalledTimes(1);
    expect(release).toHaveBeenCalledTimes(1);
    expect(screen.getAllByRole('button').filter((b) => /Indovinata/.test(b.textContent ?? ''))).toHaveLength(2);
    expect(screen.getByText('+2 punti')).toBeTruthy();

    // tap an outcome: correct -> pass
    const rows = screen.getAllByRole('button').filter((b) => /Indovinata/.test(b.textContent ?? ''));
    await fireEvent.click(rows[0]);
    expect(screen.getByText('+1 punto')).toBeTruthy();

    await click('Conferma');
    expect(screen.getByText(/Classifica/)).toBeTruthy();
    expect(app.session?.scores).toEqual([1, 0]);
    expect(screen.getByText('Prossimo turno: Bea')).toBeTruthy();

    await click('Prossimo turno');
    expect(screen.getByText('Bea')).toBeTruthy();
  });

  it('the word on screen at timeout is credited as late', async () => {
    start('mimo');
    render(App);
    await click('Vai');
    const last = app.session!.current!.w;
    vi.advanceTimersByTime(31_000);
    flushSync();
    expect(screen.getByText(/Riepilogo del turno/)).toBeTruthy();
    expect(screen.getByText(last)).toBeTruthy();
    expect(screen.getByText('(allo scadere)')).toBeTruthy();
    expect(screen.getByText('+0 punti')).toBeTruthy();
    await fireEvent.click(screen.getByRole('button', { name: new RegExp(last) }));
    expect(screen.getByText('+1 punto')).toBeTruthy();
  });

  it('taboo shows forbidden words', async () => {
    start('taboo');
    render(App);
    await click('Vai');
    expect(screen.getAllByText('quattro')).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Parola vietata −1' })).toBeTruthy();
  });

  it('pass is limited by maxPasses and never burns a word when refused', async () => {
    start('intesa', { maxPasses: 1 });
    render(App);
    await click('Vai');
    const pass = () => screen.getByRole('button', { name: /Passa/ }) as HTMLButtonElement;
    expect(pass().textContent).toContain('(1)');
    await click(/Passa/);
    expect(pass().disabled).toBe(true);
    const hist = Object.keys(app.history).length;
    const cur = app.session!.current!.w;
    vi.advanceTimersByTime(300);
    pass().removeAttribute('disabled'); // bypass the UI guard to exercise the handler guard
    await fireEvent.click(pass());
    expect(Object.keys(app.history).length).toBe(hist);
    expect(app.session?.turn).toHaveLength(1);
    expect(app.session?.current?.w).toBe(cur);
  });

  it('report asks confirmation, reports, and skips without outcome', async () => {
    start('mimo');
    render(App);
    await click('Vai');
    const cur = app.session!.current!.w;
    await click('Segnala parola');
    expect(app.reported).toEqual([]);
    await click('Annulla');
    await click('Segnala parola');
    await click('Sì, segnala');
    expect(app.reported).toHaveLength(1);
    expect(app.session?.turn).toHaveLength(0);
    expect(app.session?.current?.w).not.toBe(cur);
  });

  it('pause hides the word and resume restores it', async () => {
    start('mimo');
    render(App);
    await click('Vai');
    await click('Pausa');
    expect(screen.getByText('In pausa')).toBeTruthy();
    expect(shownWords()).toEqual([]);
    vi.advanceTimersByTime(60_000);
    flushSync();
    expect(app.session?.phase).toBe('turn');
    await click('Riprendi');
    expect(shownWords()).toHaveLength(1);
  });

  it('finished shows winner, new game and home', async () => {
    start('mimo', { end: { type: 'score', value: 1 } });
    render(App);
    await click('Vai');
    await click('✓ Indovinata');
    vi.advanceTimersByTime(31_000);
    flushSync();
    await click('Conferma');
    expect(screen.getByText('Ale', { selector: 'strong' })).toBeTruthy();
    expect(screen.getByText(/Vince/)).toBeTruthy();
    await click('Nuova partita');
    expect(app.session?.phase).toBe('handoff');
    expect(app.session?.scores).toEqual([0, 0]);
  });

  it('home resets the session', async () => {
    start('mimo', { end: { type: 'score', value: 1 } });
    app.session = { ...app.session!, phase: 'finished', scores: [2, 2] };
    render(App);
    expect(screen.getByText(/Pareggio/)).toBeTruthy();
    await click('Home');
    expect(app.session).toBeNull();
    expect(app.screen).toBe('home');
  });
});

describe('double-tap guard', () => {
  it('ignores answer taps for 300ms after an answer', async () => {
    start('mimo');
    render(App);
    await click('Vai');
    await click('✓ Indovinata');
    await click('✓ Indovinata');
    expect(app.session?.turn).toHaveLength(1);
    vi.advanceTimersByTime(299);
    await click('✓ Indovinata');
    expect(app.session?.turn).toHaveLength(1);
    vi.advanceTimersByTime(1);
    await click('✓ Indovinata');
    expect(app.session?.turn).toHaveLength(2);
  });
});

describe('scroll reset', () => {
  it('scrolls to top when screen or phase changes', async () => {
    start('mimo');
    render(App);
    scrollTo.mockClear();
    await click('Vai');
    expect(scrollTo).toHaveBeenCalledWith(0, 0);
  });
});

const keep = 'Torna alla Home (la partita resta salvata)';
const abandon = 'Abbandona partita';

describe('exit game', () => {

  it('from handoff: cancel, then keep the session and show Riprendi', async () => {
    start('mimo');
    render(App);
    await click('Esci dalla partita');
    await click('Annulla');
    expect(screen.queryByRole('button', { name: keep })).toBeNull();
    await click('Esci dalla partita');
    await click(keep);
    expect(app.screen).toBe('home');
    expect(app.session?.phase).toBe('handoff');
    expect(screen.getByText(/Riprendi partita/)).toBeTruthy();
  });

  it('from turn (small row): abandon clears the session', async () => {
    start('mimo');
    render(App);
    await click('Vai');
    await click('Esci dalla partita');
    await click(abandon);
    expect(app.session).toBeNull();
    expect(app.screen).toBe('home');
    expect(screen.queryByText(/Riprendi partita/)).toBeNull();
  });

  it('from summary: keep', async () => {
    start('mimo');
    render(App);
    await click('Vai');
    vi.advanceTimersByTime(31_000);
    flushSync();
    await click('Esci dalla partita');
    await click(keep);
    expect(app.screen).toBe('home');
    expect(app.session?.phase).toBe('summary');
  });

  it('from standings: abandon', async () => {
    start('mimo');
    app.session = { ...app.session!, phase: 'standings' };
    render(App);
    await click('Esci dalla partita');
    await click(abandon);
    expect(app.session).toBeNull();
    expect(app.screen).toBe('home');
  });

  it('empty pool at handoff shows a message instead of an empty turn', async () => {
    start('mimo');
    app.reported = WORDS.map((w) => w.toLowerCase());
    render(App);
    await click('Vai');
    expect(screen.getByText('Parole finite: cambia categorie o azzera le parole uscite')).toBeTruthy();
    expect(app.session?.phase).toBe('handoff');
    await click('Esci dalla partita');
    await click(keep);
    expect(app.screen).toBe('home');
  });
});

describe('Guess the Word: mode die at the start of each turn', () => {
  function startModes(modes: ('mimo' | 'disegno' | 'taboo')[]) {
    app.packs = [
      { id: 'tp', name: 'Test', games: ['mimo', 'disegno', 'taboo'], entries: WORDS.map((w) => ({ w, t: ['uno', 'due', 'tre', 'quattro'] })) },
    ];
    app.session = newSession({
      game: 'guess', modes, participants: ['Ale', 'Bea'], seconds: 30, difficulties: [1, 2, 3],
      categories: ['tp'], points: { ...GAMES.guess.points }, end: { type: 'score', value: 15 },
    });
    app.screen = 'game';
  }

  it('with one mode there is no die: Taboo shows the forbidden words and its button', async () => {
    startModes(['taboo']);
    render(App);
    expect(screen.queryByRole('button', { name: 'Tira il dado' })).toBeNull();
    expect(screen.getByText('Taboo')).toBeTruthy();
    await click('Vai');
    expect(screen.getByRole('button', { name: 'Parola vietata −1' })).toBeTruthy();
    expect(screen.getByText('uno')).toBeTruthy();
  });

  it('with two modes the die decides; Vai appears only after the roll', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    startModes(['mimo', 'taboo']);
    render(App);
    expect(screen.queryByRole('button', { name: 'Vai' })).toBeNull();
    await click('Tira il dado');
    await vi.advanceTimersByTimeAsync(1000);
    expect(app.session?.mode).toBe('mimo');
    await click('Vai');
    expect(screen.queryByRole('button', { name: 'Parola vietata −1' })).toBeNull();
    expect(screen.queryByText('uno')).toBeNull();

    vi.advanceTimersByTime(31_000);
    flushSync();
    expect(screen.getByText(/Riepilogo del turno/)).toBeTruthy();
    expect(screen.getByText('Mimo')).toBeTruthy();
    await click('Conferma');
    await click(/Prossimo turno/);
    expect(app.session?.mode).toBeNull();
    expect(screen.getByRole('button', { name: 'Tira il dado' })).toBeTruthy();
    vi.restoreAllMocks();
  });

  it('after a reload the mode of the turn is kept', async () => {
    startModes(['mimo', 'taboo']);
    app.session = { ...app.session!, mode: 'taboo' };
    render(App);
    expect(screen.queryByRole('button', { name: 'Tira il dado' })).toBeNull();
    expect(screen.getByText('Taboo')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Vai' })).toBeTruthy();
  });

  it('phone back during a turn pauses and offers the exit choices', async () => {
    start('mimo');
    render(App);
    await click('Vai');
    phoneBack();
    expect(app.screen).toBe('game');
    expect(app.session?.timer?.pausedRemainingMs).not.toBeNull();
    expect(shownWords()).toEqual([]);
    expect(screen.getByRole('button', { name: keep })).toBeTruthy();
    await click('Annulla');
    expect(screen.getByRole('button', { name: 'Riprendi' })).toBeTruthy();
    phoneBack();
    await click(keep);
    expect(app.screen).toBe('home');
    expect(app.session?.phase).toBe('turn');
  });

  it('phone back on the handoff screen offers the exit choices', async () => {
    start('mimo');
    render(App);
    phoneBack();
    expect(app.screen).toBe('game');
    expect(screen.getByRole('button', { name: abandon })).toBeTruthy();
    phoneBack();
    expect(screen.queryByRole('button', { name: abandon })).toBeNull();
  });

  it('the small Esci dalla partita button pauses the turn too', async () => {
    start('mimo');
    render(App);
    await click('Vai');
    await click('Esci dalla partita');
    expect(app.session?.timer?.pausedRemainingMs).not.toBeNull();
    expect(shownWords()).toEqual([]);
    await click('Annulla');
    expect(screen.getByRole('button', { name: 'Riprendi' })).toBeTruthy();
  });
});

describe('neon cues', () => {
  it('handoff tells the others not to look', () => {
    start('mimo');
    render(App);
    expect(screen.getByText('Gli altri non guardano lo schermo')).toBeTruthy();
  });

  it('turn clock turns yellow near the end', async () => {
    start('mimo');
    render(App);
    await click('Vai');
    vi.advanceTimersByTime(20_000);
    flushSync();
    expect(screen.getByLabelText('Tempo rimasto').classList.contains('warn')).toBe(false);
    vi.advanceTimersByTime(6_000);
    flushSync();
    expect(screen.getByLabelText('Tempo rimasto').classList.contains('warn')).toBe(true);
  });

  it('standings says the target when playing to a score', () => {
    start('mimo');
    app.session = { ...app.session!, phase: 'standings' };
    render(App);
    expect(screen.getByText('Si vince a 15 punti')).toBeTruthy();
  });

  it('standings does not mention a target when playing rounds', () => {
    start('mimo', { end: { type: 'rounds', value: 3 } });
    app.session = { ...app.session!, phase: 'standings' };
    render(App);
    expect(screen.queryByText(/Si vince a/)).toBeNull();
  });

  it('standings colours each team by its position', () => {
    start('mimo');
    app.session = { ...app.session!, phase: 'standings' };
    render(App);
    expect(screen.getByText('Bea').closest('li')?.getAttribute('style')).toContain('#39ff14');
  });
});

describe('turn header', () => {
  it('shows the mode of the turn next to who is playing', async () => {
    start('mimo');
    render(App);
    await click('Vai');
    expect(screen.getByLabelText('Modalità del turno').textContent).toMatch(/Mimo/);
  });
});
