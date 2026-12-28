#!/usr/bin/env node
/** The whole film: node tools/wheel/make.mjs [sound]  → build/race/wheel/final.mp4 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { finish } from '../race/make.mjs';
import { wav } from '../race/sound.mjs';
import { SECONDS } from './model.mjs';
import { compose } from './sound.mjs';

const out = join('build', 'race', 'wheel');
mkdirSync(out, { recursive: true });
wav(join(out, 'sound.wav'), compose());
console.log(`sound: ${SECONDS.toFixed(2)} s`);
if (process.argv[2] !== 'sound') {
  // The stage only reads which film it is; everything else is in model.mjs.
  writeFileSync(join(out, 'show.json'), JSON.stringify({ id: 'wheel', seconds: SECONDS }));
  const { status } = spawnSync(
    process.execPath,
    [join(import.meta.dirname, 'render.mjs'), 'wheel', 'film'],
    { stdio: 'inherit' },
  );
  if (status !== 0) throw new Error('render failed');
}
// Softer than the others: the owner found the first cut too loud.
finish(out, -19);
