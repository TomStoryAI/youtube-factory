#!/usr/bin/env node
/** The whole film: node tools/vase/make.mjs [sound]  → build/race/vase/final.mp4. Needs bake.mjs before it. */
import { spawnSync } from 'node:child_process';
import { readFileSync, utimesSync } from 'node:fs';
import { join } from 'node:path';
import { finish } from '../race/make.mjs';
import { RATE, wav } from '../race/sound.mjs';
import { EPISODE, SPOKEN, TEMPO } from './model.mjs';
import { compose } from './sound.mjs';

const out = join('build', 'race', 'vase');
const { tests } = JSON.parse(readFileSync(join(out, 'show.json'), 'utf8'));
const { status, stdout, stderr } = spawnSync(
  'ffmpeg',
  [
    '-v',
    'error',
    '-i',
    join(EPISODE, 'work', 'audio', 'vo', 'raw.mp3'),
    '-af',
    'loudnorm=I=-16:TP=-1.5,highpass=f=70',
    '-ac',
    '1',
    '-ar',
    String(RATE),
    '-f',
    'wav',
    '-',
  ],
  { maxBuffer: 1e8 },
);
if (status !== 0) throw new Error(String(stderr));
const voice = SPOKEN.map(([words, from, to]) => {
  const piece = spawnSync(
    'ffmpeg',
    [
      '-v',
      'error',
      '-i',
      '-',
      '-af',
      `atrim=${from}:${to},asetpts=N/SR/TB,afade=t=in:d=0.015,atempo=${TEMPO},areverse,afade=t=in:d=0.03,areverse`,
      '-f',
      'f32le',
      '-',
    ],
    { input: stdout, maxBuffer: 1e8 },
  );
  if (piece.status !== 0) throw new Error(`${words}: ${piece.stderr}`);
  return new Float32Array(
    piece.stdout.buffer.slice(
      piece.stdout.byteOffset,
      piece.stdout.byteOffset + piece.stdout.length,
    ),
  );
});
SPOKEN.forEach(([words, , , at], i) => {
  const late = at + voice[i].length / RATE - (SPOKEN[i + 1]?.[3] ?? 1e9);
  if (late > 0.04) console.log(`"${words}" runs ${late.toFixed(2)} s into the next words`);
});
wav(join(out, 'sound.wav'), compose(voice, tests));
if (process.argv[2] !== 'sound') {
  // Pictures older than the show are drawn again, so a new edit never keeps old pieces.
  utimesSync(join(out, 'show.json'), new Date(), new Date());
  const render = spawnSync(
    process.execPath,
    [join(import.meta.dirname, 'render.mjs'), 'vase', 'film'],
    { stdio: 'inherit' },
  );
  if (render.status !== 0) throw new Error('render failed');
}
finish(out);
