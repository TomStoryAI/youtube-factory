/** The whole film of a folder: sound, picture, both together in build/race/<id>/final.mp4. */
import { spawnSync } from 'node:child_process';
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { finish } from '../race/make.mjs';
import { wav } from '../race/sound.mjs';

const TRIES = 12;
/**
 * With the word `sound` the picture stays as it is, with `resume` finished pieces are used again.
 * With `preview` in front everything happens small and quick in build/race/<id>/preview.
 */
export function whole(folder, seconds, sound, words = process.argv.slice(2)) {
  const id = basename(folder);
  const draft = words[0] === 'preview';
  const only = words[draft ? 1 : 0];
  const out = join('build', 'race', id, draft ? 'preview' : '');
  mkdirSync(out, { recursive: true });
  wav(join(out, 'sound.wav'), sound);
  console.log(`sound: ${seconds.toFixed(2)} s`);
  if (only !== 'sound') {
    // Old pieces would be used again, also when the film has changed.
    if (only !== 'resume') {
      for (const name of readdirSync(out)) if (/^p\d+\.h264$/.test(name)) rmSync(join(out, name));
      writeFileSync(join(out, 'show.json'), JSON.stringify({ id, seconds }));
    }
    // A crash of the graphics card costs one piece, not the film.
    for (let n = 1; ; n++) {
      const { status } = spawnSync(process.execPath, [join(folder, 'render.mjs'), id, 'film'], {
        stdio: 'inherit',
        env: { ...process.env, PREVIEW: draft ? '1' : '' },
      });
      if (status === 0) break;
      if (n === TRIES) throw new Error('render failed');
      console.log(`again, try ${n + 1}`);
    }
  }
  finish(out, -18, { range: true });
}
