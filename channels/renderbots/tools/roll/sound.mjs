/** Every stone that lands plays one note of a cradle song; when no stone comes there is no note either. The purr is a real one.
 * Four ways to play it: 'dream' harp and strings, 'calm' wood and a clock, 'box' a music box, 'funny' plucked strings on tiptoe. */
import { PLAYED, play, strings } from '../kit/real.mjs';
import { air, all, desk, flump, pad, popp, VOICES } from '../kit/voices.mjs';
import { due, END, LAST, SECONDS, STAIRS, T } from './model.mjs';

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
/** The notes of the stones: the straight path, the bend, the steps down, the last ones, the three hops. */
const PATH = [72, 76, 79, 77, 74, 76, 81, 79, 77, 76];
const BEND = [74, 77, 81, 79, 77, 74];
const STEPS = [81, 79, 77, 76, 74, 72, 69];
const FEW = [72, 74, 72, 69, 67];
const HOPS = [69, 72, 76];
const noteOf = (n) => {
  if (n < 1) return [76, 74][-n % 2];
  if (n > LAST) return HOPS[n - LAST - 1];
  if (n > STAIRS[1]) return FEW[n - STAIRS[1] - 1];
  if (n >= STAIRS[0]) return STEPS[n - STAIRS[0]];
  return n > 10 ? BEND[n - 11] : PATH[n - 1];
};
const BASS = {
  1: 53,
  3: 57,
  5: 50,
  7: 57,
  9: 46,
  11: 50,
  13: 57,
  15: 50,
  17: 46,
  19: 53,
  21: 48,
  23: 53,
  25: 50,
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

  // 1. to 5. One note for every stone, and under them fewer and fewer others.
  put(S.deep(53 - 12), 0, 0.3, 0, 0.3);
  for (let n = 1; n <= END; n++) {
    const at = due(n);
    put(
      S.note(noteOf(n), n === END ? 0.7 : 1.5),
      at,
      0.3,
      n % 2 ? 0.2 : -0.2,
      n === END ? 0.2 : 0.45,
    );
    put(flump(70, 0.16, 0.05), at, 0.1, n % 2 ? 0.15 : -0.15, 0.15);
    if (BASS[n]) put(S.note(BASS[n]), at, 0.2, 0, 0.45);
    if (S.clock && n < LAST) put(popp(n % 2 ? 69 : 74, 0.045), at + 0.214, 0.06, 0, 0.2);
  }
  bed([53, 60, 65], 0, 4.6);
  bed([57, 62, 65], 4.3, 7.3);
  bed([58, 62, 65], 7.0, 10.1, 0.9);
  bed([57, 62, 65], 9.8, 12.2, 0.7);
  // The tail: a breath and two quick soft notes that nobody notices.
  wind(T.hint, 0.9, 0.9, -0.4);
  all([65, 69], (m, i) => put(S.note(m), T.hint + 0.25 + 0.09 * i, 0.16, -0.4, 0.5));
  for (let i = 0; i < 3; i++) wind(T.hops + i * 0.62, 0.6, 0.5, i % 2 ? 0.3 : -0.3);

  // 6. Nobody comes. Nothing at all, and then one low note when she goes over the edge.
  put(S.deep(38, 1.6), T.tip + 0.1, 0.24, 0, 0.4);
  // 7. Down the whole harp, slower than a fall, with soft wind.
  wind(T.tip + 0.2, 1.9, 1.7);
  all([81, 79, 76, 74, 72, 69, 67, 64, 62, 60, 57], (m, i) =>
    put(S.note(m), T.fall + 0.02 + 0.118 * i, 0.2, 0.3 - 0.06 * i, 0.5),
  );
  // 8. Fur.
  put(flump(44, 0.9, 0.02), T.land, 0.3, 0, 0.3);
  all([53, 60, 65, 69], (m, i) => put(S.note(m, 2), T.land + 0.05 * i, 0.24, 0.15 * i - 0.2, 0.55));
  put(flump(56, 0.4, 0.03), T.land + 0.72, 0.16, 0, 0.3);
  put(S.note(72), T.land + 0.72, 0.2, 0, 0.5);
  put(flump(60, 0.3, 0.03), T.land + 1.06, 0.1, 0, 0.3);
  put(hum(purr, SECONDS - 0.5 - T.land, 1.1), T.land + 0.15, 0.18, 0, 0.06);
  bed([53, 60, 65], T.land, T.nose + 0.3);
  // 9. That is who it was: the same stone, the same notes.
  put(S.deep(41, 1.6), T.land + 1.4, 0.3, 0, 0.3);
  all([72, 76, 79], (m, i) => put(S.note(m), T.land + 1.4 + 0.214 * i, 0.24, -0.3, 0.5));
  put(popp(66, 0.06), T.toss, 0.12, -0.3, 0.3);
  put(S.note(81), T.toss + 0.56, 0.28, -0.3, 0.5);
  put(flump(70, 0.16, 0.05), T.toss + 0.56, 0.1, -0.3, 0.2);
  // 10. Over her nose, and the stone is there again in the last moment.
  all([77, 76, 74, 72, 69, 67], (m, i) => put(S.note(m), T.nose + 0.2 + 0.1 * i, 0.18, 0, 0.5));
  put(S.note(72, 2), T.save, 0.3, 0, 0.5);
  put(S.note(60, 2), T.save, 0.24, 0, 0.5);
  put(flump(62, 0.25, 0.05), T.save, 0.16, 0, 0.2);
  bed([55, 60, 64], T.save - 0.3, SECONDS, 0.9);
  // Up into the clouds: the last bar asks for the first.
  wind(T.save + 0.1, 1.2, 1);
  all([64, 67, 72, 76], (m, i) =>
    put(S.note(m), T.save + 0.3 + 0.16 * i, 0.2, 0.1 * i - 0.15, 0.5),
  );
  put(S.note(noteOf(0)), SECONDS + due(0), 0.26, -0.2, 0.45);
  return mix();
}
