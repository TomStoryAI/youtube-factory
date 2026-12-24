#!/usr/bin/env node
/**
 * Writes the channel's own background music: a very serious little waltz for
 * plucked strings that does not know it is in a comedy. Made from numbers, so
 * there is no licence to clear.
 *
 * Usage: node tools/make-music.mjs   (needs ffmpeg)
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';

const RATE = 48000;
const BEAT = 60 / 132;
const OUT = 'content/library/audio/music/serious-waltz.mp3';

// One bar each: bass note, two chord notes for beats 2 and 3, melody on beats 1 to 3 (0 = rest).
const BARS = [
  [45, [60, 64], [76, 0, 72]],
  [40, [59, 64], [71, 0, 0]],
  [45, [60, 64], [72, 74, 76]],
  [40, [56, 62], [74, 0, 0]],
  [41, [57, 60], [77, 0, 76]],
  [43, [59, 62], [74, 0, 71]],
  [36, [55, 60], [72, 76, 79]],
  [40, [56, 62], [80, 0, 0]],
  [45, [60, 64], [81, 0, 76]],
  [40, [59, 64], [76, 0, 0]],
  [38, [57, 62], [77, 76, 74]],
  [45, [57, 60], [72, 0, 0]],
  [38, [57, 62], [74, 0, 77]],
  [45, [60, 64], [76, 72, 69]],
  [40, [56, 62], [71, 68, 71]],
  [45, [57, 64], [69, 0, 0]],
];

const bars = Array.from({ length: 48 }, (_, i) => BARS[i % BARS.length]);
const track = new Float32Array(Math.ceil((bars.length * 3 * BEAT + 2) * RATE));
let noise = 7;
const random = () => {
  noise = (noise * 16807) % 2147483647;
  return (noise / 2147483647) * 2 - 1;
};

/** Karplus-Strong: a burst of noise in a short loop that loses its brightness, like a string. */
function pluck(note, beat, volume, seconds) {
  const size = Math.round(RATE / (440 * 2 ** ((note - 69) / 12)));
  const string = Float32Array.from({ length: size }, random);
  for (let pass = 0; pass < 3; pass++)
    for (let i = 0; i < size; i++) string[i] = (string[i] + string[(i + 1) % size]) / 2;
  const start = Math.round(beat * BEAT * RATE);
  const length = Math.round(seconds * RATE);
  for (let i = 0; i < length && start + i < track.length; i++) {
    const at = i % size;
    track[start + i] += string[at] * volume * (1 - i / length);
    string[at] = ((string[at] + string[(at + 1) % size]) / 2) * 0.994;
  }
}

bars.forEach(([bass, chord, melody], bar) => {
  pluck(bass, bar * 3, 0.9, 1.1);
  for (const note of chord) {
    pluck(note, bar * 3 + 1, 0.35, 0.35);
    pluck(note, bar * 3 + 2, 0.3, 0.35);
  }
  melody.forEach((note, beat) => {
    if (note) pluck(note, bar * 3 + beat, 0.6, 0.9);
  });
});

const peak = track.reduce((max, value) => Math.max(max, Math.abs(value)), 0);
const pcm = Int16Array.from(track, (value) => (value / peak) * 23000);
mkdirSync('build', { recursive: true });
writeFileSync('build/music.pcm', Buffer.from(pcm.buffer));
execFileSync('ffmpeg', [
  ...['-loglevel', 'error', '-y', '-f', 's16le', '-ar', String(RATE), '-ac', '1'],
  ...['-i', 'build/music.pcm', '-af', 'aecho=0.8:0.6:45|80:0.25|0.15,lowpass=f=6500'],
  ...['-ac', '2', '-b:a', '192k', OUT],
]);
rmSync('build/music.pcm');
console.log(`wrote ${OUT}: ${(track.length / RATE).toFixed(1)} s`);
