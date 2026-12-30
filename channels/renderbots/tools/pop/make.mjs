#!/usr/bin/env node
/** The whole film: node tools/pop/make.mjs [sound]  → build/race/pop/final.mp4. The physics comes first: bake.mjs */
import { spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { finish } from '../race/make.mjs';
import { wav } from '../race/sound.mjs';
import { SECONDS } from './model.mjs';
import { compose } from './sound.mjs';

const out = join('build', 'race', 'pop');
mkdirSync(out, { recursive: true });
wav(join(out, 'sound.wav'), compose());
console.log(`sound: ${SECONDS.toFixed(2)} s`);
if (process.argv[2] !== 'sound')
  for (const step of [['bake.mjs'], ['render.mjs', 'pop', 'film']]) {
    const args = [join(import.meta.dirname, step[0]), ...step.slice(1)];
    if (spawnSync(process.execPath, args, { stdio: 'inherit' }).status !== 0)
      throw new Error(`${step[0]} failed`);
  }
// The quiet beginning is the point of this film, so the loudness is set with one gain.
finish(out, -17, { range: true });
