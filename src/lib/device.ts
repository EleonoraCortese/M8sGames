// Feature-detected device helpers: never throw, no-op when unsupported.

type WakeLockSentinelLike = { release: () => Promise<void> };

export async function keepAwake(): Promise<() => void> {
  let lock: WakeLockSentinelLike | null = null;
  let released = false;

  const acquire = async () => {
    try {
      const nav = navigator as Navigator & {
        wakeLock?: { request: (t: 'screen') => Promise<WakeLockSentinelLike> };
      };
      const l = await nav.wakeLock?.request('screen');
      if (!l) return;
      if (released) {
        await l.release().catch(() => {});
        return;
      }
      lock = l;
    } catch {
      // unsupported or refused
    }
  };
  const onVisible = () => {
    if (document.visibilityState === 'visible' && !released) void acquire();
  };

  try {
    document.addEventListener('visibilitychange', onVisible);
  } catch {
    // ignore
  }
  await acquire();

  return () => {
    released = true;
    try {
      document.removeEventListener('visibilitychange', onVisible);
      void lock?.release().catch(() => {});
    } catch {
      // ignore
    }
    lock = null;
  };
}

export function buzz(): void {
  try {
    navigator.vibrate?.([300, 100, 300]);
  } catch {
    // ignore
  }
}

let ctx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  try {
    if (!ctx) {
      const w = window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext };
      const Ctor = w.AudioContext ?? w.webkitAudioContext;
      if (!Ctor) return null;
      ctx = new Ctor();
    }
    return ctx;
  } catch {
    return null;
  }
}

/** Create/resume the AudioContext from a user gesture so iOS allows sound later. */
export function primeAudio(): void {
  try {
    void getCtx()?.resume().catch(() => {});
  } catch {
    // ignore
  }
}

export function beep(): void {
  try {
    const c = getCtx();
    if (!c) return;
    void c.resume().catch(() => {});
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = 'square';
    osc.frequency.value = 880;
    // ~10ms attack/release ramps avoid the audible click of a hard start/stop.
    const t = c.currentTime;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.3, t + 0.01);
    gain.gain.setValueAtTime(0.3, t + 0.39);
    gain.gain.linearRampToValueAtTime(0, t + 0.4);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(t);
    osc.stop(t + 0.4);
  } catch {
    // ignore
  }
}
