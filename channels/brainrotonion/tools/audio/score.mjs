// Soundtrack of film 001, computed from numbers: no recordings, no samples. The melody is our own: a small serenade in the
// manner of the 18th century. It starts in a friendly major key, falls into minor when the onion turns into a pear, and
// every beat bends it further until it is hard techno. Beats come from the same clock as the pictures.
import { execFileSync } from 'node:child_process';
import { rmSync, writeFileSync } from 'node:fs';
import { CUT, DROP, SECONDS, timeOf } from '../three/beat.js';

export const RATE = 48000;
const TAU = Math.PI * 2;
const hz = (note) => 440 * 2 ** ((note - 69) / 12);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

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
  const N = SECONDS * RATE;
  const L = new Float32Array(N);
  const R = new Float32Array(N);
  const HL = new Float32Array(N);
  const HR = new Float32Array(N);
  let seed = 11;
  const noise = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed / 2147483647) * 2 - 1;
  };
  /** Adds a sound; what rings over the end is heard at the start. */
  const add = (at, length, sound, gain, pan = 0, inHall = false) => {
    const [left, right] = inHall ? [HL, HR] : [L, R];
    const from = Math.round(at * RATE);
    const n = Math.round(length * RATE);
    const l = gain * Math.sqrt((1 - pan) / 2) * Math.SQRT2;
    const r = gain * Math.sqrt((1 + pan) / 2) * Math.SQRT2;
    for (let i = 0; i < n; i++) {
      const t = i / RATE;
      const v = sound(t) * Math.min(1, t * 400, (length - t) * 200);
      const k = (((from + i) % N) + N) % N;
      left[k] += v * l;
      right[k] += v * r;
    }
  };
  const lowpass = () => {
    let low = 0;
    let band = 0;
    return (x, cut, q) => {
      const f = 2 * Math.sin(Math.PI * Math.min(0.15, cut / RATE));
      low += f * band;
      band += f * (x - low - band / q);
      return low;
    };
  };
  const saw = (phase) => 2 * (phase - Math.floor(phase + 0.5));

  // --- instruments
  // --- the orchestra. It plays into its own hall, so it stays soft and wide while the techno is dry and hard.
  /** A plucked string: a short burst that runs round in a loop and gets duller with every round (Karplus and Strong). */
  const string = (at, note, gain, pan, ring) => {
    const f = hz(note);
    const loop = RATE / f - 0.5;
    const size = Math.ceil(loop) + 2;
    const line = new Float32Array(size);
    // Plucked with a soft finger: a dull burst, without the harmonics that have a node under the finger.
    let soft = 0;
    let softer = 0;
    const burst = Array.from({ length: Math.floor(loop) }, () => {
      soft += 0.22 * (noise() - soft);
      softer += 0.35 * (soft - softer);
      return softer;
    });
    const mean = burst.reduce((a, b) => a + b, 0) / burst.length;
    const finger = Math.round(burst.length * 0.21);
    const shape = burst.map(
      (v, i) => v - mean - 0.9 * (burst[(i - finger + burst.length) % burst.length] - mean),
    );
    const power = Math.sqrt(shape.reduce((a, b) => a + b * b, 0) / shape.length);
    const keep = 10 ** (-3 / (f * ring));
    const whole = Math.floor(loop);
    const part = loop - whole;
    let n = 0;
    let last = 0;
    const read = (back) => line[(n - back + size * 2) % size];
    add(
      at,
      Math.min(1.6, ring),
      () => {
        let x = 0;
        if (n < shape.length) x = shape[n] / power;
        else {
          const y = read(whole) * (1 - part) + read(whole + 1) * part;
          x = keep * 0.5 * (y + last);
          last = y;
        }
        line[n % size] = x;
        n++;
        return x;
      },
      gain,
      pan,
      true,
    );
  };
  /** A section never plucks at exactly the same time or pitch. */
  const pluck = (at, note, gain, pan = 0, ring = 1.3) => {
    for (const [late, off, side] of [
      [0, 0, 0],
      [0.007, 0.045, -0.18],
      [0.012, -0.05, 0.18],
    ])
      string(at + late, note + off, gain * 0.42, clamp(pan + side, -1, 1), ring);
  };
  /** Wind instrument from its overtones; the formants (loud regions) make the colour. */
  const wind = (at, length, note, gain, pan, formants, attack) => {
    const f = hz(note);
    const parts = [];
    for (let k = 1; k * f < 4200 && k <= 24; k++) {
      let level = 0;
      for (const [middle, wide, loud] of formants)
        level += loud * Math.exp(-(((k * f - middle) / wide) ** 2));
      parts.push([k, level + 0.12 / k, k * 2.4]);
    }
    const sum = Math.sqrt(parts.reduce((a, p) => a + p[1] ** 2, 0));
    add(
      at,
      length,
      (t) => {
        const swell = Math.min(1, t / attack) ** 1.5 * Math.min(1, (length - t) / 0.07);
        const sway = 0.004 * Math.min(1, t * 3) * Math.sin(TAU * 5.1 * t);
        let v = 0;
        for (const [k, level, start] of parts)
          v +=
            level * swell ** (1 + k * 0.08) * Math.sin(TAU * f * k * (t + sway / TAU / 5) + start);
        return v / sum;
      },
      gain,
      pan,
      true,
    );
  };
  const bassoon = (at, length, note, gain, pan) =>
    wind(
      at,
      length,
      note,
      gain,
      pan,
      [
        [480, 190, 1],
        [1150, 260, 0.28],
      ],
      0.035,
    );
  const flute = (at, length, note, gain, pan) =>
    wind(at, length, note, gain, pan, [[700, 420, 1]], 0.05);
  const horn = (at, length, note, gain, pan) =>
    wind(at, length, note, gain, pan, [[360, 260, 1]], 0.25);
  /** Bowed section: six players, each with an own vibrato, behind a warm filter. */
  const bowed = (at, length, note, gain, pan, bright) => {
    for (let k = 0; k < 6; k++) {
      const f = hz(note + (k - 2.5) * 0.028);
      const a = lowpass();
      const b = lowpass();
      const rate = 5 + k * 0.17;
      const depth = (0.0035 * f) / rate;
      add(
        at + k * 0.004,
        length,
        (t) => {
          const phase = f * t + k * 0.37 + (depth * Math.sin(TAU * rate * t + k)) / TAU;
          const cut = Math.min(5200, f * 2 + 500 + 1900 * bright);
          return (
            b(a(saw(phase), cut, 0.7), cut, 0.7) *
            Math.min(1, t / 0.045) *
            Math.min(1, (length - t) / 0.06)
          );
        },
        gain * 0.3,
        clamp(pan + (k - 2.5) * 0.14, -1, 1),
        true,
      );
    }
  };
  const timpani = (at, note, gain) => {
    const f = hz(note);
    const skin = lowpass();
    add(
      at,
      1.4,
      (t) =>
        (Math.sin(TAU * f * t) * Math.exp(-t * 3.2) +
          0.5 * Math.sin(TAU * f * 1.5 * t) * Math.exp(-t * 4.5) +
          0.28 * Math.sin(TAU * f * 1.98 * t) * Math.exp(-t * 6)) *
          Math.min(1, t * 250) +
        skin(noise(), 380, 0.7) * Math.exp(-t * 45),
      gain,
      0.1,
      true,
    );
  };
  /** Concert hall: eight delays that feed each other. It runs twice, so the end rings into the start. */
  const hall = () => {
    const long = [1433, 1601, 1867, 2053, 2251, 2399, 2647, 2939].map((n) => Math.round(n * 1.25));
    const lines = long.map((n) => new Float32Array(n));
    const dull = new Float32Array(8);
    const keep = long.map((n) => 10 ** ((-3 * n) / (RATE * 1.7)));
    const wet = 0.3;
    const early = Math.round(0.019 * RATE);
    for (let i = 0; i < N * 2; i++) {
      const k = i % N;
      const j = (k - early + N) % N;
      const out = lines.map((line, n) => {
        dull[n] += 0.42 * (line[i % long[n]] - dull[n]);
        return dull[n] * keep[n];
      });
      const sum = out.reduce((a, b) => a + b, 0) / 4;
      for (let n = 0; n < 8; n++)
        lines[n][i % long[n]] = (n % 2 ? HR[j] : HL[j]) * 0.5 + out[n] - sum;
      if (i < N) continue;
      // Soft at the start: the distortion of the techno must not touch the orchestra.
      const loud = 0.4 + 0.6 * clamp((k / RATE - 3.6) / 4) * (k / RATE < 28 ? 1 : 0);
      L[k] += loud * (HL[k] + wet * (out[0] + out[2] - out[4] + out[6]));
      R[k] += loud * (HR[k] + wet * (out[1] + out[3] - out[5] + out[7]));
    }
  };
  const strings = (at, length, note, gain, sour, pan) => {
    const filter = lowpass();
    const f = hz(note);
    add(
      at,
      length,
      (t) => {
        const wave =
          saw(f * t * (1 + sour * 0.01) + 0.004 * Math.sin(TAU * 5.5 * t)) +
          saw(f * 1.005 * t) +
          saw(f * t * (0.995 - sour * 0.012));
        return (
          filter(wave / 3, 900 + 2600 * sour, 1) *
          Math.min(1, t * 14) *
          Math.min(1, (length - t) * 14)
        );
      },
      gain,
      pan,
    );
  };
  const kick = (at, gain, dirt) => {
    add(
      at,
      0.34,
      (t) => {
        const phase = 47 * t + (180 / 32) * (1 - Math.exp(-t * 32));
        return (
          Math.tanh((1 + dirt * 7) * Math.sin(TAU * phase) * Math.exp(-t * 6.5)) *
          Math.min(1, (0.34 - t) * 14)
        );
      },
      gain,
    );
  };
  /** Hardcore kick: a long, broken tail that is a bass line by itself. */
  const gabber = (at, length, gain, dirt, note = 31) => {
    const filter = lowpass();
    const f = hz(note);
    add(
      at,
      length,
      (t) => {
        const phase = f * t + (330 / 38) * (1 - Math.exp(-t * 38));
        const x = Math.tanh((3 + dirt * 14) * Math.sin(TAU * phase) * Math.exp(-t * 2.6));
        const grit = Math.tanh(4 * (x + 0.35 * dirt * Math.sin(TAU * phase * 3.01)));
        return (
          filter(grit, 1500 + 5200 * dirt * Math.exp(-t * 9), 0.9) * Math.min(1, (length - t) * 30)
        );
      },
      gain,
    );
  };
  /** Rave stab of seven detuned saws that dives into the note. */
  const hoover = (at, length, note, gain, pan) => {
    const phases = [0, 0, 0, 0, 0, 0, 0];
    add(
      at,
      length,
      (t) => {
        const f = hz(note) * 2 ** ((-7 * Math.exp(-t * 22) + 0.3 * Math.sin(TAU * 7 * t)) / 12);
        let v = 0;
        for (let k = 0; k < 7; k++) {
          phases[k] += (f * (1 + (k - 3) * 0.009) * (k % 3 === 2 ? 0.5 : 1)) / RATE;
          v += saw(phases[k] + k * 0.37);
        }
        return Math.tanh(v * 0.9) * Math.min(1, (length - t) * 30);
      },
      gain,
      pan,
    );
  };
  /** Screech: square wave through a filter that whistles. */
  const screech = (at, length, note, slide, gain, pan) => {
    const filter = lowpass();
    let phase = 0;
    add(
      at,
      length,
      (t) => {
        const k = t / length;
        phase += (hz(note + slide * k) * (1 + 0.04 * Math.sin(TAU * 11 * t))) / RATE;
        const x = phase % 1 < 0.5 ? 1 : -1;
        return Math.tanh(filter(x, 700 + 4200 * Math.abs(Math.sin(TAU * 2.8 * t)), 9) * 1.6);
      },
      gain,
      pan,
    );
  };
  const hat = (at, gain, length, pan) => {
    let last = 0;
    add(
      at,
      length,
      (t) => {
        const x = noise();
        const v = x - last;
        last = x;
        return v * Math.exp((-t * 5) / length);
      },
      gain,
      pan,
    );
  };
  const clap = (at, gain) => {
    const filter = lowpass();
    add(
      at,
      0.22,
      (t) => {
        const x = noise();
        const burst = t < 0.03 ? Math.exp(-((t * 100) % 1) * 4) : Math.exp(-(t - 0.03) * 18);
        return (x - filter(x, 1100, 0.8)) * burst;
      },
      gain,
    );
  };
  const acid = (at, length, note, gain, open, dirt, pan) => {
    const filter = lowpass();
    const f = hz(note);
    add(
      at,
      length,
      (t) => {
        const x = saw(f * t) + 0.6 * saw(f * 1.008 * t) + 0.4 * saw(f * 0.5 * t);
        return (
          Math.tanh(
            filter(x * 0.5, 250 + open * (900 + 4200 * Math.exp(-t * 11)), 5) * (1 + dirt * 3),
          ) * Math.min(1, (length - t) * 40)
        );
      },
      gain,
      pan,
    );
  };
  /** Hoarse voice that slides; the choir of the onions. */
  const howl = (at, length, note, slide, gain, pan) => {
    const filter = lowpass();
    let phase = 0;
    add(
      at,
      length,
      (t) => {
        phase +=
          (hz(note) * 2 ** ((slide * t) / length / 12) * (1 + 0.02 * Math.sin(TAU * 6 * t))) / RATE;
        return (
          filter(saw(phase) + 0.2 * noise(), 700 + 500 * Math.sin(TAU * 1.7 * t), 4) *
          Math.sin((Math.PI * t) / length) ** 0.6
        );
      },
      gain,
      pan,
    );
  };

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
  hall();
  return { L, R };
}

/** Rounds off the peaks. With high peaks the mix would turn the quiet start up and the techno down, and the joke is gone. */
const DRIVE = 2.5;

export function writeScore(file) {
  const { L, R } = compose();
  let top = 0;
  for (let i = 0; i < L.length; i++) top = Math.max(top, Math.abs(L[i]), Math.abs(R[i]));
  if (!(top > 0.05 && top < 50)) throw new Error(`score is silent or broken: ${top}`);
  const pcm = new Int16Array(L.length * 2);
  for (let i = 0; i < L.length; i++) {
    pcm[i * 2] = Math.tanh((L[i] / top) * DRIVE) * 0.9 * 32767;
    pcm[i * 2 + 1] = Math.tanh((R[i] / top) * DRIVE) * 0.9 * 32767;
  }
  const raw = `${file}.pcm`;
  writeFileSync(raw, Buffer.from(pcm.buffer));
  execFileSync('ffmpeg', [
    '-loglevel',
    'error',
    '-y',
    '-f',
    's16le',
    '-ar',
    String(RATE),
    '-ac',
    '2',
    '-i',
    raw,
    '-b:a',
    '256k',
    file,
  ]);
  rmSync(raw);
}
