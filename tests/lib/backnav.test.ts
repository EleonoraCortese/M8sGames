import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { flushSync } from 'svelte';
import { app, resetApp } from '../../src/lib/store.svelte';
import { installBackNav, onBack } from '../../src/lib/backnav.svelte';

const back = () => {
  window.dispatchEvent(new PopStateEvent('popstate'));
  flushSync();
};
const inner = () => (history.state as { m8s?: boolean } | null)?.m8s === true;

let uninstall: () => void;
beforeEach(() => {
  resetApp();
  history.replaceState(null, '');
  uninstall = installBackNav();
  flushSync();
});
afterEach(() => {
  uninstall();
  vi.restoreAllMocks();
});

describe('back navigation', () => {
  it('opening a screen adds a history entry, so back stays in the app', () => {
    const len = history.length;
    app.screen = 'paroliere';
    flushSync();
    expect(inner()).toBe(true);
    expect(history.length).toBe(len + 1);
  });

  it('moving between screens other than Home adds no further entry', () => {
    app.screen = 'setup';
    flushSync();
    const len = history.length;
    app.screen = 'game';
    flushSync();
    expect(history.length).toBe(len);
  });

  it('back from a screen returns to Home', () => {
    app.screen = 'dado';
    flushSync();
    back();
    expect(app.screen).toBe('home');
  });

  it('back on Home does nothing', () => {
    back();
    expect(app.screen).toBe('home');
  });

  it('a registered handler takes the back instead, and the entry comes back', () => {
    app.screen = 'paroliere';
    flushSync();
    const h = vi.fn();
    const off = onBack(h);
    const push = vi.spyOn(history, 'pushState');
    back();
    expect(h).toHaveBeenCalledTimes(1);
    expect(app.screen).toBe('paroliere');
    expect(push).toHaveBeenCalledTimes(1);
    off();
    back();
    expect(h).toHaveBeenCalledTimes(1);
    expect(app.screen).toBe('home');
  });

  it('the newest handler wins', () => {
    app.screen = 'game';
    flushSync();
    const a = vi.fn();
    const b = vi.fn();
    const offA = onBack(a);
    const offB = onBack(b);
    back();
    expect(b).toHaveBeenCalledTimes(1);
    expect(a).not.toHaveBeenCalled();
    offB();
    offA();
  });

  it('going Home with an on-screen button removes the extra entry', () => {
    app.screen = 'packs';
    flushSync();
    const hb = vi.spyOn(history, 'back').mockImplementation(() => {});
    app.screen = 'home';
    flushSync();
    expect(hb).toHaveBeenCalledTimes(1);
  });

  it('a screen opened right after an on-screen Home is not bounced back', () => {
    app.screen = 'packs';
    flushSync();
    vi.spyOn(history, 'back').mockImplementation(() => {});
    app.screen = 'home';
    flushSync();
    app.screen = 'paroliere'; // tocco rapido: la voce in più non è ancora stata tolta
    flushSync();
    const push = vi.spyOn(history, 'pushState');
    back(); // arriva il "back" chiesto da noi
    expect(app.screen).toBe('paroliere');
    expect(push).toHaveBeenCalledTimes(1);
  });

  it('landing on the extra entry while on Home (browser Forward) removes it', () => {
    history.pushState({ m8s: true }, '');
    const hb = vi.spyOn(history, 'back').mockImplementation(() => {});
    back();
    expect(hb).toHaveBeenCalledTimes(1);
    expect(app.screen).toBe('home');
  });
});
