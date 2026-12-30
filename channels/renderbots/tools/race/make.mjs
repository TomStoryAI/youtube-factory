#!/usr/bin/env node
/** One command from seed to film: node tools/race/make.mjs <show>  writes build/race/<show>/final.mp4 */
import { spawnSync } from 'node:child_process';
import { statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const run = (command, args) => {
  const { status, error } = spawnSync(command, args, { stdio: 'inherit' });
  if (status !== 0) throw new Error(`${command} ${args[0]} failed: ${error?.message ?? status}`);
};

/** One gain for the whole film: quiet places stay quiet. `loudnorm` alone would lift them. */
function evenGain(file, loud) {
  const { stderr } = spawnSync(
    'ffmpeg',
    ['-hide_banner', '-nostats', '-i', file, '-af', 'ebur128=framelog=quiet', '-f', 'null', '-'],
    { encoding: 'utf8' },
  );
  const now = Number(/I:\s+(-?[\d.]+) LUFS/.exec(stderr)?.[1]);
  if (!Number.isFinite(now)) throw new Error(`no loudness in ${file}`);
  return `volume=${(loud - now).toFixed(2)}dB,alimiter=limit=0.84:attack=4:release=60:level=disabled`;
}

/**
 * picture.mp4 and sound.wav of a folder become final.mp4, at YouTube's loudness or softer, read once to the end.
 * range: keep the distance between quiet and loud exactly as composed.
 */
export function finish(out, loud = -14, { range = false } = {}) {
  const final = join(out, 'final.mp4');
  const quiet = ['-y', '-v', 'error'];
  const input = [
    '-i',
    join(out, 'picture.mp4'),
    '-i',
    join(out, 'sound.wav'),
    '-map',
    '0:v',
    '-map',
    '1:a',
  ];
  const audio = [
    '-af',
    range ? evenGain(join(out, 'sound.wav'), loud) : `loudnorm=I=${loud}:TP=-1:LRA=9`,
    '-ar',
    '48000',
    '-c:a',
    'aac',
    '-b:a',
    '256k',
  ];
  run('ffmpeg', [
    ...quiet,
    ...input,
    '-c:v',
    'copy',
    ...audio,
    '-shortest',
    '-movflags',
    '+faststart',
    final,
  ]);
  // Reading every picture once finds a broken file before YouTube does.
  run('ffmpeg', ['-v', 'error', '-xerror', '-i', final, '-f', 'null', '-']);
  console.log(`${final}, ${(statSync(final).size / 1e6).toFixed(0)} MB, every picture readable`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const id = process.argv[2];
  if (!/^[a-z0-9]+$/.test(id ?? '')) throw new Error('usage: make.mjs <show>');
  const step = (name, ...args) =>
    run(process.execPath, [join(import.meta.dirname, `${name}.mjs`), id, ...args]);
  step('bake');
  step('sound');
  step('render', 'film');
  finish(join('build', 'race', id));
}
