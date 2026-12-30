#!/usr/bin/env node
/** The whole film: node tools/door/make.mjs [sound]  → build/race/door034/final.mp4; "sound" keeps the pictures */
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { finish } from '../race/make.mjs';
import { wav } from '../race/sound.mjs';
import { score } from './sound.mjs';

const out = join('build', 'race', 'door034');
mkdirSync(out, { recursive: true });
wav(join(out, 'sound.wav'), score());
if (process.argv[2] !== 'sound') {
  writeFileSync(join(out, 'show.json'), JSON.stringify({ id: 'door034', opening: 'full' }));
  const { status } = spawnSync(
    process.execPath,
    [join(import.meta.dirname, 'render.mjs'), 'door034', 'film'],
    { stdio: 'inherit' },
  );
  if (status !== 0) throw new Error('render failed');
}
finish(out, -19);
