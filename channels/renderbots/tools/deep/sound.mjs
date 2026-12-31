/** A small boat song: one bar is one breath of the sleeper. The three stones climb the chord; its last note only sounds when they are all lifted.
 * Three ways to play it: 'box' music box, 'dream' harp and strings, 'calm' wood. */
import { PLAYED, play, strings } from '../kit/real.mjs';
import { air, all, bubble, desk, flump, pad, popp, VOICES } from '../kit/voices.mjs';
import { BREATH, FIRST, HOPS, SECONDS, TIMES } from './model.mjs';

const louder = (sides, k) => sides.map((side) => side.map((x) => k * x));
const STYLES = {
  box: {
    note: (m, s = 1.7) => VOICES.box(m + 12, s),
    deep: (m, s = 1.6) => VOICES.harp(m, s),
    bed: (notes, s) => pad(notes, s),
    bedGain: 0.035,
  },
  dream: {
    note: (m, s = 1.7) => louder(PLAYED.harp(m, s), 1.9),
    deep: (m, s = 1.6) => louder(play('bass', m, s, { fall: s / 2 }), 1.3),
    bed: (notes, s) => strings(notes, s),
    bedGain: 0.07,
  },
  calm: {
    note: (m, s = 1.1) => VOICES.marimba(m, s),
    deep: (m, s = 0.9) => VOICES.marimba(m, s),
    bed: (notes, s) => pad(notes, s),
    bedGain: 0.03,
  },
};
/** Bass and the four notes over it that run down like water. */
const BARS = [
  { bass: 41, notes: [72, 69, 65, 60] },
  { bass: 38, notes: [72, 69, 65, 62] },
  { bass: 46, notes: [74, 70, 65, 62] },
  { bass: 43, notes: [74, 70, 67, 62] },
];

export function compose(purr, style = 'box') {
  const { put, hum, mix } = desk(SECONDS);
  const T = TIMES;
  const S = STYLES[style];
  // Water that closes over something: many small bubbles, low ones first.
  const glug = (at, many, long, gain) => {
    for (let i = 0; i < many; i++) {
      const u = (i + 0.6 * Math.sin(i * 7.3)) / many;
      put(
        bubble(50 + 16 * Math.max(0, u) + 5 * Math.sin(i * 4.1), 0.11, 0.9),
        at + long * Math.max(0, u),
        gain * (0.6 + 0.4 * Math.sin(i * 2.7)),
        0.6 * Math.sin(i * 1.9),
        0.4,
      );
    }
  };
  glug(T.nod + 0.3, 20, 1, 0.13);
  glug(T.sink + 0.5, 30, 2.6, 0.1);
  glug(T.lift, 26, 2.2, 0.11);
  // The sea at the edge of the sand: comes and goes with the breath.
  for (let n = 0; n < 10; n++) {
    const dry = n * BREATH > T.lift - 1 && n * BREATH < T.sink + 1;
    put(
      air(
        BREATH + 0.6,
        (u) => 0.05 + 0.05 * Math.sin(Math.PI * u),
        (u) => Math.sin(Math.PI * u) ** 1.5,
      ),
      n * BREATH - 0.1,
      dry ? 1 : 1.5,
      n % 2 ? 0.25 : -0.25,
      0.3,
    );
  }
  const bar = (n, { loud = 0.28, step = BREATH / 8 } = {}) => {
    const { bass, notes } = BARS[n];
    const at = n * BREATH;
    put(S.bed(notes.slice(1), BREATH + 0.5), at, S.bedGain, 0, 0.55);
    put(S.deep(bass), at, 0.36, 0, 0.2);
    put(S.deep(bass + 7), at + BREATH / 2, 0.24, 0, 0.2);
    for (let i = 0; i < 8; i++)
      put(
        S.note(notes[[0, 1, 2, 3, 2, 1, 2, 3][i]]),
        at + step * i,
        loud * (i % 4 ? 0.8 : 1),
        i % 2 ? 0.22 : -0.22,
        0.45,
      );
  };
  for (const n of [0, 1, 2, 3]) bar(n, { loud: 0.28 - 0.02 * n });
  // Every breath out: a soft sinking, and bubbles that pop at the top.
  for (let n = 0; n < 5; n++) {
    put(flump(44, 0.5, 0.02), n * BREATH, 0.2, 0, 0.3);
    if (n < 4)
      for (let i = 0; i < 5; i++)
        put(
          popp(67 + ((i * 5) % 12), 0.05),
          n * BREATH + 0.75 + 0.17 * i + 0.05 * (i % 2),
          0.15,
          0.4 - 0.2 * i,
          0.4,
        );
  }
  // Hop: a small spring, and on every stone one note more of the chord.
  const climb = [65, 69, 72, 69, 65];
  HOPS.forEach(({ at, long }, i) => {
    put(popp(62 + 2 * i, 0.07), at, 0.13, 0, 0.3);
    put(VOICES.marimba(climb[i], 0.9), at + long, 0.42, 0, 0.35);
    put(flump(70, 0.14, 0.06), at + long, 0.16, 0, 0.2);
  });
  // The arm kicks in a dream: wood, soft, twice.
  all([0, 0.28], (d) => put(flump(48, 0.35, 0.03), T.twitch + d, 0.26, 0.3, 0.3));
  // One eye, for a moment: two notes that ask, nobody hears them.
  put(S.note(66, 0.9), T.peek + 0.15, 0.2, -0.3, 0.5);
  put(S.note(65, 1.1), T.peek + 0.95, 0.2, -0.3, 0.5);
  // It looks up at her, then at us, and pretends to sleep.
  put(popp(60, 0.06), 0.14, 0.13, -0.2, 0.3);
  put(popp(65, 0.05), 1.2, 0.13, 0.2, 0.3);
  put(S.note(77, 1.2), 1.28, 0.2, 0.2, 0.5);
  put(popp(58, 0.06), 2.05, 0.1, 0, 0.3);
  // The fin comes on tiptoe, wood and a low string by turns; then it runs away.
  [5.1, 5.5, 5.9, 6.7, 7.1, 7.9, 8.15].forEach((at, i) => {
    put(VOICES.marimba([41, 48, 41, 43, 50, 41, 48][i], 0.5), at, 0.3, 0.3 * Math.sin(i * 2), 0.25);
  });
  for (let i = 0; i < 6; i++) put(popp(62 + 3 * i, 0.05), 8.68 + 0.075 * i, 0.13, 0.1 * i, 0.3);
  // Last stone: the song runs out of notes, then she sneezes.
  put(S.note(72), 4 * BREATH, 0.2, 0, 0.5);
  put(
    air(
      0.3,
      () => 0.25,
      (u) => u ** 2,
    ),
    T.sneeze - 0.32,
    0.5,
    0,
    0.2,
  );
  put(
    air(
      0.22,
      () => 0.5,
      (u) => Math.exp(-u * 6),
    ),
    T.sneeze,
    0.55,
    0,
    0.25,
  );
  put(popp(76, 0.06), T.sneeze, 0.2, 0, 0.35);
  // It wakes: one warm low note, and the eyes roll up.
  put(S.deep(41, 2.2), T.wake + 0.1, 0.42, 0, 0.35);
  put(S.bed([53, 60, 65], 1.9), T.wake + 0.1, S.bedGain, 0, 0.6);
  all([60, 65, 69, 72], (m, i) =>
    put(S.note(m, 1.2), T.wake + 0.4 + 0.1 * i, 0.22, 0.12 * i - 0.2, 0.5),
  );
  all([10.05, 10.17], (at) => put(popp(64, 0.05), at, 0.14, 0, 0.3));
  // Two eyes in the dark: a strange, soft chord, and the purr that was there all the time.
  put(S.deep(37, 2.6), T.eyes, 0.42, 0, 0.4);
  put(S.bed([49, 56, 61, 65], 1.7), T.eyes, S.bedGain * 1.2, 0, 0.7);
  all([68, 65, 61], (m, i) =>
    put(S.note(m, 1.6), T.eyes + 0.22 + 0.2 * i, 0.2, 0.3 - 0.3 * i, 0.6),
  );
  // Up: water, and a run that climbs with them.
  const run = [53, 57, 60, 65, 67, 69, 72, 74, 76, 77, 79, 81];
  const long = T.up - T.lift;
  run.forEach((m, i) => {
    const w = Math.acos(1 - 2 * (i / run.length)) / Math.PI;
    put(S.note(m - (i > 8 ? 5 : 0)), T.lift + long * w, 0.22, 0.3 * Math.sin(i), 0.5);
  });
  put(
    air(
      long + 1.4,
      (u) => 0.03 + 0.05 * Math.sin(Math.PI * u),
      (u) => Math.sin(Math.PI * u) ** 1.2,
    ),
    T.lift,
    1.5,
    0,
    0.35,
  );
  put(flump(38, 1.2, 0.02), T.lift, 0.28, 0, 0.3);
  for (let i = 0; i < 14; i++)
    put(
      popp(70 + ((i * 7) % 15), 0.045),
      T.lift + 1.2 + 0.17 * i,
      0.07,
      0.5 * Math.sin(i * 2.4),
      0.5,
    );
  // The missing note, and under it everybody.
  put(S.deep(41, 2.4), T.up - 0.1, 0.22, 0, 0.3);
  put(S.bed([53, 60, 65, 69], 3.1), T.up - 0.1, S.bedGain, 0, 0.6);
  put(VOICES.marimba(77, 1.2), T.up - 0.1, 0.16, 0, 0.4);
  all([60, 65, 69, 72], (m, i) =>
    put(S.note(m, 2), T.up - 0.1 + 0.05 * i, 0.15, 0.13 * i - 0.2, 0.55),
  );
  // She nods off: down a little scale with everybody, a soft splash, and up again with a start.
  all([76, 72, 69, 67, 64, 60, 57], (m, i) =>
    put(S.note(m, 0.8), T.nod + 0.04 + 0.09 * i, 0.24, 0.24 - 0.08 * i, 0.4),
  );
  put(flump(40, 0.9, 0.03), T.nod + 0.6, 0.3, 0, 0.35);
  // The splash at her stone: soft, darker at the end, and a handful of drops after it.
  put(
    air(
      0.8,
      (u) => 0.34 - 0.26 * u,
      (u) => Math.min(1, u * 14) * (1 - u) ** 2.2,
    ),
    T.nod + 0.56,
    1.5,
    0,
    0.35,
  );
  for (let i = 0; i < 7; i++)
    put(
      bubble(74 + 5 * Math.sin(i * 2.3), 0.07, 0.7),
      T.nod + 0.8 + 0.07 * i,
      0.07,
      0.5 * Math.sin(i * 1.9),
      0.4,
    );
  put(
    air(
      1,
      (u) => 0.12 - 0.06 * u,
      (u) => Math.sin(Math.PI * u) ** 0.8,
    ),
    T.nod + 0.25,
    1.7,
    0,
    0.35,
  );
  all([60, 64, 67, 69, 72, 77], (m, i) =>
    put(S.note(m, 1), T.nod + 0.92 + 0.13 * i, 0.19, 0.08 * i - 0.2, 0.4),
  );
  put(S.deep(41, 1.2), T.nod + 0.92, 0.2, 0, 0.25);
  // Her lids get heavy, and all of them know what that means.
  all([72, 69, 67, 65], (m, i) =>
    put(S.note(m), T.drowsy + 0.27 * i, 0.22 - 0.02 * i, 0.15 * (-1) ** i, 0.5),
  );
  put(S.deep(36, 1.6), T.sink - 0.05, 0.36, 0, 0.3);
  const down = [76, 74, 72, 70, 69, 67, 65, 64, 62, 60, 58, 57];
  const back = T.back - T.sink;
  down.forEach((m, i) => {
    const w = Math.acos(1 - 2 * (i / down.length)) / Math.PI;
    put(S.note(m), T.sink + back * w, 0.22, 0.25 * Math.sin(i), 0.5);
  });
  put(S.bed([55, 60, 64], back), T.sink, S.bedGain, 0, 0.6);
  put(
    air(
      back,
      (u) => 0.03 + 0.05 * u,
      (u) => Math.sin(Math.PI * u) ** 1.2,
    ),
    T.sink + 0.2,
    1.1,
    0,
    0.35,
  );
  // Three notes that lead back into the first one.
  all([64, 67, 70], (m, i) => put(S.note(m), 20.25 + 0.26 * i, 0.24, 0.2 * (i - 1), 0.45));
  put(S.deep(48, 0.9), 20.25, 0.24, 0, 0.2);
  // The giant purrs all the way: far below at first, near when she is up.
  put(hum(purr, T.eyes + 1.4, 0.62), 0, 0.085, 0, 0.15);
  put(hum(purr, T.back - T.up + 1.6, 0.62), T.up - 1.4, 0.2, 0, 0.1);
  const mixed = mix();
  // The film begins in the middle of the story.
  const from = Math.round((FIRST / SECONDS) * mixed[0].length);
  return mixed.map((side) => {
    const out = new Float32Array(side.length);
    out.set(side.subarray(from));
    out.set(side.subarray(0, from), side.length - from);
    return out;
  });
}
