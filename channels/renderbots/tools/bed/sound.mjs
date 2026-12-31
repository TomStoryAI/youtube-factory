/** A lullaby that gets sleepier with her: she looks for a bed, every landing is a cushion, every waking a small question.
 * Three ways to play it: 'dream' harp and strings, 'calm' wood and a clock, 'box' the music box of the film with the kittens. */
import { PLAYED, play, strings } from '../kit/real.mjs';
import { air, all, desk, flump, pad, popp, VOICES } from '../kit/voices.mjs';
import { SECONDS, TIMES } from './model.mjs';

const STYLES = {
  dream: {
    note: (m, s = 1.7) => PLAYED.harp(m, s).map((side) => side.map((x) => 1.9 * x)),
    deep: (m, s = 1.4) =>
      play('bass', m, s, { fall: s / 2 }).map((side) => side.map((x) => 1.3 * x)),
    bed: (notes, s) => strings(notes, s),
    bedGain: 0.07,
    clock: 0,
  },
  calm: {
    note: (m, s = 1.1) => VOICES.marimba(m, s),
    deep: (m, s = 0.8) => VOICES.marimba(m, s),
    bed: (notes, s) => pad(notes, s),
    bedGain: 0.03,
    clock: 1,
  },
  box: {
    note: (m, s = 1.7) => VOICES.box(m + 12, s),
    deep: (m, s = 1.2) => VOICES.harp(m, s),
    bed: (notes, s) => pad(notes, s),
    bedGain: 0.035,
    clock: 0,
  },
};
/** Chords of the lullaby: bass and what is played over it, up and down like breathing. */
const F = { bass: 41, notes: [57, 60, 65, 69, 65, 60] };
const B = { bass: 46, notes: [58, 62, 65, 70, 65, 62] };
const C = { bass: 36, notes: [55, 60, 64, 67, 64, 60] };
const D = { bass: 38, notes: [57, 62, 65, 69, 65, 62] };

export function compose(purr, style = 'dream') {
  const { put, hum, mix } = desk(SECONDS);
  const T = TIMES;
  const S = STYLES[style];
  /** One bar and a bit: as many notes as fit between two moments, `slow` makes them tire. */
  const lull = (from, to, chord, { step = 0.3, slow = 0, loud = 0.3 } = {}) => {
    put(S.bed(chord.notes.slice(1, 4), to - from + 0.5), from, S.bedGain, 0, 0.55);
    let at = from;
    for (let i = 0; at < to - 0.12; i++) {
      const u = (at - from) / (to - from);
      if (i % 6 === 0) put(S.deep(chord.bass + (i % 12 ? 7 : 0)), at, 0.36, 0, 0.2);
      put(S.note(chord.notes[i % 6]), at, loud * (1 - 0.35 * slow * u), i % 2 ? 0.22 : -0.22, 0.45);
      if (S.clock) put(popp(i % 2 ? 69 : 74, 0.045), at, 0.08, i % 2 ? 0.25 : -0.25, 0.2);
      at += step * (1 + slow * u);
    }
  };
  /** She is in the air: wind, and notes that go up and come down with her. */
  const hop = (from, to, notes) => {
    const long = to - from;
    put(flump(52, 0.3, 0.03), from, 0.22, 0, 0.25);
    put(
      air(
        long + 0.25,
        (u) => 0.03 + 0.05 * Math.sin(Math.PI * u),
        (u) => Math.sin(Math.PI * Math.min(1, u)) ** 1.3,
      ),
      from,
      1.2,
      0,
      0.35,
    );
    notes.forEach((m, i) => {
      put(
        S.note(m),
        from + 0.05 + (long - 0.12) * (i / notes.length),
        0.26,
        0.5 * (i / notes.length) - 0.25,
        0.5,
      );
    });
  };
  /** A hundred metres of fur on something: deep and soft, and the town answers with a few small hops. */
  const land = (at, chord) => {
    put(flump(40, 1.1, 0.02), at, 0.3, 0, 0.3);
    put(S.deep(chord.bass), at, 0.26, 0, 0.3);
    all(chord.notes.slice(0, 4), (m, i) =>
      put(S.note(m), at + 0.045 * i, 0.22, 0.14 * i - 0.2, 0.5),
    );
    all([72, 76, 74], (m, i) => put(popp(m, 0.05), at + 0.14 + 0.07 * i, 0.1, 0.3 - 0.3 * i, 0.3));
  };
  /** Awake again: two notes that ask. */
  const oh = (at, a, b) => {
    put(S.note(a, 1), at, 0.26, 0, 0.4);
    put(S.note(b, 1.3), at + 0.16, 0.28, 0, 0.45);
  };

  // 1. So tired. The kitten already purrs in its bed.
  lull(0, T.hop1, F);
  put(hum(purr, T.hop1 + 0.6, 1.1), 0, 0.13, 0, 0.05);
  // Her chin on the roof, the little bed hops, and her eyes are open.
  put(flump(46, 0.6, 0.03), T.bump, 0.3, 0, 0.25);
  all([72, 77], (m, i) => put(popp(m, 0.05), T.bump + 0.1 + 0.3 * i, 0.16, 0.1, 0.3));
  // 2. A bed as big as a stadium.
  hop(T.hop1, T.land1, [60, 65, 69, 72, 69, 65]);
  land(T.land1, B);
  lull(T.land1 + 0.55, T.light - 0.05, B, { slow: 0.7, loud: 0.26 });
  put(hum(purr, T.light - T.asleep1 + 0.5, 0.72), T.asleep1 - 0.3, 0.24, 0, 0.1);
  // The lights: four lamps, four soft clicks.
  all([0, 0.07, 0.14, 0.21], (d, i) =>
    put(popp(64 + 2 * i, 0.05), T.light + d, 0.2, 0.3 - 0.2 * i, 0.3),
  );
  oh(T.light + 0.3, 67, 70);
  // 3. The highest house. It gives way as slowly as she falls asleep.
  hop(T.hop2, T.land2, [62, 65, 70, 74, 77, 74, 70]);
  land(T.land2, C);
  const down = [76, 74, 72, 71, 69, 67, 65, 64, 62, 60, 59, 57, 55, 53];
  down.forEach((m, i) => {
    const u = i / down.length;
    // As fast as the house goes down: slow, quicker, slow.
    const w = Math.acos(1 - 2 * u) / Math.PI;
    put(S.note(m), T.sink + (T.bottom - T.sink) * w, 0.27, 0.25 * Math.sin(i), 0.5);
    if (i % 4 === 0) put(S.deep(43 - i / 2), T.sink + (T.bottom - T.sink) * w, 0.3, 0, 0.25);
  });
  put(S.bed([60, 64, 67], T.bottom - T.sink + 0.4), T.sink, S.bedGain, 0, 0.6);
  put(hum(purr, T.bottom - T.sink - 0.4, 0.72), T.sink + 0.5, 0.2, 0, 0.1);
  put(flump(38, 0.8, 0.02), T.bottom, 0.24, 0, 0.3);
  oh(T.bottom + 0.12, 64, 67);
  // 4. Home. The kitten hops out of its bed in three small steps.
  hop(T.hop3, T.land3, [67, 72, 76, 72, 67, 64]);
  land(T.land3, D);
  lull(T.land3 + 0.45, T.aside - 0.02, D, { loud: 0.24 });
  all([77, 81, 84], (m, i) => put(S.note(m - 12, 0.7), T.aside + 0.17 * i, 0.26, 0.3, 0.4));
  // 5. Only the tip of her nose: three notes down, a very small cushion, and she sleeps.
  all([72, 70, 67], (m, i) => put(S.note(m), T.nose + 0.24 * i, 0.27, 0, 0.5));
  put(flump(58, 0.35, 0.05), T.touch - 0.02, 0.36, 0, 0.3);
  put(S.deep(41, 2), T.touch, 0.4, 0, 0.3);
  all([57, 60, 65, 69], (m, i) =>
    put(S.note(m, 2.2), T.touch + 0.05 * i, 0.27, 0.13 * i - 0.2, 0.55),
  );
  put(S.bed([60, 65, 69], SECONDS - T.touch), T.touch, S.bedGain, 0, 0.6);
  // Now the big purr stays until the end.
  put(hum(purr, SECONDS - T.touch + 0.4, 0.72), T.touch + 0.1, 0.3, 0, 0.1);
  // Window after window goes dark.
  for (let i = 0; i < 12; i++)
    put(popp(76 - 1.6 * i, 0.05), T.dark + 0.1 + 0.095 * i, 0.13, 0.4 * Math.sin(i * 2.4), 0.4);
  // 6. The kitten jumps up and curls up; the last line of the lullaby runs into the first.
  all([60, 65, 69, 72, 77], (m, i) =>
    put(S.note(m, 1), T.climb + 0.03 + 0.15 * i, 0.25, 0.3 - 0.1 * i, 0.45),
  );
  put(flump(62, 0.25, 0.05), T.top, 0.24, 0, 0.3);
  all([74, 72, 70, 67, 64], (m, i) =>
    put(S.note(m), T.top + 0.42 + 0.44 * i, 0.27, 0.2 * (-1) ** i, 0.5),
  );
  put(S.deep(36, 1.6), T.asleep2 + 0.5, 0.34, 0, 0.3);
  return mix();
}
