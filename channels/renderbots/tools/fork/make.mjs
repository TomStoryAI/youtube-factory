#!/usr/bin/env node
/** The whole film: node tools/fork/make.mjs [sound]  → build/race/fork/final.mp4 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { finish } from '../race/make.mjs';
import { wav } from '../race/sound.mjs';
import { SECONDS } from './model.mjs';
import { realPurr } from './purr.mjs';
import { compose } from './sound.mjs';

const out = join('build', 'race', 'fork');
mkdirSync(out, { recursive: true });
wav(join(out, 'sound.wav'), compose(undefined, realPurr()));
console.log(`sound: ${SECONDS.toFixed(2)} s`);
if (process.argv[2] !== 'sound') {
  // The stage only reads which film it is; everything else is in model.mjs.
  writeFileSync(join(out, 'show.json'), JSON.stringify({ id: 'fork', seconds: SECONDS }));
  const { status } = spawnSync(
    process.execPath,
    [join(import.meta.dirname, 'render.mjs'), 'fork', 'film'],
    { stdio: 'inherit' },
  );
  if (status !== 0) throw new Error('render failed');
  finish(out, -21);
}
