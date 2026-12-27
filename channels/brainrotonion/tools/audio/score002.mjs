// Soundtrack of film 002. An own little tune for a hamster, plucked and piped in F major. The bite stops the orchestra and
// starts slow techno with the same tune in minor. From there it only goes up: faster, louder, harder, until the last picture.
import { beatOf, CUT, DROP, SECONDS, timeOf } from '../three/beat002.js';
import { band, clamp, RATE, record } from './band.mjs';
import { rave } from './rave.mjs';

/** The tune: [beat, steps above the root, length in beats]. */
const TUNE = [
  ...[
    [0, 0, 0.5],
    [0.5, 4, 0.5],
    [1, 7, 1],
    [2, 9, 0.5],
    [2.5, 7, 0.5],
    [3, 4, 1],
  ],
  ...[
    [4, 5, 0.5],
    [4.5, 9, 0.5],
    [5, 12, 1],
    [6, 11, 0.5],
    [6.5, 9, 0.5],
    [7, 7, 1],
  ],
  ...[
    [8, 12, 0.5],
    [8.5, 11, 0.5],
    [9, 9, 0.5],
    [9.5, 7, 0.5],
    [10, 5, 0.5],
    [10.5, 2, 0.5],
  ],
  ...[
    [11, 4, 1],
    [12, 7, 0.5],
    [12.5, 5, 0.5],
    [13, 4, 0.5],
    [13.5, 2, 0.5],
    [14, 0, 1.5],
  ],
];
const minor = (step) => ({ 4: 3, 9: 8, 11: 10 })[step] ?? step;
const BASS = [41, 48, 41, 48, 46, 41, 43, 48, 46, 41, 48];

export function compose() {
  const { N, L, R, pluck, bassoon, flute, horn, bowed, timpani, hall } = band(SECONDS);
  const long = (a, b) => timeOf(b) - timeOf(a);

  // --- the hamster's tune, only the orchestra
  for (const [beat, step, length] of TUNE.filter((n) => n[0] < 11)) {
    const at = timeOf(beat);
    const last = long(beat, beat + length);
    pluck(at, 77 + step, 0.34, -0.25, 0.7);
    flute(at, last * 0.85, 77 + step, 0.13, 0.25);
    if (beat >= 4) bowed(at, last, 65 + step, 0.16 + beat * 0.02, -0.3, 0.3);
  }
  BASS.forEach((note, beat) => {
    pluck(timeOf(beat), note, 0.5, 0.15);
    bassoon(timeOf(beat), 0.27, note + 12, 0.1, 0.35);
    for (const [i, step] of [12, 16, 19].entries())
      pluck(timeOf(beat + 0.5), note === 41 ? 53 + step : 51 + step, 0.13, 0.2 + i * 0.12, 0.5);
  });
  // It has seen the onion: the violins tremble higher and higher, drums underneath.
  for (let b = 7; b < 11; b += 0.25) {
    bowed(timeOf(b), long(b, b + 0.25), 65 + (b - 7) * 3, 0.1 + (b - 7) * 0.09, 0.3, 0.8);
    timpani(timeOf(b), 41, 0.05 + (b - 7) * 0.05);
  }

  // --- CHOMP: the orchestra falls down the stairs
  const desk = rave(SECONDS);
  // The film calms down after beat 72, the music does not: ten more beats at full speed.
  const LAST = 10;
  const at = (b) =>
    b <= CUT ? timeOf(b) : timeOf(CUT) + ((b - CUT) * (SECONDS - timeOf(CUT))) / LAST;
  const span = (a, b) => at(b) - at(a);
  for (const note of [41, 42, 47, 53, 54, 60, 66, 67])
    bowed(at(11), 0.9, note, 0.5, (note % 5) / 5 - 0.4, 1);
  for (const note of [41, 36, 42]) timpani(at(11), note, 0.8);
  desk.boom(at(11), 0.8, 1.4);

  /** Root of the bass and chord for each beat of the sixteen beats of the tune. */
  const CHORDS = [
    [29, [53, 56, 60, 65]],
    [34, [53, 58, 61, 65]],
    [37, [53, 56, 61, 65]],
    [36, [52, 55, 60, 64]],
  ];
  const chordOf = (n) => {
    const k = ((n % 16) + 16) % 16;
    return k >= 14 ? CHORDS[0] : CHORDS[Math.floor(k / 4)];
  };
  /** The tune from beat `first` on, for the beats a to b. */
  const sing = (a, b, first, play) => {
    for (let round = 0; first + round * 16 < b; round++)
      for (const [beat, step, length] of TUNE) {
        const when = first + round * 16 + beat;
        if (when >= a && when < b) play(when, minor(step), Math.min(length, b - when), beat);
      }
  };
  /** Kick on the beat, bass between the kicks. */
  const drive = (a, b, first, { up = 0, dirt = 0.6, gain = 1, open = 0.5, roll = true } = {}) => {
    for (let n = a; n < b; n++) {
      const root = chordOf(n - first)[0] + up;
      const step = span(n, n + 1);
      desk.kick(at(n), step * 0.8, root, gain, dirt);
      desk.bass(at(n + 0.5), step * 0.27, root + 12, 0.62 * gain, open);
      if (!roll) continue;
      desk.bass(at(n + 0.25), step * 0.2, root, 0.34 * gain, open * 0.6);
      desk.bass(at(n + 0.75), step * 0.2, root + 12, 0.44 * gain, open * 0.8);
    }
  };
  const hats = (a, b, loud) => {
    for (let n = a; n < b; n++) {
      desk.hat(at(n + 0.5), span(n, n + 0.42), 0.55 * loud);
      for (const q of [0.25, 0.75]) desk.hat(at(n + q), 0.03, 0.22 * loud, -0.3);
    }
  };
  const claps = (a, b, loud) => {
    for (let n = a; n < b; n++) if (n % 2) desk.clap(at(n), loud);
  };

  const line = (a, b, first, up = 0) => {
    const RIFF = [0, 12, 0, 3, 0, 0, 10, 12, 0, 12, 1, 0, 15, 0, 12, 10];
    const steps = [];
    for (let k = 0; k < (b - a) * 4; k++) {
      const when = a + k / 4;
      const n = k % 16;
      steps.push([
        at(when),
        span(when, when + 0.22),
        chordOf(when - first)[0] + 12 + up + RIFF[n],
        n % 3 === 0 ? 1 : 0,
        n % 5 === 3,
      ]);
    }
    return steps;
  };
  // --- slow techno: the chomp is the first kick. Every two beats something joins in.
  for (let n = 11; n < 18; n++) {
    const k = (n - 11) / 7;
    desk.kick(at(n), 0.4, 29, 0.86 + 0.1 * k, 0.3 + 0.25 * k);
    for (const [q, step, loud] of [
      [0.25, 0, 0.3],
      [0.5, 12, 0.6],
      [0.75, 0, 0.42],
    ])
      desk.bass(at(n + q), 0.12, chordOf(n)[0] + step, loud, 0.35 + 0.3 * k);
    if (n >= 12) desk.hat(at(n + 0.5), 0.16, 0.45 + 0.15 * k);
    if (n >= 13) for (const q of [0.25, 0.75]) desk.hat(at(n + q), 0.03, 0.2, -0.3);
  }
  claps(12, 18, 0.5);
  desk.crash(at(11), 0.45);
  for (const [b, step] of [
    [11.75, 0],
    [12.5, 0],
    [13.75, 3],
    [14.5, 0],
    [15.75, 5],
    [16.5, 3],
    [17.25, 6],
  ])
    desk.stab(at(b), 53 + step, 0.36 + 0.03 * (b - 11), { cut: 1800 + 350 * (b - 11) });
  sing(12, 18, 0, (b, step, length) =>
    desk.lead(at(b), span(b, b + length * 0.8), 65 + step, 0.12 + 0.02 * (b - 12), {
      bright: 0.15 + 0.08 * (b - 12),
    }),
  );
  desk.acid(line(13, 18, 0), 0.26, (t) => 0.05 + 0.5 * clamp((t - at(13)) / span(13, 18)));
  desk.riser(at(15), span(15, 17.95), 0.35);
  for (let b = 17; b < 17.9; b += 0.25) desk.snare(at(b), 0.25 + 0.2 * (b - 17), (b - 17) * 4);

  // --- HONION: a floor harder
  desk.crash(at(18), 0.45);
  drive(18, 24, 16, { gain: 0.95, dirt: 0.55, open: 0.45 });
  hats(18, 24, 0.8);
  claps(18, 24, 0.5);
  desk.acid(line(18, 24, 16), 0.26, 0.5);
  for (const [b, note] of [
    [18, 53],
    [18.75, 53],
    [19.5, 56],
  ])
    desk.stab(at(b), note, 0.55);

  // --- the horse: brave horns, hooves in the drums
  for (const [beat, step, length] of [
    [20, 0, 0.75],
    [20.75, 0, 0.25],
    [21, 7, 1],
    [22, 12, 0.75],
    [22.75, 10, 0.25],
    [23, 7, 1],
  ]) {
    for (const [low, side] of [
      [53, -0.2],
      [57, 0.25],
      [60, 0.4],
    ])
      horn(at(beat), span(beat, beat + length) + 0.12, low + step, 0.34, side);
    bowed(at(beat), span(beat, beat + length), 65 + step, 0.4, -0.3, 0.8);
  }
  // --- the second bite and the way up: chords that open, a roll that gets faster, then nothing
  drive(24, 30, 16, { gain: 0.97, dirt: 0.62, open: 0.55 });
  hats(24, 30, 0.9);
  claps(24, 30, 0.55);
  desk.acid(line(24, 31, 16), 0.32, (t) => 0.15 + 0.85 * clamp((t - at(24)) / span(24, 31)));
  desk.boom(at(25.2), 0.7);
  desk.crash(at(25.2), 0.4);
  for (const b of [25.5, 27.5, 27.75, 29.5, 29.75])
    desk.kick(at(b), span(b, b + 0.24), 29, 0.7, 0.6);
  for (let b = 26; b < 31; b += 0.5) {
    const k = (b - 26) / 5;
    desk.wall(at(b), span(b, b + 0.42), chordOf(Math.floor(b) - 16)[1], 0.35 + 0.3 * k, {
      cut: 500 * 14 ** k,
    });
  }
  sing(28, 31, 16, (b, step, length) =>
    desk.lead(at(b), span(b, b + length * 0.9), 65 + step, 0.12 + 0.06 * (b - 28), {
      bright: 0.3 + 0.2 * (b - 28),
    }),
  );
  for (let b = 26; b < 31; b += b < 28 ? 0.5 : b < 30 ? 0.25 : 0.125)
    desk.snare(at(b), 0.16 + 0.07 * (b - 26), (b - 26) * 1.6);
  for (let b = 30; b < 31; b += 0.25)
    desk.kick(at(b), span(b, b + 0.24), 29 + (b - 30) * 8, 0.85, 0.7);
  desk.riser(at(26), span(26, 31.2), 0.6);
  desk.fall(at(31), span(31, 31.9), 84, 0.2);

  // --- the drop: kick, bass and the hamster's tune
  for (const b of [DROP, 40, 48, 56, 60, 64, 68])
    desk.crash(at(b), b === DROP || b === 60 ? 0.6 : 0.4);
  desk.boom(at(DROP), 0.7);
  drive(DROP, 40, DROP, { dirt: 0.68 });
  drive(40, 47, DROP, { dirt: 0.76, open: 0.65 });
  drive(48, 55, DROP, { dirt: 0.84, open: 0.8 });
  hats(DROP, 47, 0.9);
  hats(48, 55, 1);
  claps(DROP, 55, 0.6);
  sing(DROP, 47, DROP, (b, step, length) =>
    desk.lead(at(b), span(b, b + length * 0.92), 77 + step, 0.4, { slide: -2 }),
  );
  // Chords answer between the kicks.
  for (let b = DROP; b < 47; b++) {
    const [, notes] = chordOf(b - DROP);
    desk.wall(at(b + 0.5), span(b, b + 0.42), notes, 0.42, { cut: 5200, decay: 3 });
    if (b >= 40) desk.wall(at(b + 0.25), span(b, b + 0.2), notes, 0.22, { cut: 3400, decay: 4 });
  }
  desk.acid(line(40, 47, DROP), 0.22, 0.55);
  // One beat without ground under the feet, then stabs and acid.
  for (const q of [0, 0.25, 0.5, 0.75]) desk.snare(at(47 + q), 0.4 + 0.2 * q, q * 6);
  desk.stab(at(47), 52, 0.55, { length: 0.3 });
  desk.acid(line(48, 55, DROP), 0.42, (t) => 0.6 + 0.4 * clamp((t - at(48)) / span(48, 55)));
  for (let b = 48; b < 55; b += 4)
    for (const [q, step] of [
      [0, 0],
      [0.75, 0],
      [1.5, 3],
      [2.25, 0],
      [2.75, 5],
      [3.5, 6],
    ])
      if (b + q < 55) desk.stab(at(b + q), 53 + step, 0.55, { pan: q % 1 ? 0.3 : -0.3, cut: 4600 });
  for (const b of [51.5, 53.5, 54.5, 54.75]) desk.kick(at(b), span(b, b + 0.24), 34, 0.8, 1);
  // --- swallowed: no rest in the throat, the kick runs on, twice as fast, and the acid opens
  desk.fall(at(55), span(55, 56), 72, 0.35);
  for (let q = 0; q < 4; q++) desk.kick(at(55 + q / 4), span(55, 55.24), 29 + q * 2, 0.9, 0.9);
  drive(56, 59, 48, { dirt: 0.88, open: 0.9 });
  for (let b = 56; b < 59; b++) desk.kick(at(b + 0.5), span(b, b + 0.4), 29, 0.62, 0.9);
  hats(56, 60, 1);
  claps(56, 60, 0.6);
  desk.acid(line(56, 60, 48), 0.46, (t) => 0.55 + 0.45 * clamp((t - at(56)) / span(56, 60)));
  for (let b = 56; b < 60; b++)
    for (const q of [0.25, 0.75])
      desk.wall(at(b + q), span(b, b + 0.24), chordOf(b - 48)[1], 0.3 + 0.06 * (b - 56), {
        cut: 1500 * 1.5 ** (b - 56),
      });
  for (let q = 0; q < 4; q++) desk.kick(at(59 + q / 4), span(59, 59.24), 29 + q, 0.9, 0.95);
  for (let b = 58; b < 59.95; b += b < 59 ? 0.25 : 0.125)
    desk.snare(at(b), 0.3 + 0.14 * (b - 58), (b - 58) * 5);
  desk.riser(at(56.5), span(56.5, 59.9), 0.7);

  // --- space: the second drop, two steps higher, with everything there is
  const UP = 2;
  desk.boom(at(60), 0.8);
  drive(60, 70, 60, { up: UP, dirt: 0.92, open: 0.9 });
  hats(60, 70, 1.1);
  claps(60, 70, 0.65);
  sing(60, 70, 60, (b, step, length) => {
    const long = span(b, b + length * 0.92);
    desk.lead(at(b), long, 77 + UP + step, 0.42, { slide: -3 });
    desk.lead(at(b), long, 89 + UP + step, 0.15, { bright: 0.7, room: 0.5 });
    desk.lead(at(b), long, 65 + UP + step, 0.2, { bright: 0.6 });
  });
  for (let b = 60; b < 70; b++) {
    const notes = chordOf(b - 60)[1].map((n) => n + UP);
    for (const [q, loud] of [
      [0.25, 0.26],
      [0.5, 0.5],
      [0.75, 0.32],
    ])
      desk.wall(at(b + q), span(b, b + 0.22), notes, loud, { cut: 7000, decay: 3 });
  }
  desk.acid(line(64, 70, 60, UP), 0.28, 0.8);
  for (const b of [61.5, 63.5, 63.75, 64.5, 65.5, 66.5, 67.5, 67.75, 68.5, 69.5, 69.75])
    desk.kick(at(b), span(b, b + 0.24), 36, 0.85, 1);
  // The last two beats: kicks that run faster than anybody can dance, and up.
  for (let k = 0; k < 12; k++) {
    const b = 70 + 2 * (k / 12) ** 0.8;
    const next = 70 + 2 * ((k + 1) / 12) ** 0.8;
    desk.kick(at(b), span(b, next), 31 + k * 0.4, 0.95, 1);
  }
  desk.riser(at(68), span(68, CUT), 0.7);

  // --- the hamster is back and everything is peaceful. The music has not noticed: the hardest ten beats of all
  const TOP = 5;
  const END = CUT + LAST;
  desk.boom(at(CUT), 0.8);
  for (const b of [CUT, CUT + 4, CUT + 8]) desk.crash(at(b), 0.55);
  drive(CUT, END, CUT, { up: TOP, dirt: 1, open: 1 });
  for (let b = CUT; b < END; b++) {
    desk.kick(at(b + 0.5), span(b, b + 0.24), 34, 0.72, 1);
    if (b % 2) desk.kick(at(b + 0.75), span(b, b + 0.24), 36, 0.8, 1);
    const notes = chordOf(b - CUT)[1].map((n) => n + TOP);
    for (const [q, loud] of [
      [0.25, 0.32],
      [0.5, 0.52],
      [0.75, 0.38],
    ])
      desk.wall(at(b + q), span(b, b + 0.23), notes, loud, { cut: 8500, decay: 2.5 });
  }
  hats(CUT, END, 1.2);
  for (let b = CUT; b < END; b++) desk.clap(at(b), b % 2 ? 0.7 : 0.35);
  sing(CUT, END, CUT, (b, step, length) => {
    const lasts = span(b, b + length * 0.92);
    desk.lead(at(b), lasts, 77 + TOP + step, 0.44, { slide: -4 });
    desk.lead(at(b), lasts, 65 + TOP + step, 0.26, { bright: 0.8 });
  });
  desk.acid(line(CUT, END, CUT, TOP), 0.36, 1);
  for (let q = 0; q < 8; q++) {
    const b = END - 1 + q / 8;
    desk.snare(at(b), 0.35 + 0.06 * q, q * 1.5);
    desk.kick(at(b), span(b, b + 0.12), 34 + q, 0.9, 1);
  }

  const wall = desk.mix({ beat: span(40, 41) });
  // One long way up: every part is a little louder than the one before. The last picture cuts it off.
  const stop = N - 0.02 * RATE;
  const STEPS = [
    [11, 0.48],
    [18, 0.57],
    [24, 0.66],
    [31.9, 0.74],
    [32, 0.88],
    [47, 0.93],
    [60, 0.97],
    [CUT, 1],
    [99, 1],
  ];
  for (let i = 0; i < N; i++) {
    const gone = i < stop ? 1 : (N - i) / (N - stop);
    const b = beatOf(i / RATE);
    const n = Math.max(
      1,
      STEPS.findIndex(([x]) => x > b),
    );
    const [[x0, y0], [x1, y1]] = [STEPS[n - 1], STEPS[n]];
    const held = y0 + (y1 - y0) * clamp((b - x0) / (x1 - x0));
    L[i] = Math.tanh(1.5 * wall.L[i] * gone) * held;
    R[i] = Math.tanh(1.5 * wall.R[i] * gone) * held;
  }
  // Soft before the bite: the torn techno must not touch the orchestra.
  hall((t) => (t < 5.45 ? 0.6 : 0.6 - 0.12 * clamp((t - 5.45) / 0.1)));
  // Above 11 LU of loudness range the build squashes the drop and misses its target; this gives 10.
  for (let i = 0; i < N; i++) {
    const t = i / RATE;
    const lift = 1 + 0.4 * (1 - clamp((t - 5.2) / 0.25));
    L[i] *= lift;
    R[i] *= lift;
  }
  return { L, R };
}

export const writeScore = (file) => record(file, compose(), 1.1);
