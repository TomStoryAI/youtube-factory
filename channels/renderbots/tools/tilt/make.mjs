#!/usr/bin/env node
/** The whole film: node tools/tilt/make.mjs [sound]  → build/race/tilt/final.mp4. The physics comes from bake.mjs. */
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { finish } from '../race/make.mjs';
import { wav } from '../race/sound.mjs';
import { compose } from './sound.mjs';

const out = join('build', 'race', 'tilt');
const { hits } = JSON.parse(readFileSync(join(out, 'show.json'), 'utf8'));
wav(join(out, 'sound.wav'), compose(hits));
if (process.argv[2] !== 'sound') {
  const { status } = spawnSync(
    process.execPath,
    [join(import.meta.dirname, 'render.mjs'), 'tilt', 'film'],
    {
      stdio: 'inherit',
    },
  );
  if (status !== 0) throw new Error('render failed');
}
finish(out, -18, { range: true });
