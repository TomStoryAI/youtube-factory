import { expect, test } from 'vitest';
import { music, RATE, SOUNDS } from './foley.mjs';

const peak = (x) => x.reduce((m, v) => Math.max(m, Math.abs(v)), 0);

test('every sound is loud enough, finite and has no click at its ends', () => {
  for (const [name, make] of Object.entries(SOUNDS)) {
    const sound = make();
    const top = peak(sound);
    expect(Number.isFinite(top) && top > 0.02, `${name}: peak ${top}`).toBe(true);
    expect(sound.length > RATE * 0.05 && sound.length < RATE * 3, `${name}: length`).toBe(true);
    expect(Math.abs(sound[0]) < 0.35 * top, `${name}: starts with a click`).toBe(true);
    expect(Math.abs(sound[sound.length - 1]) < 0.15 * top, `${name}: ends with a click`).toBe(true);
  }
});

test('the music has exactly the length of the film and rings over the loop', () => {
  const tune = music({ seconds: 20, bars: 10, chords: ['9m', '4'], seed: 3 });
  expect(tune.length).toBe(20 * RATE);
  expect(peak(tune.slice(-RATE / 10)) > 0.005).toBe(true);
});
