/**
 * Burglars on tiptoe: every step of the mice is a tap of wood, the tune walks along with them, and it stops dead when an eye opens.
 * Four ways to play it: 'funny' plucked strings, 'dream' a harp, 'calm' wood and a clock, 'box' a music box.
 */
import { PLAYED, play, strings } from '../kit/real.mjs';
import { air, all, desk, flump, midi, pad, popp, shape, VOICES } from '../kit/voices.mjs';
import { AMAZED, FORK, FREEZE, hash, LIES, PAT, PEEK, SECONDS, STALL, T, way } from './model.mjs';

/** A small horn behind a closed window: a few low partials, soft at both ends. */
const horn = (notes, seconds) =>
  shape(
    seconds,
    (t) =>
      notes.reduce(
        (a, m) =>
          a + [1, 0.45, 0.16].reduce((b, g, i) => b + g * Math.sin(TAU * midi(m) * (i + 1) * t), 0),
        0,
      ) *
      Math.min(1, t * 28) *
      Math.min(1, (seconds - t) * 16),
  );
/** Something crisp between closed teeth. */
const crunch = (seconds, colour) =>
  air(
    seconds,
    () => colour,
    (u) => Math.min(1, u * 14) * Math.exp(-5 * u) * (0.55 + 0.45 * Math.sin(u * 47)),
  );
const loud = (pair, k) => pair.map((side) => side.map((x) => k * x));
const harp = (m, s = 1.4) => loud(PLAYED.harp(m, s), 1.9);
const STYLES = {
  funny: {
    note: (m, s = 0.5) => loud(PLAYED.tiptoe(m - 5, s), 1.5),
    deep: (m, s = 0.5) => loud(play('bass', m, s, { fall: s / 2 }), 1.2),
    long: harp,
    bed: strings,
    bedGain: 0.04,
  },
  dream: {
    note: harp,
    deep: (m, s = 1.2) => loud(play('bass', m, s, { fall: s / 2 }), 1.2),
    long: harp,
    bed: strings,
    bedGain: 0.06,
  },
  calm: {
    note: (m, s = 0.9) => VOICES.marimba(m, s),
    deep: (m, s = 0.8) => VOICES.marimba(m, s),
    long: (m, s = 1.2) => VOICES.marimba(m, s),
    bed: pad,
    bedGain: 0.025,
    clock: 1,
  },
  box: {
    note: (m, s = 1.5) => VOICES.box(m + 12, s),
    deep: (m, s = 1.2) => VOICES.harp(m, s),
    long: (m, s = 1.7) => VOICES.box(m + 12, s),
    bed: pad,
    bedGain: 0.03,
  },
};
const TAU = Math.PI * 2;
/** The tune of the thieves, D minor, one note for each half step of theirs; 0 is a rest. */
const SNEAK = [62, 0, 65, 64, 62, 0, 57, 0, 62, 64, 65, 67, 69, 0, 65, 0];
const COW = [65, 0, 69, 67, 65, 0, 60, 0, 65, 67, 69, 70, 72, 0, 69, 0];
const STREET = [67, 0, 70, 69, 67, 0, 62, 0, 69, 0, 73, 71, 69, 0, 64, 0];

export function compose(purr, style = 'funny') {
  const { put, hum, mix } = desk(SECONDS);
  const S = STYLES[style];
  const side = (i) => (i % 2 ? 0.24 : -0.24);
  /** Four hundred little feet: soft ticks without a beat, spread over the whole width. */
  const feet = (from, to, g = 1) => {
    for (let t = from, i = 0; t < to; i++) {
      put(
        popp(57 + 9 * hash(i, from), 0.022),
        t,
        g * (0.028 + 0.03 * hash(i, 2)),
        1.2 * (hash(i, 3) - 0.5),
        0.15,
      );
      t += 0.018 + 0.03 * hash(i, 4);
    }
  };
  /** Steps of wood between two moments, in the time of their real feet, with the tune on top. */
  const sneak = (from, to, tune, { root = 50, loud: g = 0.3 } = {}) => {
    feet(from, to);
    let last = Math.floor(way(from)[2] * 2);
    let i = 0;
    for (let t = from; t < to; t += 1 / 480) {
      const n = Math.floor(way(t)[2] * 2);
      if (n === last) continue;
      last = n;
      put(PLAYED.marimba(i % 2 ? 57 : 50, 0.4), t, 0.1, side(i), 0.2);
      const m = tune[i % tune.length];
      if (m) put(S.note(m), t, g, -side(i) * 0.7, 0.35);
      if (i % 4 === 0) put(S.deep(root - 12 + (i % 8 ? 7 : 0)), t, 0.3, 0, 0.2);
      if (S.clock) put(popp(i % 2 ? 69 : 74, 0.045), t, 0.07, side(i), 0.2);
      i++;
    }
  };
  /** Her tail goes somewhere: a breath of air and a slide up or down the strings. */
  const swish = (at, notes, pan = [-0.4, 0], g = 0.2, step = 0.05) => {
    put(
      air(
        0.55,
        () => 0.06,
        (u) => Math.sin(Math.PI * Math.min(1, u)) ** 1.3,
      ),
      at,
      1.1,
      pan[0],
      0.3,
    );
    all(notes, (m, i) =>
      put(
        S.long(m, 0.9),
        at + 0.05 + step * i,
        g,
        pan[0] + ((pan[1] - pan[0]) * i) / notes.length,
        0.4,
      ),
    );
  };
  const tap = (at, m) => {
    put(popp(m, 0.06), at, 0.36, -0.2, 0.25);
    put(PLAYED.marimba(m, 0.5), at, 0.26, -0.2, 0.3);
  };

  // 1. They run. One eye: nobody breathes. Only the one in front cannot stop.
  sneak(0, FREEZE - 0.03, SNEAK, { loud: 0.32 });
  // He trips and squeaks; later he falls over.
  put(popp(79, 0.07), 0.1, 0.2, -0.1, 0.25);
  put(popp(55, 0.1), LIES - 0.03, 0.32, 0, 0.25);
  put(S.long(77, 1.2), LIES + 0.24, 0.16, 0.15, 0.55);
  put(S.long(74, 1.6), PEEK + 0.1, 0.2, 0.15, 0.5);
  put(S.long(68, 1.6), FREEZE + 0.05, 0.22, -0.1, 0.5);
  for (let i = 0; i < 5; i++)
    put(
      PLAYED.marimba(i % 2 ? 64 : 62, 0.25),
      FREEZE + 0.07 + 0.06 * i,
      0.12 - 0.012 * i,
      -0.3,
      0.2,
    );
  // 2. The cow chews, and then she does not.
  sneak(T.cow, T.road, COW, { root: 53 });
  put(S.bed([57, 60, 65], T.road - T.cow), T.cow, S.bedGain, 0, 0.5);
  for (const at of [0.06, 0.24, 0.41, 0.58]) put(crunch(0.13, 0.09), T.cow + at, 2, 0.3, 0.15);
  // Her mouth falls open, and after it the flower.
  put(popp(52, 0.1), T.cow + AMAZED.gapes, 0.3, 0.3, 0.25);
  all([81, 77, 74, 69], (m, i) =>
    put(S.long(m, 0.7), T.cow + AMAZED.drops + 0.1 * i, 0.15, 0.3 - 0.06 * i, 0.45),
  );
  put(flump(62, 0.25, 0.05), T.cow + AMAZED.lands, 0.24, 0.1, 0.25);
  // 3. The street: a warm engine waits, two blinks of its lights.
  sneak(T.road, T.fork, STREET, { root: 55 });
  put(
    air(
      T.fork - T.road,
      () => 0.012,
      (u) => Math.sin(Math.PI * Math.min(1, u)) ** 0.5,
    ),
    T.road,
    0.7,
    0.3,
    0.1,
  );
  for (const at of [0.9, 1.25]) {
    put(horn([57, 61], at < 1 ? 0.13 : 0.2), T.road + at, 0.075, 0.4, 0.35);
  }
  // 4. Far away! The tune is sure of itself, until somebody taps on a shoulder.
  sneak(T.fork, FORK.tap - 0.05, SNEAK, { loud: 0.32 });
  swish(FORK.up, [57, 61, 64, 67], [-0.3, 0]);
  // One big one, and everybody bumps into the one in front.
  tap(FORK.tap, 57);
  put(flump(50, 0.3, 0.05), FORK.tap, 0.3, 0.05, 0.25);
  for (let i = 0; i < 7; i++)
    put(popp(66 - i, 0.05), FORK.tap + 0.09 + 0.04 * i, 0.15 - 0.014 * i, side(i), 0.25);
  swish(FORK.raise, [62, 66, 69], [0, -0.3], 0.18);
  // Knock, knock: a board of soft wood, and it goes on rocking.
  for (const [i, at] of FORK.knock.entries()) {
    put(PLAYED.marimba(50 + 3 * i, 0.5), at, 0.42, -0.25, 0.25);
    put(PLAYED.marimba(62 + 3 * i, 0.3), at, 0.2, -0.25, 0.25);
    put(popp(55, 0.05), at, 0.34, -0.25, 0.2);
    for (const n of [1, 2]) put(PLAYED.marimba(45, 0.2), at + 0.125 * n, 0.09 / n, -0.25, 0.25);
  }
  put(S.long(81, 1.2), FORK.knock[1] + 0.22, 0.17, -0.4, 0.5);
  all([76, 73, 69], (m, i) => put(S.long(m, 0.6), FORK.heads + 0.05 * i, 0.12, -0.2 * i, 0.4));
  put(flump(54, 0.4, 0.05), FORK.turn + 0.1, 0.28, -0.2, 0.3);
  feet(FORK.turn + 0.05, FORK.off);
  sneak(FORK.off, T.stall, COW, { root: 53, loud: 0.34 });
  // 5. The stall. Both eyes, and a chord that has known it all the time.
  sneak(T.stall, STALL.stop - 0.1, STREET, { root: 55, loud: 0.26 });
  put(flump(48, 0.6, 0.03), STALL.awake, 0.34, 0, 0.3);
  all([50, 57, 62, 66, 69, 74], (m, i) =>
    put(S.long(m, 2.2), STALL.awake + 0.02 + 0.035 * i, 0.24, -0.25 + 0.1 * i, 0.5),
  );
  put(S.bed([57, 62, 66], T.pat - STALL.awake), STALL.awake, S.bedGain * 1.2, 0, 0.6);
  swish(STALL.up, [62, 66, 69]);
  swish(STALL.dip, [74, 71, 69, 66, 62], [-0.2, -0.7]);
  put(popp(57, 0.09), STALL.take, 0.3, -0.6, 0.25);
  swish(STALL.take + 0.3, [66, 69, 74, 78], [-0.6, 0]);
  // In it goes, out come the bones.
  put(popp(57, 0.09), STALL.open + 0.04, 0.24, 0, 0.25);
  put(popp(50, 0.12), STALL.mouth + 0.12, 0.34, 0, 0.2);
  put(popp(40, 0.2), STALL.gulp + 0.04, 0.5, 0, 0.2);
  for (const [i, at] of [0.06, 0.19, 0.32].entries())
    put(crunch(0.14, 0.11 - 0.01 * i), STALL.shut + at, 7, 0.05, 0.15);
  put(popp(69, 0.08), STALL.gone + 0.02, 0.36, -0.15, 0.3);
  swish(STALL.gone - 0.05, [81, 78, 74, 78, 81], [0, -0.6], 0.15, 0.045);
  all([74, 78, 81], (m, i) =>
    put(PLAYED.marimba(m, 0.4), STALL.gone + 0.12 + 0.07 * i, 0.15, -0.4, 0.3),
  );
  // The wink, and a real purr.
  // Away with the bones.
  swish(STALL.toss, [74, 78, 81, 86], [-0.4, -0.8], 0.12, 0.04);
  put(S.long(78, 1.6), STALL.wink + 0.05, 0.22, 0.2, 0.55);
  put(S.long(86, 1.6), STALL.wink + 0.14, 0.14, 0.25, 0.55);
  put(hum(purr, T.again + 0.6 - STALL.gone, 1.05), STALL.gone + 0.2, 0.15, 0, 0.06);
  // 6. Well done. Home, please. And again.
  put(S.bed([57, 62, 65], T.again - T.pat), T.pat, S.bedGain, 0, 0.5);
  swish(T.pat, [74, 69, 65], [-0.5, -0.2], 0.18, 0.09);
  tap(PAT.tap[0], 65);
  tap(PAT.tap[1], 69);
  swish(PAT.point, [62, 65, 69, 74], [-0.2, 0.1], 0.24);
  put(flump(52, 0.45, 0.05), T.again, 0.3, 0.1, 0.3);
  put(PLAYED.marimba(45, 0.6), T.again + 0.3, 0.2, 0.15, 0.3);
  sneak(T.again, SECONDS - 0.02, [...SNEAK.slice(8), ...SNEAK.slice(0, 8)], { loud: 0.3 });
  return mix();
}
