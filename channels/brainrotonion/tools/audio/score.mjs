// Soundtrack of film 001, computed from numbers: no recordings, no samples. The melody is our own: a small serenade in the
// manner of the 18th century. It starts in a friendly major key, falls into minor when the onion turns into a pear, and
// every beat bends it further until it is hard techno. Beats come from the same clock as the pictures.
import { CUT, DROP, SECONDS, timeOf } from '../three/beat.js';
import { band, clamp, RATE, record } from './band.mjs';

/** The serenade, 16 beats: [beat, steps above the root, length in beats]. */
const SERENADE = [
  ...[
    [0, 12, 1],
    [1, 7, 0.5],
    [1.5, 4, 0.5],
    [2, 7, 1],
    [3, 5, 0.5],
    [3.5, 4, 0.5],
  ],
  ...[
    [4, 2, 1],
    [5, 5, 0.5],
    [5.5, 7, 0.5],
    [6, 5, 1],
    [7, 4, 0.5],
    [7.5, 2, 0.5],
  ],
  ...[
    [8, 4, 0.5],
    [8.5, 7, 0.5],
    [9, 12, 1],
    [10, 9, 0.5],
    [10.5, 12, 0.5],
    [11, 9, 1],
  ],
  ...[
    [12, 7, 0.5],
    [12.5, 11, 0.5],
    [13, 14, 0.5],
    [13.5, 11, 0.5],
    [14, 12, 1.5],
  ],
];
/** The same tune in minor, and long notes hammer twice: this is what the techno plays. */
export const phrase = SERENADE.flatMap(([beat, step, length]) => {
  const note = { 4: 3, 9: 8 }[step] ?? step;
  return length < 1
    ? [[beat, note, 0.46]]
    : [
        [beat, note, 0.46],
        [beat + 0.5, note, 0.46],
      ];
});
/** Chord under a beat of the tune, as steps above the root. */
const chordAt = (beat, minor) => {
  if (beat >= 14 || beat < 4 || (beat >= 8 && beat < 10)) return minor ? [0, 3, 7] : [0, 4, 7];
  if (beat >= 10 && beat < 12) return minor ? [0, 5, 8] : [0, 5, 9];
  return [-1, 5, 7];
};

export function compose() {
  const {
    N,
    L,
    R,
    noise,
    add,
    lowpass,
    pluck,
    bassoon,
    flute,
    horn,
    bowed,
    timpani,
    hall,
    strings,
    kick,
    gabber,
    hoover,
    screech,
    hat,
    clap,
    acid,
    howl,
  } = band(SECONDS);

  // --- the serenade, only for the orchestra: flute and plucked violins, a walking bass, chords after the beat
  for (const [beat, step, length] of SERENADE) {
    const at = timeOf(beat);
    const long = timeOf(beat + length) - at;
    const note = 71 + step;
    flute(at, long * (length < 1 ? 0.86 : 0.94), note, 0.24, 0.2);
    pluck(at, note, 0.26, -0.3, 0.8);
    // The violins join for the answer.
    if (beat >= 8) bowed(at, long, note - 12, 0.3 + (beat - 8) * 0.02, -0.35, 0.35);
  }
  for (const [beat, note] of [
    ...[
      [0, 47],
      [1, 54],
      [2, 51],
      [3, 47],
      [4, 42],
      [5, 49],
      [6, 46],
      [7, 42],
    ],
    ...[
      [8, 47],
      [9, 51],
      [10, 52],
      [11, 49],
      [12, 42],
      [13, 46],
    ],
  ]) {
    pluck(timeOf(beat), note, 0.5, 0.15);
    bassoon(timeOf(beat), (timeOf(beat + 1) - timeOf(beat)) * 0.55, note, 0.1, 0.35);
  }
  for (let beat = 0; beat < 13; beat++)
    for (const [i, step] of chordAt(beat, false).entries())
      pluck(timeOf(beat + 0.5), 59 + step, 0.15, 0.2 + i * 0.15, 0.6);

  // --- phrases 1 to 3: kicks join the end of the serenade, then the tune turns to minor and gets worse
  for (let round = 0; round < 3; round++) {
    for (const [beat, step, length] of round ? phrase : []) {
      const b = round * 16 + beat;
      const at = timeOf(b);
      const long = timeOf(b + length) - at;
      const wrong = clamp((b - 14) / 34);
      const note = [47, 54, 59][round] + step;
      pluck(at, note, 0.5, -0.25);
      pluck(at, note + 12, 0.36, 0.35, 0.7);
      bowed(at, long, note + 12, 0.36 + 0.25 * wrong, -0.3, 0.4 + wrong);
      strings(at, long, note + 12, 0.05 + 0.3 * wrong ** 2, wrong ** 2, 0.2);
      if (round === 2) {
        bowed(at, long, note + (step > 7 ? 12 : 24), 0.4, 0.4, 1);
        acid(at, long * 0.9, note - 12, 0.05 + (0.3 * beat) / 16, beat / 22, beat / 16, 0.1);
      }
    }
    for (let beat = 0; beat < 16; beat++) {
      const b = round * 16 + beat;
      const root = (round === 1 ? 42 : 35) + (beat % 2 ? 7 : 0);
      if (b >= 8 && b < 47) {
        // Short chords after the beat.
        if (round)
          for (const [i, step] of chordAt(beat, true).entries())
            pluck(timeOf(b + 0.5), (round === 1 ? 54 : 59) + step, 0.17, 0.2 + i * 0.15, 0.6);
        timpani(
          timeOf(b),
          round ? (root < 40 ? root + 12 : root) : chordAt(beat, false)[0] === -1 ? 42 : 47,
          0.14 + b * 0.006,
        );
        const long = timeOf(b + 1) - timeOf(b);
        if (b < 12) kick(timeOf(b), 0.3 + (b - 8) * 0.06, (b - 8) / 10);
        else
          gabber(
            timeOf(b),
            long * 0.8,
            b < 16 ? 0.5 : b < 32 || b >= 40 ? 0.62 : 0.5,
            clamp((b - 11) / 28),
            root - 4,
          );
        // Onion becomes pear: a first drop: stabs between the kicks.
        if (b >= 13 && b < 30) {
          hoover(
            timeOf(b + 0.5),
            long * 0.4,
            root + 24 + (b % 4 === 3 ? 1 : 0),
            0.2,
            b % 2 ? 0.4 : -0.4,
          );
          if (b % 4 === 3) kick(timeOf(b + 0.75), 0.5, 1.5);
        }
        // Falling: the kick stumbles over itself.
        if (b >= 30) kick(timeOf(b + (b % 2 ? 0.5 : 0.75)), 0.55, 2);
        if (b >= 44) for (const k of [0.25, 0.5, 0.75]) kick(timeOf(b + k), 0.5, 2);
      }
      if (b >= 13 && b < 47) {
        // Off-beat bass and claps: the old melody is still on top of it.
        const step = timeOf(b + 1) - timeOf(b);
        for (const k of [1, 2, 3])
          acid(
            timeOf(b) + (step * k) / 4,
            step * 0.22,
            root - 1 * (beat % 2 ? 7 : 0),
            0.3,
            0.12,
            0.8,
            0,
          );
        if (b % 2) clap(timeOf(b), 0.26);
      }
      if (b >= 14 && b < 47) hat(timeOf(b + 0.5), 0.12 + (b - 14) * 0.003, 0.1, 0.2);
    }
  }
  // Falling, then the build-up: rolls get twice as fast, noise and voices rise, one beat of nothing.
  howl(timeOf(28), timeOf(38) - timeOf(28), 78, -26, 0.22, 0.3);
  howl(timeOf(31), timeOf(38) - timeOf(31), 71, -24, 0.24, -0.5);
  for (let b = 40; b < 47; b += b < 44 ? 0.5 : 0.25) clap(timeOf(b), 0.1 + (b - 40) * 0.045);
  {
    const filter = lowpass();
    const from = timeOf(40);
    const long = timeOf(47) - from;
    add(
      from,
      long,
      (t) => filter(noise(), 300 + 6500 * (t / long) ** 2, 3) * (t / long) ** 1.5,
      0.3,
    );
    howl(from, long, 47, 24, 0.24, 0);
  }

  // --- the drop: hard techno with the same melody, a half tone higher every eight beats
  for (let b = DROP; b < CUT; b++) {
    const at = timeOf(b);
    const step = timeOf(b + 1) - at;
    const mad = (b - DROP) / (CUT - DROP);
    const up = Math.floor((b - DROP) / 8);
    gabber(at, step * 0.92, 1.15, 0.6 + 0.9 * mad, 31 + up);
    if (b % 4 !== 1)
      hoover(at + step / 2, step * 0.42, 59 + up + [0, 0, 3, 1][b % 4], 0.3, b % 2 ? 0.45 : -0.45);
    if (b >= 52 && b % 4 === 3)
      screech(at, step * 0.95, 71 + up, b % 8 === 7 ? 12 : -12, 0.26, 0.2);
    // Snare storm: sixteenths that grow over every four beats.
    if (b >= 56) for (const k of [0.25, 0.5, 0.75]) clap(at + step * k, 0.08 + 0.09 * (b % 4));
    if (b >= 52) kick(at + step * 0.75, 0.7, 2.4);
    if (b >= 60 && b < 64) kick(at + step / 2, 0.75, 2.4);
    // In the mouth of the onion the kick rolls, twice and then four times as fast.
    if (b >= 64 && b < 70) for (const k of [0.25, 0.5]) kick(at + step * k, 0.85, 3);
    if (b >= 68 && b < 70)
      for (let k = 1; k < 8; k += 2)
        gabber(at + (step * k) / 8, step / 9, 0.8, 1.5, 31 + (b - 68) * 12 + k);
    // A siren that screams on every second beat.
    if (b >= 52 && b % 2 === 0)
      acid(
        at + step / 2,
        step * 1.3,
        83 + up + (b % 8 === 0 ? 3 : 0),
        0.13,
        0.5 + 0.5 * mad,
        2.5,
        b % 4 ? 0.6 : -0.6,
      );
    for (const k of [1, 2, 3])
      acid(at + (step * k) / 4, step * 0.22, 35 + up, 0.36, 0.12 + 0.12 * mad, 1, 0);
    hat(at + step / 2, 0.26, 0.13, 0.15);
    for (let k = 0; k < 4; k++) hat(at + (step * k) / 4, 0.09, 0.035, k % 2 ? 0.5 : -0.5);
    if (b % 2) clap(at, 0.45);
    for (const [beat, note, length] of phrase) {
      const own = beat - ((b - DROP) % 16);
      if (own < 0 || own >= 1) continue;
      const from = at + own * step;
      acid(from, length * step * 0.9, 59 + up + note, 0.27, 0.3 + 0.7 * mad, 0.4 + 0.6 * mad, -0.2);
      strings(from, length * step, 71 + up + note + 0.4 * mad * Math.sin(b * 3), 0.24, 1, 0.35);
      if (mad > 0.4) acid(from + step / 4, step * 0.2, 71 + up + note, 0.14, 1, 1, 0.6);
    }
  }
  for (const b of [52, 60]) howl(timeOf(b), 1.4, 66, 12, 0.24, b === 52 ? -0.5 : 0.5);
  howl(timeOf(62), timeOf(66) - timeOf(62), 54, 19, 0.3, 0);
  howl(timeOf(66), timeOf(70) - timeOf(66), 42, 36, 0.42, 0);

  // The music gets duller under the kick, as if everything ducked for it.
  for (let b = DROP; b < CUT; b++) {
    const from = Math.round(timeOf(b) * RATE);
    const n = Math.round((timeOf(b + 1) - timeOf(b)) * RATE);
    for (let i = 0; i < n && from + i < N; i++) {
      L[from + i] = Math.tanh(L[from + i] * 1.7);
      R[from + i] = Math.tanh(R[from + i] * 1.7);
    }
  }
  // The record hangs: short pieces repeat before the faces, and faster in the last mouth.
  for (const [from, to, parts] of [
    [62, 63, 4],
    [65, 66, 8],
    [69, 70, 8],
  ]) {
    const start = Math.round(timeOf(from) * RATE);
    const n = Math.round(((timeOf(to) - timeOf(from)) * RATE) / parts);
    for (let i = n; i < n * parts; i++) {
      const edge = Math.min(1, (i % n) / 60, (n - (i % n)) / 60);
      L[start + i] = L[start + (i % n)] * edge;
      R[start + i] = R[start + (i % n)] * edge;
    }
  }
  // Out of the door: the techno goes dull behind them, then the hall of the first beat.
  const fl = lowpass();
  const fr = lowpass();
  const leave = timeOf(70) * RATE;
  const end = timeOf(CUT) * RATE;
  for (let i = Math.round(leave); i < N; i++) {
    const k = clamp((i - leave) / (end - leave));
    const cut = 7000 * (1 - k) ** 2 + 170;
    const gone = i > end ? Math.exp(-(i - end) / (0.09 * RATE)) : 1;
    L[i] = fl(L[i], cut, 0.8) * gone;
    R[i] = fr(R[i], cut, 0.8) * gone;
  }
  // The loudest beat before the drop is over; a pickup leads into the first note of the next round.
  for (const [at, note] of [
    [-1, 66],
    [-0.5, 70],
  ])
    pluck(timeOf(at), note, 0.4, 0);
  // Somebody holds a note all the time, very softly.
  horn(timeOf(-1.5), timeOf(10) - timeOf(-1.5), 54, 0.07, 0.4);
  // Soft at the start: the distortion of the techno must not touch the orchestra.
  hall((t) => 0.4 + 0.6 * clamp((t - 3.6) / 4) * (t < 28 ? 1 : 0));
  return { L, R };
}

export const writeScore = (file) => record(file, compose());
