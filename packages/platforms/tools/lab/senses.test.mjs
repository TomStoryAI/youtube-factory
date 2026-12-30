import { describe, expect, it } from 'vitest';
import { marks, moments } from './senses.mjs';

describe('the judge of look and sound', () => {
  it('takes only a complete answer', () => {
    const said = marks('Gemini\n\nA 47 63 the legs fold flat\nB 71, 38: rubbing noise', 2);
    expect(said.get('B')).toEqual({ look: 71, sound: 38, fault: 'rubbing noise' });
    expect(() => marks('A 47 63 x', 2)).toThrow('B');
  });
  it('shows the slam and not the cut', () => {
    const size = { w: 40, h: 40, fps: 10, block: 10 };
    const frames = Array.from({ length: 100 }, (_, n) => {
      const f = new Uint8Array(1600).fill(n >= 50 ? 200 : 40);
      // One thing of three blocks jumps at 2 seconds; at 5 seconds the whole picture changes.
      if (n >= 20) for (let y = 20; y < 30; y++) f.fill(n >= 50 ? 60 : 180, y * 40, y * 40 + 30);
      return f;
    });
    const raw = new Uint8Array(100 * 1600);
    frames.forEach((f, n) => {
      raw.set(f, n * 1600);
    });
    expect(moments(raw, 1, size)[0]).toBeCloseTo(2);
  });
});
