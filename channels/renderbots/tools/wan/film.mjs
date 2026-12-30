#!/usr/bin/env node
/**
 * Cuts clips of Wan into a film with words and sound: node tools/wan/film.mjs <film.json>  → <film>/final.mp4, 1080×1920, 60 pictures a second
 * { "shots": [{ "clip": "face-7", "from": 0, "to": 3, "rate": 1, "words": ["HOLE: 4 CM", "CAT: 9 CM"], "lift": 0, "hush": false,
 *               "events": [[0.8, "pop"]] }] }     from, to and the events are seconds in the clip; rate 1.2 plays it faster.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import sharp from 'sharp';
import { finish } from '../race/make.mjs';
import { wav } from '../race/sound.mjs';
import { score } from './score.mjs';

const file = resolve(process.argv[2] ?? '');
if (!file.endsWith('.json')) throw new Error('usage: film.mjs <film.json>');
const { shots } = JSON.parse(readFileSync(file, 'utf8'));
const out = file.slice(0, -5);
mkdirSync(out, { recursive: true });
const ffmpeg = (args) => {
  const { status, stderr } = spawnSync('ffmpeg', ['-v', 'error', '-y', ...args], {
    encoding: 'utf8',
  });
  if (status !== 0) throw new Error(stderr);
};
const letters = (words) =>
  words
    .map(
      (word, i) =>
        `<text x="540" y="${258 + 140 * i}" text-anchor="middle" font-family="Arial Black" font-weight="900" font-size="${Math.min(122, 1500 / word.length)}" stroke-linejoin="round" stroke="#0d1330" stroke-width="21" paint-order="stroke" fill="${i ? '#ffffff' : '#ffd23c'}">${word}</text>`,
    )
    .join('');

const parts = [];
const events = [];
let now = 0;
const pieces = [];
for (const [i, s] of shots.entries()) {
  const { rate = 1 } = s;
  // Whole pictures only, so picture and sound stay together over all cuts.
  const long = Math.round(((s.to - s.from) / rate) * 60) / 60;
  const folder = join(dirname(file), s.clip);
  // The best version that is complete.
  const count = (f) => (existsSync(join(folder, f)) ? readdirSync(join(folder, f)).length : 0);
  const kind = ['large', 'draft'].find((k) => count(k) === (count('raw') - 1) * 4 + 1) ?? 'raw';
  const card = join(out, `words-${i}.png`);
  await sharp(
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920">${letters(s.words)}</svg>`,
    ),
  )
    .png()
    .toFile(card);
  const piece = join(out, `piece-${i}.mp4`);
  ffmpeg([
    ...[
      '-framerate',
      String((kind === 'raw' ? 16 : 64) * rate),
      '-i',
      join(folder, kind, '%04d.png'),
    ],
    ...['-i', card, '-filter_complex'],
    `[0]trim=start=${s.from / rate},setpts=PTS-STARTPTS,scale=1088:1920,crop=1080:1920,fps=60[p];[p][1]overlay=format=auto`,
    ...[
      '-frames:v',
      String(Math.round(long * 60)),
      '-c:v',
      'libx264',
      '-crf',
      '15',
      '-pix_fmt',
      'yuv420p',
      piece,
    ],
  ]);
  pieces.push(`file '${piece.replaceAll('\\', '/')}'`);
  parts.push({ from: now, lift: s.lift, hush: s.hush, still: s.still });
  for (const [at, ...rest] of s.events ?? []) events.push([now + (at - s.from) / rate, ...rest]);
  now += long;
}
writeFileSync(join(out, 'pieces.txt'), pieces.join('\n'));
ffmpeg([
  '-f',
  'concat',
  '-safe',
  '0',
  '-i',
  join(out, 'pieces.txt'),
  '-c',
  'copy',
  join(out, 'picture.mp4'),
]);
wav(join(out, 'sound.wav'), score(now, parts, events));
finish(out, -19);
console.log(`${now.toFixed(2)} s`);
