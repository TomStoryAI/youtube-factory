/**
 * All sound of the film: real wood, real strings, a real purr. Her push is a run of dominoes; the cup falls in silence,
 * and where it lands many of them fall over each other, down to one big soft one: the root of the next age.
 */
import { cut, knock, PLAYED, play, strings, swell, thump, tumble } from '../kit/real.mjs';
import { all, desk } from '../kit/voices.mjs';
import { RATE } from '../race/sound.mjs';
import { AGES, BACK, by, CUP, cup, DESK, EDGE, FLOOR, HALL, SECONDS } from './model.mjs';

export const FALL = Math.sqrt((-2 * FLOOR) / 13);
/** When something lands on the floor. */
export const CRASHES = AGES.filter((x) => x.edge < 90 && x.id !== 'moon').map((x) => [
  x.edge + FALL - 0.02,
  x.id,
]);
/** The notes of a push. Each last note leads into the root of the next age. */
export const RUNS = {
  cave: [65, 69, 72, 70, 72, 73],
  egypt: [62, 65, 69, 65, 67, 69],
  rome: [70, 74, 77, 67, 69, 71],
  castle: [72, 76, 79, 67, 70, 72],
  moon: [73, 77, 80, 84, 85, 89],
  back: [65, 69, 72, 70, 72, 76],
};
/** The chord of an age, from its root up. */
export const CHORDS = {
  cave: [41, 53, 60, 69],
  egypt: [38, 50, 57, 65],
  rome: [46, 53, 62, 65],
  castle: [36, 48, 55, 64],
  moon: [37, 49, 56, 65, 72],
  today: [41, 53, 57],
  inside: [37, 49, 56, 60, 65],
  back: [36, 48, 58, 64],
};
/** When the six notes sound: where the cup is on its way, not when a clock says so. */
export function steps(x) {
  const way = (t) => (cup(x, t).p[0] - CUP[0]) / (EDGE - 0.02 - CUP[0]);
  return [0.03, 0.18, 0.36, 0.47, 0.68, 0.93].map((k) => {
    let t = x.touch;
    while (t < x.edge && way(t) < k) t += 0.002;
    return t;
  });
}

const VOICE = {
  cave: 'marimba',
  egypt: 'harp',
  rome: 'flute',
  castle: 'box',
  moon: 'glass',
  back: 'marimba',
};
const low = (m, top = 65) => (m > top ? low(m - 12, top) : m);

const pluck = (m, big = 0.3) =>
  m < 50 ? play('bass', low(m, 48), 0.7) : play('viola', low(m, 72), 0.25 + 0.4 * big);
const string = (m, big = 0.3) => PLAYED.harp(m, 0.7 + big);
/**
 * Four ways to play the same film. tap: what a push and a landing are made of; voice: who plays the tune; bed, bass, tune: how loud
 * strings, basses and tune are; lands: what happens after a cup has landed; calm: she purrs all the time.
 */
export const STYLES = {
  domino: { tap: knock, bed: 1, bass: 1, tune: 1 },
  sneaky: {
    tap: pluck,
    voice: 'flute',
    bed: 0,
    bass: 1.4,
    tune: 0.9,
    // A tuba, a trombone that slips, and somebody who clears his throat.
    lands(put, at, root, n) {
      put(play('tuba', 41 + ((root - 41 + 24) % 12), 0.7), at + 0.02, 0.5, 0, 0.2);
      put(play('slide', 50 - n, 0.8), at + 0.22, 0.42, 0.3, 0.25);
      all([0.78, 0.93], (d, i) => put(play('bassoon', 53 - 5 * i, 0.3), at + d, 0.36, -0.3, 0.2));
    },
  },
  calm: {
    tap: (m, big = 0.3) => knock(low(m, 60), big),
    bed: 0,
    bass: 0,
    tune: 0,
    calm: true,
    // One more rolls away, slower and slower.
    lands(put, at, root) {
      all([0.24, 0.42, 0.56, 0.67, 0.75, 0.81], (d, i) =>
        put(knock(low(root + 24, 60), 0.25 - 0.03 * i), at + d, 0.36 * 0.8 ** i, 0.4, 0.2),
      );
    },
  },
  dream: {
    tap: string,
    voice: 'harp',
    bed: 2.2,
    bass: 0.8,
    tune: 1,
    // A hand over all strings, down to the lowest.
    lands(put, at, root) {
      all([31, 28, 24, 19, 16, 12, 7, 0], (d, i) =>
        put(PLAYED.harp(root + d, 1.6), at + 0.05 + 0.055 * i, 0.3, 0.4 - 0.1 * i, 0.5),
      );
    },
  },
};

/** purr: the recording of a real cat; without it nobody purrs. only: 'hits' answers just what lands. */
export function compose({ purr, only, style = 'dream' } = {}) {
  const { tap, voice, bed, bass, tune, lands, calm } = STYLES[style];
  const { put, hum, mix } = desk(SECONDS);

  // What lands: many small ones over each other, then the big one that everything was waiting for.
  CRASHES.forEach(([at, id], n) => {
    const next = AGES[(AGES.findIndex((x) => x.id === id) + 1) % AGES.length].id;
    const root = CHORDS[next][0];
    put(thump('bdrum_f_1', { from: 0, long: 1.1 }), at, 0.42, 0, 0.2);
    put(tap(root + 12, 0.9), at, 0.85, 0.1, 0.2);
    put(play('bass', root, 1.2, { fall: 0.7 }), at, 0.6, 0, 0.15);
    const scale = [24, 31, 28, 24, 19, 24, 16, 19, 12, 12].map((x) => low(root + x, 68));
    if (lands) {
      lands(put, at, root, n);
      return;
    }
    // They tumble: quick at first, then one more, and one that thinks about it.
    tumble(put, scale, at + 0.05, at + 0.62, {
      gain: 0.42,
      pan: [0.5, -0.3],
      big: [0.12, 0.45],
      hurry: 1.25,
      wet: 0.25,
    });
    put(tap(root + 12, 0.35), at + 0.86, 0.26, -0.35, 0.25);
    if (n % 2) put(tap(root + 19, 0.2), at + 1.0, 0.2, -0.4, 0.25);
  });
  if (only === 'hits') return mix();

  for (const x of AGES) {
    const chord = CHORDS[x.id];
    const pushes = x.edge < 90;
    if (!pushes) continue;
    const far = x.id === 'moon';
    // The harmony holds its breath as soon as the cup falls.
    if (x.id !== 'back') {
      const until = far ? x.to : x.edge + 0.02;
      put(strings(chord.slice(1, 4), until - x.from), x.from, 0.045 * bed, 0, 0.4);
      for (let k = 1; x.from + 0.525 * k < until - 0.15; k++)
        put(
          play('bass', chord[0] + (k % 2 ? 7 : 0), 0.6),
          x.from + 0.525 * k,
          0.34 * bass,
          0,
          0.12,
        );
      // Everybody goes down together, softly.
      for (let at = x.from + 0.5; at < until - 0.1; at += 1.05)
        put(thump('bdrum_muted_mf_1', { long: 0.4 }), at, 0.14, -0.2, 0.2);
    }
    // Her push: the dominoes. Six of them say the tune, the little ones between run after them.
    const at = steps(x);
    at.forEach((t, i) => {
      const m = low(RUNS[x.id][i], 70);
      put(tap(m, 0.12 + 0.05 * i), t, 0.5 + 0.04 * i, 0.05 + 0.05 * i, far ? 0.7 : 0.2);
      put(
        PLAYED[voice ?? VOICE[x.id]](RUNS[x.id][i] - 12, 0.7),
        t,
        0.24 * tune,
        -0.15,
        far ? 0.8 : 0.3,
      );
      const then = at[i + 1];
      if (then && then - t > 0.1) put(tap(m - 5, 0.08), (t + then) / 2, 0.26, 0.2, far ? 0.6 : 0.2);
    });
  }
  // On the moon nothing lands: the tune goes up with the mug and gets lost.
  all([68, 65, 61, 65], (m, i) =>
    put(PLAYED.glass(m, 1.6), by.moon.edge + 0.2 + 0.2 * i, 0.3 * 0.78 ** i, 0.3, 0.9),
  );

  // Today: two feet on tiptoe, until a hand takes her cup away.
  const walk = [41, 48, 53, 48];
  for (let k = 0; by.today.from + 0.2625 * k < DESK.grab - 0.1; k++)
    put(PLAYED.tiptoe(walk[k % 4]), by.today.from + 0.2625 * k, 0.42, -0.1, 0.12);
  all([53, 57], (m, i) => put(tap(m, 0.2), by.today.touch + 0.2 * i, 0.42, 0.15, 0.15));
  // Mine! And he is very proud of himself, for a fifth of a second.
  put(cut('jawharp', 1.27, 1.7, { speed: 0.9, high: 3500 }), DESK.grab, 0.3, 0, 0.12);
  put(tap(48, 0.5), DESK.saved, 0.5, -0.1, 0.12);
  all([60, 65], (m, i) =>
    put(PLAYED.flute(m, 0.24), DESK.saved + 0.04 + 0.1 * i, 0.24, -0.1, 0.15),
  );
  // He types: tiny dominoes.
  const letters = [48, 48, 50, 50, 52, 52, 53, 53, 55, 55, 57, 57, 59, 60];
  letters.forEach((m, i) => {
    const at = DESK.type + ((DESK.typed - DESK.type) * (i + 0.5)) / letters.length;
    put(tap(m + 5, 0.06), at, 0.34, -0.25, 0.1);
  });
  for (let i = 1; i < 6; i++)
    if (i % 4) put(play('viola', [0, 60, 64, 67][i % 4], 0.35), DESK.answer + i / 6, 0.3, 0, 0.25);
  // Into the machine: a hand over all strings.
  const glide = [41, 45, 48, 50, 53, 57, 60, 62, 65, 69, 72];
  glide.forEach((m, i) => {
    const u = (i / glide.length) ** 0.8;
    put(PLAYED.harp(m), DESK.dive + 0.08 + u * 0.5, 0.18 + 0.014 * i, u - 0.5, 0.5);
  });

  // Her hall: the widest chord of the film.
  const inside = CHORDS.inside;
  put(thump('bdrum_f_1', { from: 0, long: 1.6 }), by.inside.from, 0.4, 0, 0.3);
  inside.forEach((m, i) => {
    put(PLAYED.harp(m, 2.4), by.inside.from + 0.02 * i, 0.32, 0.12 * i - 0.24, 0.4);
  });
  put(
    strings(inside.slice(1), HALL.stamp - 0.3 - by.inside.from),
    by.inside.from,
    0.05 * bed,
    0,
    0.5,
  );
  const beat = 1.25 / 8;
  const wave = [49, 53, 56, 60, 56, 53, 56, 53];
  for (let k = 2; by.inside.from + beat * k < HALL.stamp - 0.4; k++)
    put(
      play('marimba', wave[k % 8], 0.5),
      by.inside.from + beat * k,
      0.2,
      k % 2 ? 0.35 : -0.35,
      0.35,
    );
  // A hundred machines bow, one after the other.
  for (const at of [HALL.bow + 0.125, HALL.bow + 1.375])
    tumble(put, [61, 58, 56, 53, 49], at, at + 0.3, { gain: 0.3, big: [0.1, 0.3] });
  all([56, 60, 63], (m, i) => put(PLAYED.box(m, 0.8), HALL.paper + 0.08 * i, 0.2, 0, 0.35));
  // The paw. Then the room is quiet, and a tuba says no.
  put(swell(play('growling', 37, 0.3, { fall: 0.02 })), HALL.stamp - 0.3, 0.3, 0.1, 0.2);
  put(thump('bdrum_f_1', { from: 0, long: 1.4 }), HALL.stamp, 0.6, 0.1, 0.35);
  put(tap(49, 1), HALL.stamp, 0.8, 0.1, 0.35);
  put(play('bass', 37, 1.2, { fall: 0.8 }), HALL.stamp, 0.55, 0, 0.3);
  const no = (at, voice, notes, gain, gap, wet) =>
    notes.forEach((m, i) => {
      put(PLAYED[voice](m, i ? 0.6 : 0.24), at + gap * i, gain, 0, wet);
    });
  no(HALL.stamp + 0.2, 'low', [53, 49], 0.46, 0.22, 0.3);
  no(HALL.stamp + 0.68, 'flute', [65, 61], 0.16, 0.17, 0.6);
  no(by.back.from + 0.12, 'tiptoe', [60, 55], 0.34, 0.17, 0.15);

  // He understands, and brings it back to her, step by step.
  all([65, 62, 60, 58, 55], (m, i) => {
    const at = BACK.give + ((BACK.given - BACK.give) * i) / 5;
    put(PLAYED.tiptoe(m, 0.3), at, 0.34, -0.2 + 0.08 * i, 0.15);
    put(tap(m - 5, 0.1), at, 0.24, -0.2 + 0.08 * i, 0.15);
  });
  put(tap(48, 0.4), BACK.given, 0.44, 0, 0.12);
  // The last seconds are warm: he has given in, and all is as it should be.
  put(strings([53, 57, 60], by.back.edge - BACK.look), BACK.look - 0.1, 0.05 * bed, 0, 0.4);
  all([41, 48, 45, 48], (m, i) =>
    put(play('bass', m, 0.7), BACK.look + 0.42 + 0.3 * i, 0.4, 0, 0.15),
  );
  put(play('bass', 36, 1.0), by.back.touch, 0.5, 0, 0.12);
  put(play('bass', 43, 0.5), by.back.touch + 0.525, 0.4, 0, 0.12);

  if (purr && calm) {
    // She purrs through ten thousand years. It stops only once: when somebody takes her cup.
    const still = hum(purr, DESK.grab + 0.4).slice(0, Math.round((DESK.grab + 0.02) * RATE));
    put(
      still.map((v, i, x) => v * Math.min(1, (x.length - i) / 700)),
      0,
      0.34,
      0,
      0.05,
    );
    put(hum(purr, HALL.stamp - 0.35 - by.inside.from), by.inside.from, 0.36, 0, 0.12);
    put(hum(purr, SECONDS - BACK.given), BACK.given + 0.05, 0.36, 0, 0.05);
  } else if (purr) {
    put(hum(purr, HALL.stamp - 0.3 - by.inside.from - 0.2), by.inside.from + 0.2, 0.24, 0, 0.12);
    put(hum(purr, by.back.edge - BACK.given + 0.05), BACK.given + 0.05, 0.22, 0.05, 0.08);
  }
  return mix();
}
