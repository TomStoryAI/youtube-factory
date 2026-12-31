/** A clock with soft wood in it, a small pop when she is found (never louder than the clock), and in the last level twenty pops that are a tune. */
import { air, all, bubble, desk, flump, pad, popp, VOICES } from '../kit/voices.mjs';
import { LEVELS, SECONDS, TURN, turns } from './model.mjs';

const KEYS = [
  { bass: 41, notes: [65, 69, 72, 77] },
  { bass: 43, notes: [67, 70, 74, 79] },
  { bass: 45, notes: [69, 72, 76, 81] },
  { bass: 36, notes: [64, 67, 70, 76] },
];
/** Up a pentatonic scale, one small step back every now and then, so that it wants to go on. */
const TUNE = [53, 57, 60, 62, 65, 62, 65, 69, 72, 74, 72, 74, 77, 81, 84, 81, 84, 86, 89, 93];

export function compose(purr) {
  const { put, hum, mix } = desk(SECONDS);
  LEVELS.forEach((level, n) => {
    const { bass, notes } = KEYS[n];
    const { from, show } = level;
    const last = level.cat < 0;
    // The clock: a tick and a tock; the last second goes twice as fast.
    const beat = 0.42;
    let _i = 0;
    for (let at = show - 0.02; at > from + 0.05; _i++) at -= show - at < 1.2 ? beat / 2 : beat;
    let at = show;
    const ticks = [];
    while (at > from + 0.25) {
      at -= show - at < 1.1 ? beat / 2 : beat;
      ticks.unshift(at);
    }
    ticks.forEach((when, k) => {
      const late = 1 - (show - when) / (show - from);
      put(popp(k % 2 ? 69 : 74, 0.045), when, 0.12 + 0.06 * late, k % 2 ? 0.2 : -0.2, 0.2);
      put(
        VOICES.tiptoe(notes[[0, 2, 1, 2][k % 4]] - 12),
        when,
        0.13 + 0.12 * late,
        k % 2 ? 0.15 : -0.15,
        0.2,
      );
      if (k % 4 === 0) put(VOICES.marimba(bass, 0.8), when, 0.28, 0, 0.15);
    });
    put(pad([bass + 12, notes[0] - 12, notes[1] - 12], show - from), from, 0.018, 0, 0.4);
    if (!last) {
      // Found: she turns round with a pop, three notes, and she purrs.
      put(
        air(
          0.4,
          () => 0.06,
          (u) => Math.sin(Math.PI * u) ** 2,
        ),
        show,
        0.3,
        0,
        0.2,
      );
      put(bubble(60 + 2 * n, 0.16, 1.1), show + 0.26, 0.13, 0, 0.3);
      all(notes, (m, k) =>
        put(VOICES.harp(m, 1.1), show + 0.36 + 0.075 * k, 0.13, -0.2 + 0.13 * k, 0.4),
      );
      put(VOICES.marimba(bass + 12, 0.9), show + 0.36, 0.18, 0, 0.2);
      put(hum(purr, 1.35), show + 0.55, 0.3, 0, 0.1);
      const go = LEVELS[n + 1].from - TURN;
      // The shelf goes round and stops with a soft bump.
      put(
        air(
          TURN + 0.1,
          (u) => 0.03 + 0.05 * Math.sin(Math.PI * u),
          (u) => Math.sin(Math.PI * u) ** 1.5,
        ),
        go,
        1.3,
        0,
        0.25,
      );
      put(flump(47, 0.4, 0.03), go + TURN - 0.05, 0.24, 0, 0.25);
    }
  });
  // Level 99: silence for a moment, then everybody.
  const level = LEVELS[3];
  const when = Array.from({ length: 20 }, (_, i) => turns(level, i)).sort((a, b) => a - b);
  when.forEach((at, i) => {
    put(bubble(TUNE[i], 0.13, 0.5), at + 0.24, 0.1, 0.5 * Math.sin(i * 2.2), 0.3);
    put(VOICES.marimba(TUNE[i], 0.8), at + 0.24, 0.16, 0.5 * Math.sin(i * 2.2), 0.3);
  });
  const end = when.at(-1) + 0.42;
  all([41, 53, 57, 60, 65, 69], (m, i) =>
    put(VOICES.harp(m, 1.5), end + 0.035 * i, 0.13, -0.25 + 0.1 * i, 0.5),
  );
  put(pad([53, 57, 60, 65], SECONDS - end), end, 0.045, 0, 0.5);
  put(hum(purr, SECONDS - end + 0.3, 0.9), end, 0.42, 0, 0.15);
  put(
    air(
      TURN + 0.1,
      (u) => 0.03 + 0.05 * Math.sin(Math.PI * u),
      (u) => Math.sin(Math.PI * u) ** 1.5,
    ),
    SECONDS - TURN,
    1.3,
    0,
    0.25,
  );
  put(flump(47, 0.4, 0.03), SECONDS - 0.05, 0.24, 0, 0.25);
  return mix(
    // The answer is never louder than the question.
    LEVELS.flatMap(({ from, show }, n) => [
      [from, 0.7],
      [show - 0.1, 0.95],
      [show + 0.25, n === 3 ? 0.5 : 0.95],
    ]).concat([
      [SECONDS - 1, 0.6],
      [SECONDS, 0.7],
    ]),
  );
}
