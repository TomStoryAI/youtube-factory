#!/usr/bin/env node
// Makes the channel's own music and marble sounds from plain maths (no licences needed).
// Usage: node tools/audio/synth.mjs <episode folder>
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const RATE = 48_000;
/** One marble every half second (tools/blender/marbles.py) is 120 beats a minute. */
const BEAT = 0.5;
const note = (n) => 440 * 2 ** ((n - 69) / 12);

function tone(buffer, at, frequency, gain, decay, partials) {
  const start = Math.round(at * RATE);
  const length = Math.min(buffer.length, Math.round(decay * 7 * RATE));
  for (let i = 0; i < length; i++) {
    const t = i / RATE;
    let v = 0;
    for (const [ratio, level, speed] of partials) {
      v += level * Math.sin(2 * Math.PI * frequency * ratio * t) * Math.exp((-t * speed) / decay);
    }
    // Notes ring over the end into the beginning, so the loop has no gap.
    buffer[(start + i) % buffer.length] += v * gain * Math.min(1, t * 700);
  }
}
const MARIMBA = [
  [1, 1, 1],
  [3.93, 0.28, 4],
  [9.2, 0.08, 10],
];
const GLASS = [
  [1, 1, 1],
  [2.76, 0.6, 1.6],
  [5.4, 0.35, 2.6],
];
const BASS = [
  [1, 1, 1],
  [2, 0.35, 1.8],
];

function music() {
  const bars = 8;
  const buffer = new Float64Array(Math.round(bars * 4 * BEAT * RATE));
  const chords = [
    [60, 64, 67, 71],
    [57, 60, 64, 67],
    [53, 57, 60, 64],
    [55, 59, 62, 67],
  ];
  const pattern = [0, 2, 1, 3, 2, 1, 3, 2];
  for (let bar = 0; bar < bars; bar++) {
    const chord = chords[bar % 4];
    const at = bar * 4 * BEAT;
    pattern.forEach((step, i) => {
      const lift = bar >= 4 && i % 4 === 3 ? 12 : 0;
      tone(
        buffer,
        at + (i * BEAT) / 2,
        note(chord[step] + 12 + lift),
        i % 2 ? 0.16 : 0.24,
        0.16,
        MARIMBA,
      );
    });
    for (const beat of [0, 1.5, 2])
      tone(buffer, at + beat * BEAT, note(chord[0] - 24), 0.42, 0.24, BASS);
    // A marble lands on every beat.
    for (let beat = 0; beat < 4; beat++)
      tone(buffer, at + beat * BEAT, 2350 + 180 * (beat % 2), 0.05, 0.02, GLASS);
  }
  return buffer;
}

function effect(length, play) {
  const buffer = new Float64Array(Math.round(length * RATE));
  play(buffer);
  return buffer;
}

const EFFECTS = {
  'marble-clack': effect(0.35, (b) => {
    tone(b, 0, 2100, 0.7, 0.018, GLASS);
    tone(b, 0.09, 2480, 0.35, 0.014, GLASS);
    tone(b, 0.15, 2700, 0.18, 0.012, GLASS);
  }),
  'marble-tiny': effect(0.7, (b) => {
    [0, 0.2, 0.34, 0.43, 0.49].forEach((at, i) => {
      tone(b, at, 3300 + i * 60, 0.6 * 0.6 ** i, 0.016, GLASS);
    });
  }),
  'block-thud': effect(0.6, (b) => {
    tone(b, 0, 58, 0.95, 0.09, BASS);
    tone(b, 0, 190, 0.35, 0.03, MARIMBA);
  }),
  'check-run': effect(1.9, (b) => {
    for (let i = 0; i < 22; i++) tone(b, i * 0.08, note(76 + (i % 11)), 0.24, 0.03, MARIMBA);
  }),
  'perfect-chord': effect(1.1, (b) => {
    [72, 76, 79, 84].forEach((n, i) => {
      tone(b, i * 0.05, note(n), 0.32, 0.17, MARIMBA);
    });
  }),
  'dead-button': effect(1.1, (b) => {
    for (const at of [0, 0.72]) {
      tone(b, at, 150, 0.6, 0.035, MARIMBA);
      tone(b, at + 0.09, 118, 0.6, 0.05, MARIMBA);
    }
  }),
  'wake-up': effect(1.1, (b) => {
    [60, 64, 67, 71, 72, 76, 79, 84].forEach((n, i) => {
      tone(b, i * 0.075, note(n), 0.3, 0.11, MARIMBA);
    });
  }),
};

function write(buffer, file) {
  let top = 0;
  for (const v of buffer) top = Math.max(top, Math.abs(v));
  const pcm = Buffer.alloc(buffer.length * 2);
  buffer.forEach((v, i) => {
    pcm.writeInt16LE(Math.round((v / top) * 0.7 * 32767), i * 2);
  });
  const raw = `${file}.raw`;
  writeFileSync(raw, pcm);
  const input = ['-f', 's16le', '-ar', String(RATE), '-ac', '1', '-i', raw];
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', ...input, '-ac', '2', '-b:a', '192k', file]);
  rmSync(raw);
}

const audio = join(resolve(process.argv[2]), 'work', 'audio');
mkdirSync(join(audio, 'sfx'), { recursive: true });
mkdirSync(join(audio, 'music'), { recursive: true });
const loop = music();
// Three rounds: longer than any Short, so the mix never runs out of music.
const long = new Float64Array(loop.length * 3);
for (let i = 0; i < 3; i++) long.set(loop, i * loop.length);
write(long, join(audio, 'music', 'marble-marimba.mp3'));
for (const [name, buffer] of Object.entries(EFFECTS))
  write(buffer, join(audio, 'sfx', `${name}.mp3`));
console.log(`wrote 1 music loop and ${Object.keys(EFFECTS).length} sounds to ${audio}`);
