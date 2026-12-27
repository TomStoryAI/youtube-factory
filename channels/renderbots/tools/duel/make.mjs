#!/usr/bin/env node
/** One command from seed to film: node tools/duel/make.mjs <monsters|catdog> [bake]  → build/race/<id>/final.mp4 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { finish } from '../race/make.mjs';
import { wav } from '../race/sound.mjs';
import { DUELS } from './sim.mjs';
import { compose } from './sound.mjs';

const [id, only] = process.argv.slice(2);
if (!Object.hasOwn(DUELS, id)) throw new Error(`usage: make.mjs <${Object.keys(DUELS).join('|')}>`);
const out = join('build', 'race', id);
mkdirSync(out, { recursive: true });
const film = { id, size: [1080, 1920], ...DUELS[id]() };
const short = (_, v) => (typeof v === 'number' ? Math.round(v * 1e3) / 1e3 : v);
writeFileSync(join(out, 'show.json'), JSON.stringify(film, short));
wav(join(out, 'sound.wav'), compose(film));
console.log(`${id}: seed ${film.seed}, ${film.seconds.toFixed(1)} s, winner ${film.winner}`);
if (only !== 'bake') {
  const { status } = spawnSync(
    process.execPath,
    [join(import.meta.dirname, 'render.mjs'), id, 'film'],
    { stdio: 'inherit' },
  );
  if (status !== 0) throw new Error('render failed');
  finish(out);
}
