#!/usr/bin/env node
/**
 * The sound of a baked show, all of it computed: every click is a hit of the physics, the music follows
 * the race. Usage: sound.mjs <show>  writes build/race/<show>/sound.wav
 */
import { closeSync, openSync, readFileSync, writeSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { random } from './physics.mjs';

export const RATE = 48000;
const TAU = Math.PI * 2;
const BPM = 124;
const BEAT = 60 / BPM;

const rand = random(4242);
export const noise = () => rand() * 2 - 1;
export const shape = (seconds, make) => {
  const out = new Float32Array(Math.round(seconds * RATE));
  for (let i = 0; i < out.length; i++)
    out[i] = make(i / RATE, i) * Math.min(1, (out.length - i) / 200);
  return out;
};
export const bell = (list, decay) => (t) =>
  list.reduce(
    (s, [f, a], i) => s + a * Math.sin(TAU * f * t) * Math.exp(-t * decay * (1 + i * 0.6)),
    0,
  );

const HITS = {
  wood: [0.9, 1, 1.12].map((k) =>
    shape(0.09, (t) =>
      bell(
        [
          [620 * k, 0.6],
          [1480 * k, 0.3],
          [2700 * k, 0.12],
        ],
        70,
      )(t),
    ),
  ),
  glass: [0.92, 1, 1.1].map((k) =>
    shape(0.16, (t) =>
      bell(
        [
          [2350 * k, 0.4],
          [3900 * k, 0.25],
          [6100 * k, 0.12],
        ],
        42,
      )(t),
    ),
  ),
  metal: [0.95, 1, 1.07].map((k) =>
    shape(0.22, (t) =>
      bell(
        [
          [890 * k, 0.4],
          [1720 * k, 0.3],
          [3140 * k, 0.2],
        ],
        26,
      )(t),
    ),
  ),
  marble: [0.94, 1, 1.08].map((k) =>
    shape(0.05, (t) =>
      bell(
        [
          [3300 * k, 0.5],
          [5200 * k, 0.35],
        ],
        130,
      )(t),
    ),
  ),
  bumper: [1, 1.19, 1.335].map((k) =>
    shape(
      0.2,
      (t) =>
        Math.sin(TAU * (330 * k * t + 34 * k * (1 - Math.exp(-t * 30)))) * Math.exp(-t * 17) * 0.8,
    ),
  ),
};

export const midi = (n) => 440 * 2 ** ((n - 69) / 12);
const kick = shape(
  0.28,
  (t) => Math.sin(TAU * (48 * t + 9 * (1 - Math.exp(-t * 34)))) * Math.exp(-t * 11),
);
let low = 0;
const hat = shape(0.06, (t) => {
  const n = noise();
  low += (n - low) * 0.35;
  return (n - low) * Math.exp(-t * 75);
});
let mid = 0;
const clap = shape(0.2, (t) => {
  mid += (noise() - mid) * 0.45;
  return mid * (Math.exp(-t * 24) + (t < 0.025 ? Math.abs(Math.sin(t * 400)) : 0));
});
const bass = (f) =>
  shape(
    BEAT * 0.45,
    (t) =>
      Math.tanh(1.7 * (Math.sin(TAU * f * t) + 0.35 * Math.sin(TAU * f * 2 * t))) *
      Math.exp(-t * 5) *
      Math.min(1, t * 300),
  );
const pluck = (f) =>
  shape(
    0.34,
    (t) =>
      (Math.sin(TAU * f * t) + 0.45 * Math.sin(TAU * 2 * f * t) + 0.2 * Math.sin(TAU * 3 * f * t)) *
      Math.exp(-t * 11) *
      Math.min(1, t * 500),
  );
const pad = (notes) =>
  shape(BEAT * 4, (t) => {
    const edge = Math.min(1, t * 5, (BEAT * 4 - t) * 5);
    return (
      (edge *
        notes.reduce(
          (s, n) => s + Math.sin(TAU * midi(n) * t) + 0.6 * Math.sin(TAU * midi(n) * 1.004 * t),
          0,
        )) /
      notes.length
    );
  });

/** Four chords, two colours of melody. A bar is chosen by its number, so it never depends on chance. */
const CHORDS = [
  [57, 60, 64],
  [53, 57, 60],
  [60, 64, 67],
  [55, 59, 62],
];
const TUNES = [
  [0, null, 2, null, 1, null, 2, 3, null, 2, null, 1, 0, null, 1, null],
  [3, null, null, 2, null, null, 1, null, 2, null, null, 3, null, 4, null, null],
  [0, 1, 2, null, 3, null, 2, 1, 0, 1, 2, null, 4, null, 3, null],
];
/** A second film must not sound like the first one: other chords, other tunes. */
const MUSIC = [
  { chords: CHORDS, tunes: TUNES },
  {
    chords: [
      [62, 65, 69],
      [58, 62, 65],
      [53, 57, 60],
      [60, 64, 67],
    ],
    tunes: [
      [0, 2, null, 4, null, 3, 2, null, 0, 2, null, 4, null, 3, null, 2],
      [4, null, 3, null, 2, null, 0, null, 2, null, 3, 2, null, null, 0, null],
      [2, null, 2, 3, null, 4, null, 2, 0, null, 0, 2, null, 3, null, null],
    ],
  },
];
const cache = new Map();
const once = (key, make) => {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key);
};

export function compose(show) {
  const total = Math.ceil((show.seconds + 0.2) * RATE);
  const out = [new Float32Array(total), new Float32Array(total)];
  const put = (sample, at, gain, pan = 0) => {
    const from = Math.round(at * RATE);
    const [l, r] = [gain * Math.min(1, 1 - pan), gain * Math.min(1, 1 + pan)];
    for (let i = Math.max(0, -from); i < sample.length && from + i < total; i++) {
      out[0][from + i] += sample[i] * l;
      out[1][from + i] += sample[i] * r;
    }
  };
  const data = show.data;
  const { chords, tunes } = MUSIC[show.music ?? 0];
  for (const part of show.parts) {
    const round = show.rounds[part.round];
    const last = part.round === show.rounds.length - 1;
    const up = Math.min(3, Math.floor(part.round / 2)); // later rounds sit a little higher
    const first = round.order[0].t - part.from;
    const cut = round.order[round.keep - 1].t - part.from;
    const bars = Math.ceil(part.seconds / (BEAT * 4));
    for (let bar = 0; bar < bars; bar++) {
      const t0 = bar * BEAT * 4;
      // How full the music is: 0 only pad, 3 everything.
      let level = 1;
      if (part.kind === 'race') {
        const open = round.track.opens - part.from;
        level = t0 + BEAT < open ? 0 : t0 < first * 0.35 ? 2 : bar % 8 === 7 ? 1 : 3;
      }
      if (part.kind === 'podium') level = 3;
      if (part.kind === 'board') level = 1;
      const chord = chords[bar % 4].map((n) => n + up);
      const start = part.start + t0;
      const room = part.start + part.seconds;
      const play = (sample, at, gain, pan) => at < room - 0.02 && put(sample, at, gain, pan);
      play(
        once(`pad${chord}`, () => pad(chord)),
        start,
        0.05,
      );
      const tune = tunes[(part.round + Math.floor(bar / 4)) % 3];
      const scale = [chord[0] + 12, chord[1] + 12, chord[2] + 12, chord[0] + 24, chord[1] + 24];
      for (let s = 0; s < 16; s++) {
        const at = start + (s * BEAT) / 4;
        if (level >= 1 && s % 4 === 0 && (level > 1 || s % 8 === 0)) play(kick, at, 0.5);
        if (level >= 2 && s % 4 === 2) play(hat, at, 0.17, 0.2);
        if (level >= 3 && s % 2 === 1) play(hat, at, 0.06, -0.25);
        if (level >= 2 && s % 8 === 4) play(clap, at, 0.3);
        if (level >= 1 && s % 4 === 2)
          play(
            once(`b${chord[0]}`, () => bass(midi(chord[0] - 24))),
            at,
            0.3,
          );
        if (level >= 2 && s % 16 === 11)
          play(
            once(`b${chord[2]}`, () => bass(midi(chord[2] - 24))),
            at,
            0.24,
          );
        const note = tune[s];
        if (level >= 2 && note !== null) {
          const n = scale[note];
          const voice = once(`p${n}`, () => pluck(midi(n)));
          play(voice, at, 0.1, s % 4 < 2 ? -0.3 : 0.3);
          play(voice, at + BEAT * 0.75, 0.035, s % 4 < 2 ? 0.5 : -0.5);
        }
      }
    }
    if (part.kind === 'race') {
      for (const [t, x, y, speed, kind] of round.hits) {
        const at = t - part.from;
        if (at < 0 || at > part.seconds) continue;
        const look = data[round.at.camera + Math.min(round.count - 1, Math.round(t * 60))];
        const near = Math.max(0, 1 - Math.abs(y - look) / 17);
        if (near === 0) continue;
        const bank = HITS[kind];
        const gain = Math.min(1, (speed - 2) / 14) * near * (kind === 'bumper' ? 0.34 : 0.26);
        put(
          bank[Math.floor(rand() * 3)],
          part.start + at,
          gain,
          Math.max(-0.7, Math.min(0.7, x / 10)),
        );
      }
      for (let i = 3; i >= 0; i--) {
        const at = round.track.opens - i - part.from;
        if (at >= 0)
          put(
            shape(
              i ? 0.16 : 0.5,
              (t) => Math.sin(TAU * (i ? 660 : 1320) * t) * Math.exp(-t * (i ? 14 : 7)),
            ),
            part.start + at,
            0.32,
          );
      }
      const cheer = (at, seconds, gain) => {
        let [a, b] = [0, 0];
        put(
          shape(seconds, (t) => {
            a += (noise() - a) * 0.22;
            b += (a - b) * 0.05;
            return (
              (a - b) *
              Math.min(1, t * 6) *
              Math.exp(-t * (3 / seconds)) *
              (1 + 0.35 * Math.sin(t * 31 + Math.sin(t * 9)))
            );
          }),
          part.start + at,
          gain,
        );
      };
      cheer(first, last ? 5 : 3, last ? 0.8 : 0.45);
      if (!last && round.keep > 1) cheer(cut, 2.4, 0.5);
    }
    if (part.kind === 'board') {
      round.out.forEach((_, i) => {
        put(
          shape(0.3, (t) => Math.tanh(3 * Math.sin(TAU * (150 - 60 * t) * t)) * Math.exp(-t * 9)),
          part.start + 0.25 + i * 0.22,
          0.22,
        );
      });
      round.through.forEach((_, i) => {
        put(
          once('p84', () => pluck(midi(84))),
          part.start + 1.6 + i * 0.05,
          0.07,
        );
      });
    }
    if (part.kind === 'podium' || part.kind === 'intro') {
      let a = 0;
      put(
        shape(1.6, (t) => {
          a += (noise() - a) * 0.7;
          return (noise() - a) * Math.exp(-t * 3);
        }),
        part.start,
        0.16,
      );
    }
  }
  for (const side of out) for (let i = 0; i < side.length; i++) side[i] = Math.tanh(side[i] * 1.15);
  return out;
}

export function wav(file, [left, right]) {
  const head = Buffer.alloc(44);
  const bytes = left.length * 4;
  head.write('RIFF', 0);
  head.writeUInt32LE(36 + bytes, 4);
  head.write('WAVEfmt ', 8);
  head.writeUInt32LE(16, 16);
  head.writeUInt16LE(1, 20);
  head.writeUInt16LE(2, 22);
  head.writeUInt32LE(RATE, 24);
  head.writeUInt32LE(RATE * 4, 28);
  head.writeUInt16LE(4, 32);
  head.writeUInt16LE(16, 34);
  head.write('data', 36);
  head.writeUInt32LE(bytes, 40);
  const pcm = new Int16Array(left.length * 2);
  for (let i = 0; i < left.length; i++) {
    pcm[i * 2] = left[i] * 32000;
    pcm[i * 2 + 1] = right[i] * 32000;
  }
  const fd = openSync(file, 'w');
  writeSync(fd, head);
  writeSync(fd, Buffer.from(pcm.buffer));
  closeSync(fd);
}

export function load(id) {
  const dir = join('build', 'race', id);
  const show = JSON.parse(readFileSync(join(dir, 'show.json'), 'utf8'));
  const raw = readFileSync(join(dir, 'show.bin'));
  show.data = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length));
  return show;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const id = process.argv[2];
  const show = load(id);
  const file = join('build', 'race', id, 'sound.wav');
  wav(file, compose(show));
  console.log(`${file}, ${show.seconds.toFixed(1)} s`);
}
