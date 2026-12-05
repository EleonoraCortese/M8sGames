import { describe, it, expect, vi } from 'vitest';
import { beep } from '../../src/lib/device';

describe('beep', () => {
  it('ramps the gain in and out to avoid clicks', () => {
    const gain = { setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn(), value: 1 };
    const osc = { type: '', frequency: { value: 0 }, connect: vi.fn(), start: vi.fn(), stop: vi.fn() };
    class FakeCtx {
      currentTime = 10;
      destination = {};
      resume = vi.fn(async () => {});
      createOscillator = () => osc;
      createGain = () => ({ gain, connect: vi.fn() });
    }
    (window as unknown as { AudioContext: unknown }).AudioContext = FakeCtx;
    beep();
    expect(gain.setValueAtTime).toHaveBeenCalledWith(0, 10);
    expect(gain.linearRampToValueAtTime).toHaveBeenCalledWith(0.3, 10.01);
    expect(gain.linearRampToValueAtTime).toHaveBeenLastCalledWith(0, 10.4);
    expect(osc.stop).toHaveBeenCalledWith(10.4);
  });
});
