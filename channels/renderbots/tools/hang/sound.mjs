/** A cradle song that hangs by a thread: the harp rocks, every slip runs down the strings, and the purr is a real one.
 * Four ways to play it: 'dream' harp and strings, 'calm' wood and a clock, 'box' a music box, 'funny' plucked strings on tiptoe. */
import { PLAYED, play, strings } from '../kit/real.mjs';
import { air, all, desk, flump, pad, popp, VOICES } from '../kit/voices.mjs';
import { LOST, SECONDS, T } from './model.mjs';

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

  /** Dust: a breath that gets quieter. */
  const hush = (long) =>
    air(
      long,
      (u) => 0.05 * (1 - 0.6 * u),
      (u) => Math.min(1, u * 14) * (1 - Math.min(1, u)) ** 2,
    );

  // 1. The first note is there with the first picture, she slips, and the wool rolls off the moon.
  put(S.bed([53, 60, 65], 2.2), 0, S.bedGain, 0, 0.5);
  put(S.note(65), 0, 0.3, -0.2, 0.45);
  slip(T.slip + 0.02, [84, 81, 77, 74]);
  // It falls: one string after the other, always faster, and always further down.
  const fall = LOST.lands - LOST.falls;
  all([86, 84, 81, 79, 77, 74, 72, 69, 67, 65, 62], (m, i) =>
    put(S.note(m, 1), LOST.falls + fall * (i / 11) ** 0.8, 0.24 - 0.008 * i, 0.3 - 0.03 * i, 0.4),
  );
  // So far below that one only just hears it.
  put(flump(58, 0.35, 0.05), LOST.lands, 0.26, 0.25, 0.45);
  put(S.note(53, 1.8), LOST.lands, 0.3, 0.1, 0.5);
  put(popp(60, 0.07), LOST.lands + 0.45, 0.12, 0.3, 0.45);
  // 2. So that is where she hangs. Her legs look for the town.
  whoosh(0.75, 1.1, 1, 1.1);
  rock(1.95, T.sits - 0.1, Dm);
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
  rock(T.save, T.save + 1.5, F);
  rock(T.save + 1.5, T.land - 0.05, C);
  put(hum(purr, T.land + 1.6 - T.save, 1.1), T.save + 0.3, 0.17, 0, 0.06);
  // 7. Ground. Two big soft feet.
  put(flump(42, 0.9, 0.02), T.land, 0.3, -0.15, 0.3);
  put(flump(40, 1, 0.02), T.land + 0.12, 0.28, 0.15, 0.3);
  all([65, 69, 72, 77], (m, i) =>
    put(S.note(m, 2), T.land + 0.05 + 0.06 * i, 0.25, 0.13 * i - 0.2, 0.55),
  );
  put(S.deep(41, 1.8), T.land, 0.34, 0, 0.3);
  put(S.bed([57, 60, 65], 1.1), T.land, S.bedGain, 0, 0.6);
  put(hush(1), T.land, 0.7, 0, 0.3);
  // The lady beside her: to and fro on deep strings, a little lower each time.
  all([43, 41, 44], (m, i) => put(S.deep(m, 1), T.land + 0.26 + 0.25 * i, 0.3, 0.45, 0.35));
  // She leans: slowly down, far to the right.
  put(S.bed([44, 50, 56], 1.3), T.tips, S.bedGain * 1.2, 0.3, 0.6);
  all([62, 61, 59, 58, 56, 55], (m, i) =>
    put(S.note(m, 1.4), T.tips + 0.14 + 0.15 * i, 0.22, 0.2 + 0.05 * i, 0.5),
  );
  put(S.deep(38, 1.4), T.tips + 0.16, 0.34, 0.3, 0.3);
  put(popp(62, 0.07), T.open, 0.2, 0.1, 0.3);
  // A paw, and everything is good.
  put(flump(66, 0.4, 0.05), T.held - 0.06, 0.34, 0.35, 0.25);
  all([53, 60, 65, 69], (m, i) =>
    put(S.note(m, 1.8), T.held + 0.02 + 0.06 * i, 0.25, 0.3 - 0.1 * i, 0.5),
  );
  // 8. And the moon goes up by itself: step by step, a question without an answer.
  all([60, 62, 64, 67, 69], (m, i) =>
    put(S.note(m), T.rise + 0.16 + 0.18 * i, 0.2 + 0.01 * i, 0, 0.5),
  );
  all([70, 72, 74, 76], (m, i) =>
    put(S.note(m), T.seen + 0.52 + 0.17 * i, 0.25 + 0.01 * i, 0, 0.5),
  );
  // The end of the tail goes through her paw, and the harp says oh.
  const through = air(
    0.42,
    (u) => 0.05 + 0.05 * u,
    (u) => Math.sin(Math.PI * Math.min(1, u)) ** 1.3,
  );
  put(through, T.seen - 0.3, 1.1, -0.1, 0.25);
  all([72, 67], (m, i) => put(S.note(m, 1.5), T.seen + 0.12 + 0.17 * i, 0.27, -0.1, 0.5));
  put(S.deep(36, 1.4), T.seen, 0.34, 0, 0.3);
  put(popp(74, 0.05), T.seen + 0.06, 0.16, -0.15, 0.3);
  // Her paw opens, and there is nothing in it.
  put(popp(67, 0.06), T.seen + 0.3, 0.16, -0.15, 0.3);
  // One look to the side: her or the moon?
  put(S.deep(43, 0.9), T.seen + 0.68, 0.3, 0.3, 0.3);
  put(S.deep(48, 0.9), T.drops, 0.3, -0.1, 0.3);
  // She jumps, and has it.
  whoosh(T.catch - 0.4, 0.6, 0, 2.2);
  put(flump(56, 0.35, 0.05), T.catch, 0.45, 0, 0.25);
  put(S.note(65, 2), T.catch, 0.3, -0.1, 0.5);
  put(S.note(72, 2), T.catch + 0.07, 0.28, 0.1, 0.5);
  // The lady lies down: three steps down, a very big cushion, and the dust.
  all([50, 46, 43], (m, i) => put(S.note(m, 1.2), T.thump - 0.36 + 0.12 * i, 0.22, 0.25, 0.45));
  put(flump(36, 1.5, 0.018), T.thump, 0.4, 0.12, 0.35);
  put(flump(47, 1, 0.025), T.thump + 0.05, 0.22, -0.12, 0.4);
  put(hush(1.9), T.thump + 0.03, 0.95, 0, 0.35);
  // The wool hops away.
  all([64, 62], (m, i) => put(popp(m, 0.07), T.thump + 0.52 * (i + 1), 0.13 - 0.03 * i, -0.2, 0.4));
  // 9. A pigeon sits down, the big stone gives a little ... and up she swings: the slide goes up this time.
  put(popp(76, 0.06), T.bird, 0.2, 0.4, 0.35);
  put(S.note(72, 1.2), T.bird + 0.02, 0.2, 0.35, 0.45);
  // Tok: her base goes down a little, and the torch jumps up.
  put(popp(60, 0.09), T.bird + 0.03, 0.26, 0.35, 0.3);
  put(flump(52, 0.4, 0.04), T.bird + 0.05, 0.24, 0.35, 0.3);
  put(S.deep(43, 1), T.bird + 0.04, 0.32, 0.35, 0.3);
  put(S.bed([58, 62, 65], T.stands - T.bird + 0.4), T.bird - 0.1, S.bedGain, 0, 0.55);
  whoosh(T.up + 0.1, 1, 1, 1.5);
  all([53, 55, 57, 60, 62, 65, 67, 69, 72, 74, 77], (m, i) =>
    put(
      S.note(m, 1.3),
      T.up + 0.08 + 0.78 * (i / 11) ** 0.75,
      0.17 + 0.003 * i,
      0.05 * i - 0.2,
      0.45,
    ),
  );
  // Her base is down again, and she rocks: to, fro, and still, a softer cushion each time.
  all([-0.23, 0.24, 0.63], (d, i) => {
    put(flump(44 + 3 * i, 0.7 - 0.15 * i, 0.03), T.over + d, 0.28 - 0.07 * i, 0.15, 0.3);
    put(S.deep([41, 48, 45][i], 1), T.over + d, 0.3 - 0.05 * i, 0.15, 0.3);
    put(S.note([72, 69, 70][i], 1), T.over + d + 0.1, 0.2 - 0.03 * i, 0.15, 0.45);
  });
  // The pigeon is home and says so.
  all([65, 69, 72, 77], (m, i) => put(S.note(m, 2), T.crown + 0.05 * i, 0.23, 0.1 * i, 0.55));
  put(popp(69, 0.1), T.crown + 0.28, 0.16, 0.25, 0.35);
  put(popp(66, 0.13), T.crown + 0.5, 0.16, 0.25, 0.35);
  // 10. Up again, with everything under her; the last bar asks for the first.
  whoosh(T.off + 0.2, 1.8, 1, 2.4);
  rock(T.off + 0.15, T.bird - 0.1, B);
  rock(T.stands + 0.15, SECONDS - 2, F);
  rock(SECONDS - 2, SECONDS - 0.05, C);
  put(hum(purr, SECONDS - T.off - 1, 1.1), T.off + 0.9, 0.11, 0, 0.05);
  return mix();
}
