#!/usr/bin/env node
/**
 * Clips of the three prototypes for film 006, as one module the film can import. They stay local:
 *   node tools/gsap/footage-006.mjs        (in the channel folder; needs experiments/neon-prototypes/build)
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';

const from = '../../experiments/neon-prototypes/build';
const out = 'build/006/f';
mkdirSync(out, { recursive: true });
const clips = {};
for (const id of ['three', 'p5', 'gsap']) {
  execFileSync('ffmpeg', [
    ...[
      '-hide_banner',
      '-loglevel',
      'error',
      '-y',
      '-ss',
      '4',
      '-t',
      '11.8',
      '-i',
      `${from}/${id}.mp4`,
    ],
    ...['-vf', 'fps=30,scale=540:960:flags=lanczos', '-q:v', '8', `${out}/${id}-%03d.jpg`],
  ]);
  clips[id] = readdirSync(out)
    .filter((name) => name.startsWith(`${id}-`))
    .sort()
    .map((name) => `data:image/jpeg;base64,${readFileSync(`${out}/${name}`, 'base64')}`);
}
writeFileSync('build/006/footage.ts', `export const footage = ${JSON.stringify(clips)};\n`);
