/** A cradle song that hangs by a thread: the harp rocks, every slip runs down the strings, and the purr is a real one.
 * Four ways to play it: 'dream' harp and strings, 'calm' wood and a clock, 'box' a music box, 'funny' plucked strings on tiptoe. */
import { PLAYED, play, strings } from '../kit/real.mjs';
import { air, all, desk, flump, pad, popp, VOICES } from '../kit/voices.mjs';
import { SECONDS, T } from './model.mjs';

const loud = (pair, k) => pair.map((side) => side.map((x) => k * x));
const STYLES = {
  dream: {
    note: (m, s = 1.7) => loud(PLAYED.harp(m, s), 1.9),
    deep: (m, s = 1.4) => loud(play('bass', m, s, { fall: s / 2 }), 1.3),
    bed: strings,
    bedGain: 0.07,
  },
  calm: {
    note: (m, s = 1.1) => VOICES.marimba(m, s),
    deep: (m, s = 0.8) => VOICES.marimba(m, s),
    bed: pad,
    bedGain: 0.03,
    clock: 1,
  },
  box: {
    note: (m, s = 1.7) => VOICES.box(m + 12, s),
    deep: (m, s = 1.2) => VOICES.harp(m, s),
    bed: pad,
    bedGain: 0.035,
  },
  funny: {
    note: (m, s = 0.5) => loud(PLAYED.tiptoe(m - 5, s), 1.5),
    deep: (m, s = 0.5) => loud(PLAYED.low(m, s), 0.7),
    bed: strings,
    bedGain: 0.05,
  },
};
/** Bass and the notes over it, up and down like a cradle. */
const F = { bass: 41, notes: [57, 60, 65, 69, 65, 60] };
const Dm = { bass: 38, notes: [57, 62, 65, 69, 65, 62] };
const B = { bass: 46, notes: [58, 62, 65, 70, 65, 62] };
const C = { bass: 36, notes: [55, 60, 64, 67, 64, 60] };

export function compose(purr, style = 'dream') {
  const { put, hum, mix } = desk(SECONDS);
  const S = STYLES[style];
  const rock = (from, to, chord, { step = 0.25, loud: g = 0.27 } = {}) => {
    put(S.bed(chord.notes.slice(1, 4), to - from + 0.5), from, S.bedGain, 0, 0.55);
    for (let i = 0, at = from; at < to - 0.1; i++, at += step) {
      if (i % 6 === 0) put(S.deep(chord.bass + (i % 12 ? 7 : 0)), at, 0.34, 0, 0.2);
      put(S.note(chord.notes[i % 6]), at, g, i % 2 ? 0.22 : -0.22, 0.45);
      if (S.clock) put(popp(i % 2 ? 69 : 74, 0.045), at, 0.08, i % 2 ? 0.25 : -0.25, 0.2);
    }
  };
  /** Something slips: quickly down the strings, with a breath of wind. */
  const slip = (at, notes, g = 0.24, step = 0.045) => {
    all(notes, (m, i) => put(S.note(m), at + step * i, g, 0.3 - 0.1 * i, 0.3));
    put(
      air(
        0.7,
        () => 0.06,
        (u) => Math.sin(Math.PI * Math.min(1, u)) ** 1.2,
      ),
      at - 0.02,
      1.2,
      0,
      0.3,
    );
    put(flump(50, 0.5, 0.03), at + 0.14, 0.3, 0, 0.3);
  };
  /** A hundred metres of cat go by: soft wind from one side to the other. */
  const whoosh = (from, long, side, g = 1.5) => {
    const wind = air(
      long,
      (u) => 0.02 + 0.06 * Math.sin(Math.PI * u),
      (u) => Math.sin(Math.PI * Math.min(1, u)) ** 1.5,
    );
    put(wind, from, g * 0.7, -side * 0.7, 0.3);
    put(wind, from + long * 0.3, g, side * 0.7, 0.35);
  };

  // 1. The first note is there with the first picture, then she slips, and the eyes grow.
  put(S.bed([53, 60, 65], 2.6), 0, S.bedGain, 0, 0.5);
  put(S.note(65), 0, 0.3, -0.2, 0.45);
  put(S.note(72), 0.14, 0.26, 0.2, 0.45);
  slip(T.slip, [84, 81, 77, 74, 72, 69]);
  all([0.95, 1.2, 1.45, 1.7, 1.95, 2.2], (at, i) =>
    put(S.note(F.notes[i]), at, 0.27, i % 2 ? 0.2 : -0.2, 0.45),
  );
  put(popp(70, 0.05), 1.02, 0.1, 0.2, 0.3);
  // 2. So that is where she hangs. Her legs look for the town.
  whoosh(1.9, 1.2, 1, 1.1);
  rock(2.4, T.sits - 0.1, Dm);
  // 3. Small wings: high notes that do not know where to go, then they sit, and that is enough.
  for (let i = 0; i < 9; i++) {
    const u = i / 9;
    put(
      S.note([77, 81, 79, 82, 79, 81, 77, 79, 77][i], 0.8),
      T.fly + 0.1 + (T.sits - T.fly - 0.1) * u,
      0.17,
      0.2 + 0.6 * Math.cos(5.5 * (1 - u)) * (1 - u),
      0.5,
    );
  }
  put(popp(79, 0.05), T.sits, 0.22, 0.4, 0.4);
  // 4. The moon tips: slowly down the harp, the sleeper slides to the horn.
  put(S.deep(41, 1.4), T.sits + 0.3, 0.34, 0, 0.3);
  all([77, 74, 72, 69, 67, 65, 62, 60], (m, i) =>
    put(S.note(m), T.sits + 0.32 + 0.14 * i, 0.25, 0.1 + 0.05 * i, 0.4),
  );
  put(
    air(
      1.3,
      () => 0.05,
      (u) => u ** 1.5 * Math.min(1, (1 - u) * 5),
    ),
    T.sits + 0.3,
    1.2,
    0.2,
    0.3,
  );
  put(S.bed([56, 62, 65], 1.5), T.sits + 0.5, S.bedGain * 0.9, 0, 0.6);
  put(S.note(61, 2), T.horn, 0.26, 0.3, 0.55);
  put(S.note(67, 2), T.horn + 0.1, 0.22, 0.3, 0.55);
  // 5. The big swing: to one side and back, down and up the harp.
  whoosh(T.horn + 0.25, 1.15, -1, 2.8);
  whoosh(T.horn + 1.45, 1.15, 1, 2.8);
  all([48, 53, 57, 60, 65, 69, 72, 77], (m, i) =>
    put(S.note(m), T.horn + 0.45 + 0.085 * i, 0.24, 0.5 - 0.14 * i, 0.5),
  );
  all([81, 77, 72, 69, 65, 69, 72, 77], (m, i) =>
    put(S.note(m), T.horn + 1.5 + 0.085 * i, 0.24, -0.5 + 0.14 * i, 0.5),
  );
  put(S.deep(41, 1.6), T.save - 0.1, 0.34, 0, 0.3);
  // 6. Cradle and purr: the whole song for the first time, and the town comes up.
  rock(T.save, T.save + 1.75, F);
  rock(T.save + 1.75, T.land - 0.05, C);
  put(hum(purr, T.land + 1.6 - T.save, 1.1), T.save + 0.3, 0.17, 0, 0.06);
  // 7. Ground. Two big soft feet.
  put(flump(42, 0.9, 0.02), T.land, 0.3, -0.15, 0.3);
  put(flump(40, 1, 0.02), T.land + 0.12, 0.28, 0.15, 0.3);
  all([65, 69, 72, 77], (m, i) =>
    put(S.note(m, 2), T.land + 0.05 + 0.06 * i, 0.25, 0.13 * i - 0.2, 0.55),
  );
  put(S.deep(41, 1.8), T.land, 0.34, 0, 0.3);
  put(S.bed([57, 60, 65], T.rise - T.land + 0.3), T.land, S.bedGain, 0, 0.6);
  all([60, 65, 69, 72], (m, i) =>
    put(S.note(m), T.land + 0.75 + 0.25 * i, 0.22, i % 2 ? 0.2 : -0.2, 0.5),
  );
  // She lets go: one paw, and nothing happens yet.
  put(popp(62, 0.07), T.open + 0.05, 0.22, 0.3, 0.3);
  // 8. And the moon goes up by itself: step by step, a question without an answer.
  all([60, 62, 64, 67, 69, 70, 72, 74, 76], (m, i) =>
    put(S.note(m), T.rise + 0.12 + 0.2 * i, 0.2 + 0.01 * i, 0, 0.5),
  );
  put(S.deep(36, 1.4), T.seen, 0.34, 0, 0.3);
  put(popp(74, 0.05), T.seen + 0.04, 0.16, -0.15, 0.3);
  // She jumps, and has it.
  whoosh(T.catch - 0.4, 0.6, 0, 2.2);
  put(flump(56, 0.35, 0.05), T.catch, 0.45, 0, 0.25);
  put(S.note(65, 2), T.catch, 0.3, -0.1, 0.5);
  put(S.note(72, 2), T.catch + 0.07, 0.28, 0.1, 0.5);
  // 9. Up again, with everything under her; the last bar asks for the first.
  whoosh(T.off + 0.2, 1.8, 1, 2.4);
  rock(T.off + 0.15, SECONDS - 2, B);
  rock(SECONDS - 2, SECONDS - 0.05, C);
  put(hum(purr, SECONDS - T.off - 1, 1.1), T.off + 0.9, 0.11, 0, 0.05);
  return mix();
}
