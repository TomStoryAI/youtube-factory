#!/usr/bin/env node
/** The whole film: node tools/egg/make.mjs [sound]  → build/race/egg/final.mp4. Run bake.mjs first. */
import { spawnSync } from 'node:child_process';
import { readFileSync, utimesSync } from 'node:fs';
import { join } from 'node:path';
import { finish } from '../race/make.mjs';
import { wav } from '../race/sound.mjs';
import { SECONDS } from './model.mjs';
import { compose } from './sound.mjs';

const out = join('build', 'race', 'egg');
const { tests, seconds } = JSON.parse(readFileSync(join(out, 'show.json'), 'utf8'));
if (seconds !== SECONDS) throw new Error('the timing has changed, run tools/egg/bake.mjs first');
wav(join(out, 'sound.wav'), compose(tests));
console.log(`sound: ${SECONDS.toFixed(2)} s`);
if (process.argv[2] !== 'sound') {
  // Pictures older than the show are drawn again, so a new edit never keeps old pieces.
  utimesSync(join(out, 'show.json'), new Date(), new Date());
  const { status } = spawnSync(
    process.execPath,
    [join(import.meta.dirname, 'render.mjs'), 'egg', 'film'],
    { stdio: 'inherit' },
  );
  if (status !== 0) throw new Error('render failed');
  finish(out, -19);
}
