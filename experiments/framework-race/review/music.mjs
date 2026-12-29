// Soft music for the review cut, from plain maths like the channel's own tool. Usage: node review/music.mjs
import { writeFileSync } from 'node:fs';
import { BAR, SHOTS, TOTAL } from './cut.ts';

const RATE = 48000;
const left = new Float64Array(Math.round(TOTAL * RATE));
const right = new Float64Array(left.length);
const hz = (n) => 440 * 2 ** ((n - 69) / 12);
const TAU = Math.PI * 2;
function add(at, seconds, pan, sound) {
  const start = Math.round(at * RATE);
  for (let i = 0; i < seconds * RATE; i++) {
    const v = sound(i / RATE);
    const j = (start + i) % left.length; // rings over the end into the beginning
    left[j] += v * (1 - pan);
    right[j] += v * pan;
  }
}
// Whole rounds of four chords, so the last bar leads into the first one.
const BARS = TOTAL / BAR;
if (BARS % 4) throw new Error(`${BARS} bars do not close`);
const CHORDS = [[48, 55, 64, 71, 74], [45, 52, 60, 67, 71], [41, 53, 57, 64, 69], [43, 50, 59, 62, 69]];
for (let bar = 0; bar < BARS; bar++) {
  const chord = CHORDS[bar % 4];
  chord.forEach((n, i) => add(bar * BAR, BAR + 1.2, 0.3 + 0.1 * i, (t) => {
    const env = Math.min(1, t / 0.7) * Math.min(1, Math.max(0, (BAR + 1.2 - t) / 1.2));
    return env * 0.035 * (Math.sin(TAU * hz(n) * t) + 0.4 * Math.sin(TAU * hz(n) * 1.003 * t) + 0.15 * Math.sin(TAU * hz(n) * 2 * t));
  }));
  for (let k = 0; k < 8; k++) {
    const n = chord[1 + ((k * 2 + bar) % 4)] + 12;
    add((bar + k / 8) * BAR, 2, k % 2 ? 0.68 : 0.32, (t) => 0.075 * Math.min(1, t * 400) * (Math.exp(-t * 3.2) * Math.sin(TAU * hz(n) * t) + 0.3 * Math.exp(-t * 7) * Math.sin(TAU * hz(n) * 2.76 * t)));
  }
}
// A drop falls into water where one does in the picture.
// A drop falls into water where one does in the picture.
const plop = (at) => add(at, 0.5, 0.5, (t) => 0.4 * Math.exp(-t * 13) * Math.sin(TAU * (420 * t + 900 * t * t)));
for (const shot of SHOTS) if (shot.at === 0) plop(shot.from / 60 + 1);
const peak = Math.max(...[left, right].map((c) => c.reduce((m, v) => Math.max(m, Math.abs(v)), 0)));
const pcm = Buffer.alloc(left.length * 4);
for (let i = 0; i < left.length; i++) {
  pcm.writeInt16LE(Math.round((left[i] / peak) * 26000), i * 4);
  pcm.writeInt16LE(Math.round((right[i] / peak) * 26000), i * 4 + 2);
}
const head = Buffer.alloc(44);
head.write('RIFF', 0); head.writeUInt32LE(36 + pcm.length, 4); head.write('WAVEfmt ', 8); head.writeUInt32LE(16, 16);
head.writeUInt16LE(1, 20); head.writeUInt16LE(2, 22); head.writeUInt32LE(RATE, 24); head.writeUInt32LE(RATE * 4, 28);
head.writeUInt16LE(4, 32); head.writeUInt16LE(16, 34); head.write('data', 36); head.writeUInt32LE(pcm.length, 40);
writeFileSync('build/review/public/music.wav', Buffer.concat([head, pcm]));
console.log(`${TOTAL.toFixed(1)} s`);
