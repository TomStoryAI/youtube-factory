#!/usr/bin/env node
/** The two-second openings: node tools/door/drafts.mjs a|b|c|d|e|f  → build/race/door<x>/final.mp4 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { finish } from '../race/make.mjs';
import { wav } from '../race/sound.mjs';
import { compose } from './sound.mjs';

const opening = process.argv[2];
if (!['a', 'b', 'c', 'd', 'e', 'f'].includes(opening))
  throw new Error('usage: drafts.mjs a|b|c|d|e|f');
const out = join('build', 'race', `door${opening}`);
mkdirSync(out, { recursive: true });
wav(join(out, 'sound.wav'), compose(opening));
writeFileSync(join(out, 'show.json'), JSON.stringify({ id: `door${opening}`, opening }));
const { status } = spawnSync(
  process.execPath,
  [join(import.meta.dirname, 'render.mjs'), `door${opening}`, 'film'],
  { stdio: 'inherit' },
);
if (status !== 0) throw new Error('render failed');
finish(out, -19);
