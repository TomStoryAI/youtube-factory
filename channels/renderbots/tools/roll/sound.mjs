/** Every stone that lands plays one note of a cradle song; when no stone comes there is no note either. The purr is a real one.
 * Four ways to play it: 'dream' harp and strings, 'calm' wood and a clock, 'box' a music box, 'funny' plucked strings on tiptoe. */
import { PLAYED, play, strings } from '../kit/real.mjs';
import { air, all, desk, flump, midi, pad, popp, RATE, shape, VOICES } from '../kit/voices.mjs';
import {
  BREAKS,
  cross,
  due,
  END,
  FIRST,
  LAST,
  LATE,
  LAYS,
  SECONDS,
  STAIRS,
  T,
  THROW,
  WAITING,
} from './model.mjs';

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
/** A warm stone is laid down: a low wooden knock with a soft body below it, in the same way every time. */
const TAP = [
  [VOICES.marimba(53, 0.3), 0.44],
  [VOICES.marimba(65, 0.16), 0.3],
  [popp(57, 0.07), 0.45],
  [flump(92, 0.2, 0.04), 0.5],
];
/** A soft spring: a low round tone that goes up a little and trembles. */
const boing = (m, seconds = 0.5) => {
  let p = 0;
  return shape(seconds, (t) => {
    const bend = 5 * (1 - Math.exp(-t * 14)) + 1.1 * Math.sin(t * 62) * Math.exp(-t * 6);
    p += (2 * Math.PI * midi(m + bend)) / RATE;
    const tone = Math.sin(p) + 0.18 * Math.sin(2 * p);
    return tone * Math.min(1, t * 90) * Math.exp(-t * 7) * Math.min(1, (seconds - t) * 30);
  });
};
/** The notes of the stones: the straight path, the steps down, the last ones, the three hops. */
const PATH = [72, 76, 79, 77, 74, 76, 81, 79, 77, 76, 74, 77];
const STEPS = [81, 79, 77, 76, 74, 72, 69];
const FEW = [72, 74, 72, 69, 67];
const HOPS = [69, 72, 76];
const noteOf = (n) => {
  if (n < 1) return [76, 74][-n % 2];
  if (n > LAST) return HOPS[n - LAST - 1];
  if (n > STAIRS[1]) return FEW[n - STAIRS[1] - 1];
  if (n >= STAIRS[0]) return STEPS[n - STAIRS[0]];
  return PATH[n - 1];
};
const BASS = {
  1: 53,
  3: 57,
  5: 50,
  7: 57,
  9: 46,
  11: 50,
  13: 53,
  15: 46,
  17: 48,
  19: 53,
  21: 50,
};

export function compose(purr, style = 'dream') {
  const { put, hum, mix } = desk(SECONDS);
  const S = STYLES[style];
  const bed = (notes, from, to, g = 1) =>
    put(S.bed(notes, to - from), from, S.bedGain * g, 0, 0.55);
  const wind = (from, long, g, side = 0) =>
    put(
      air(
        long,
        (u) => 0.02 + 0.05 * Math.sin(Math.PI * u),
        (u) => Math.sin(Math.PI * clamp(u)) ** 1.4,
      ),
      from,
      g,
      side,
      0.3,
    );
  const clamp = (x) => Math.min(1, Math.max(0, x));
  const tap = (at, side, g = 1) => {
    for (const [voice, k] of TAP) put(voice, at, k * g, side, 0.12);
  };

  // 1. to 5. One note for every stone, and under them fewer and fewer others.
  put(S.deep(53 - 12), 0, 0.3, 0, 0.3);
  for (let n = 1; n <= END; n++) {
    // Two stones have been waiting there: they sound when the ball rolls onto them, and nobody lays them down.
    const waits = WAITING.includes(n);
    const at = waits ? cross(n) : due(n);
    put(
      S.note(noteOf(n), n === END ? 0.7 : 1.5),
      at,
      0.24,
      n % 2 ? 0.2 : -0.2,
      n === END ? 0.2 : 0.45,
    );
    if (!waits) tap(at, n % 2 ? 0.15 : -0.15, n === LATE || n === FIRST ? 1.15 : 1);
    if (BASS[n]) put(S.note(BASS[n]), at, 0.2, 0, 0.45);
    if (S.clock && n < LAST) put(popp(n % 2 ? 69 : 74, 0.045), at + 0.214, 0.06, 0, 0.2);
  }
  // The first chord begins before the end, so that nothing stops where the film begins again.
  bed([53, 60, 65], T.save - SECONDS + 0.3, 2.1);
  bed([57, 62, 65], 1.9, T.brink - 0.2);
  // The stone behind her breaks away.
  wind(BREAKS, 0.8, 1, -0.3);
  // She hangs over the edge: the song holds its breath.
  wind(T.brink - 0.35, 0.8, 0.8, 0.2);
  bed([58, 62, 65], due(LATE), T.fewer + 1, 0.9);
  bed([57, 62, 65], T.fewer + 0.7, T.hops + 0.2, 0.7);
  // The tail: a breath and two quick soft notes that nobody notices.
  wind(T.hint, 1, 0.9, -0.4);
  all([65, 69], (m, i) => put(S.note(m), T.hint + 0.25 + 0.09 * i, 0.16, -0.4, 0.5));
  for (let i = 0; i < 3; i++) wind(T.hops + i * 0.62, 0.6, 0.5, i % 2 ? 0.3 : -0.3);

  // The tail once more, under the late stone and under the last one.
  wind(due(LATE) - 0.36, 0.5, 0.7, -0.2);
  all([65, 69], (m, i) => put(S.note(m), due(END) - 0.3 + 0.09 * i, 0.12, -0.3, 0.5));
  // 6. Nobody comes. Nothing at all, and then one low note when she goes over the edge.
  put(S.deep(38, 1.6), T.tip + 0.1, 0.24, 0, 0.4);
  // 7. Down the whole harp, slower than a fall, with soft wind.
  wind(T.tip + 0.15, 1.95, 2.3);
  wind(T.fall + 0.1, 1.3, 1.5, -0.3);
  all([81, 79, 76, 74, 72, 69, 67, 64, 62, 60, 57], (m, i) =>
    put(S.note(m), T.fall + 0.02 + 0.118 * i, 0.16, 0.3 - 0.06 * i, 0.5),
  );
  // 8. Fur.
  put(flump(44, 0.9, 0.02), T.land, 0.27, 0, 0.3);
  put(flump(78, 0.35, 0.05), T.land, 0.2, 0, 0.2);
  all([53, 60, 65, 69], (m, i) => put(S.note(m, 2), T.land + 0.05 * i, 0.19, 0.15 * i - 0.2, 0.55));
  put(flump(56, 0.4, 0.03), T.land + 0.72, 0.16, 0, 0.3);
  put(S.note(72), T.land + 0.72, 0.2, 0, 0.5);
  put(flump(60, 0.3, 0.03), T.land + 1.06, 0.1, 0, 0.3);
  put(hum(purr, SECONDS - 0.5 - T.land, 1.1), T.land + 0.15, 0.18, 0, 0.06);
  bed([53, 60, 65], T.land, T.boop);
  // 9. That is who it was: her tail lays stone after stone, with the same notes and the same knocks as in the beginning.
  LAYS.forEach((at, i) => {
    put(S.note(noteOf(i + 1)), at, 0.24, 0.2 - 0.2 * i, 0.45);
    tap(at, 0.1 - 0.1 * i);
    // The tail swings back for the next one.
    wind(at - 0.5, 0.4, 0.9, -0.3);
  });
  put(S.note(53), LAYS[0], 0.2, 0, 0.45);
  put(S.note(57), LAYS[2], 0.2, 0, 0.45);
  // 10. Down to her nose, a soft boing, and in a small bow over it on the path.
  all([77, 76, 74], (m, i) => put(S.note(m), T.boop - 0.33 + 0.11 * i, 0.15, 0, 0.5));
  put(boing(57), T.boop, 0.26, 0, 0.15);
  put(flump(84, 0.2, 0.03), T.boop, 0.14, 0, 0.1);
  all([72, 77], (m, i) => put(S.note(m), T.boop + 0.16 + 0.13 * i, 0.15, 0.1, 0.5));
  all([76, 74, 69, 67], (m, i) => put(S.note(m), T.boop + 0.66 + 0.12 * i, 0.15, 0, 0.5));
  put(S.note(72, 2), T.save, 0.26, 0, 0.5);
  put(S.note(60, 2), T.save, 0.22, 0, 0.5);
  tap(T.save, 0);
  // Two stones more, and the next one flies past the camera: behind it the film begins again.
  for (const n of [-1, 0]) put(S.note(noteOf(n)), SECONDS + cross(n), 0.2, 0.1, 0.5);
  wind(THROW, 0.9, 1.7, -0.3);
  return mix();
}
