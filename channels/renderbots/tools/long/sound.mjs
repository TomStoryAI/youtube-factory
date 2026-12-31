/** Real strings, harp and wood. The tune climbs as long as she gets longer, floats above the Earth and comes home on the note it began with. */
import { cut, knock, PLAYED, play, strings, thump, tumble } from '../kit/real.mjs';
import { air, all, desk } from '../kit/voices.mjs';
import { BOOP, SECONDS, TIMES, when } from './model.mjs';

/** One eighth of the journey; the stripes on her back pass in the same time. */
export const BEAT = 0.2;
const CHORDS = [
  [41, 53, 57, 60, 65, 69],
  [38, 50, 57, 62, 65, 69],
  [46, 53, 58, 62, 65, 70],
  [36, 48, 55, 64, 67, 72],
  [41, 53, 60, 65, 69, 72],
  [43, 50, 58, 62, 67, 74],
  [36, 52, 60, 64, 70, 76],
];
const WAVE = [2, 3, 4, 5, 4, 3, 5, 4];

export function compose(purr) {
  const { put, hum, mix } = desk(SECONDS);
  const { up, space, down, land, home } = TIMES;
  // At home: she purrs, and somebody asks a careful question.
  put(hum(purr, 3.6), SECONDS - 1.5, 0.24, -0.1, 0.1);
  all([65, 69, 72], (m, i) => put(PLAYED.marimba(m), 0.12 + 0.2 * i, 0.3, -0.2 + 0.2 * i, 0.25));
  put(PLAYED.marimba(76, 1.2), 0.92, 0.26, 0.2, 0.4);
  // The way out: seven chords, every one opens the picture a little further.
  const first = 1.5;
  const each = (space - 0.3 - first) / CHORDS.length;
  CHORDS.forEach((c, n) => {
    const at = first + n * each;
    const loud = 0.75 + 0.05 * n;
    put(PLAYED.marimba(c[0], 1.4), at, 0.36, 0, 0.2);
    put(strings(c.slice(1, 4), each + 0.35), at, 0.04 + 0.006 * n, 0, 0.4);
    // The stripes on her back are a row of dominoes.
    tumble(put, [c[1], c[2], c[3], c[4]], at + BEAT * 4, at + BEAT * 5.5, {
      gain: 0.24,
      big: [0.08, 0.25],
    });
    for (let k = 0; k * BEAT < each - 0.05; k++) {
      const m = c[WAVE[k % 8]] + (n > 3 && k % 2 ? 12 : 0);
      put(
        PLAYED[n < 3 ? 'marimba' : 'harp'](m, 0.8),
        at + k * BEAT,
        0.17 * loud * (k % 4 ? 0.8 : 1.1),
        k % 2 ? 0.3 : -0.3,
        0.3,
      );
      if (k % 4 === 2) put(PLAYED.tiptoe(c[1]), at + k * BEAT, 0.2, 0.05, 0.1);
    }
  });
  // Small events beside her: pots, people, a taxi that is surprised.
  all([3.2, 5.6, 8.4], (x, i) => put(knock(60 + 4 * i, 0.15), when(x), 0.34, 0.3, 0.25));
  all([53, 53], (m, i) => put(play('clarinet', m + 12, 0.16), when(47) + 0.18 * i, 0.3, 0.4, 0.25));
  // Through the clouds.
  const breath = (long) =>
    air(
      long,
      () => 0.05,
      (u) => Math.sin(Math.PI * u) ** 2,
    );
  put(breath(1.7), up - 0.6, 1.1, 0, 0.35);
  put(breath(1.8), down - 0.3, 1.1, 0, 0.35);
  // Up there it is quiet and wide, and she still purrs, very big.
  const over = [29, 41, 53, 60, 64, 69];
  put(strings(over.slice(2), down - space + 0.5), space, 0.07, 0, 0.6);
  put(play('bass', 29, 2), space + 0.02, 0.4, 0, 0.3);
  put(hum(purr, down - space, 0.55), space + 0.1, 0.17, 0, 0.3);
  all([72, 76, 79, 84, 81, 79, 76, 72, 74], (m, i) =>
    put(PLAYED.glass(m, 2.6), space + 0.35 + 0.46 * i, 0.13, i % 2 ? 0.4 : -0.4, 0.8),
  );
  // Down: a hand over all strings, then over the sea.
  all([84, 81, 77, 76, 72, 69, 65, 64, 60, 57, 53], (m, i) =>
    put(PLAYED.harp(m), land - 0.55 + 0.06 * i, 0.15, 0.5 - i * 0.1, 0.5),
  );
  put(thump('bdrum_f_1', { from: 0, long: 1.2 }), land + 0.12, 0.32, 0, 0.3);
  // A rubber duck has an opinion.
  put(
    cut('squeak', 0.19, 0.31, { speed: 0.8, high: 4500, soft: [0.004, 0.05] }),
    land + 1.15,
    0.26,
    0.4,
    0.25,
  );
  put(
    air(
      2.6,
      (u) => 0.05 + 0.03 * Math.sin(u * 9),
      (u) => Math.sin(Math.PI * u) * 0.8,
    ),
    land + 0.3,
    0.6,
    0.2,
    0.3,
  );
  const back = [
    [46, 58, 62, 65, 70, 74],
    [45, 57, 60, 65, 69, 72],
    [43, 55, 58, 62, 67, 70],
    [36, 48, 55, 58, 64, 67],
  ];
  const step = (home - land - 0.1) / back.length;
  back.forEach((c, n) => {
    const at = land + 0.15 + n * step;
    put(PLAYED.marimba(c[0], 1.3), at, 0.36, 0, 0.2);
    put(strings(c.slice(1, 4), step + 0.3), at, 0.05, 0, 0.4);
    for (let k = 0; k * BEAT < step - 0.05; k++)
      put(
        PLAYED.marimba(c[5 - (k % 4)], 0.8),
        at + k * BEAT,
        0.19 * (1 - 0.06 * n),
        k % 2 ? 0.25 : -0.25,
        0.3,
      );
  });
  // On tiptoe to her nose. Boop.
  all([60, 62, 64], (m, i) => put(PLAYED.tiptoe(m), BOOP - 0.42 + 0.13 * i, 0.26, -0.2, 0.15));
  put(
    cut('squeak', 0.55, 0.64, { speed: 0.8, high: 4500, soft: [0.004, 0.04] }),
    BOOP,
    0.36,
    0,
    0.3,
  );
  put(knock(53, 0.4), BOOP, 0.5, 0, 0.25);
  put(PLAYED.box(77, 1.4), BOOP, 0.2, 0, 0.5);
  put(PLAYED.marimba(41, 1.3), BOOP + 0.02, 0.34, 0, 0.2);
  put(strings([53, 57, 60], 1.6), BOOP, 0.05, 0, 0.4);
  // Quiet at home, wide in the town, hushed in space, and small again for her nose.
  return mix([
    [0, 0.5],
    [1.5, 0.55],
    [up, 1.45],
    [space + 0.4, 0.62],
    [down - 0.4, 0.5],
    [land + 0.1, 1.35],
    [home - 0.6, 0.7],
    [BOOP - 0.1, 0.42],
    [BOOP, 1],
    [SECONDS, 0.5],
  ]);
}
