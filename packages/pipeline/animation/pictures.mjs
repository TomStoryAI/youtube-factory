/** What all engines that draw a film in Chrome share: the timeline, the loop check and the overview sheet. */
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const MODES = ['stills', 'draft', 'film', 'play'];

export function parseJob([id, mode, times] = []) {
  if (!/^\d{3}$/.test(id ?? '') || !MODES.includes(mode) || (mode === 'stills' && !times))
    throw new Error('usage: render.mjs <id> stills 0,1.5 | draft | film | play');
  return { id, mode, times: mode === 'stills' ? times.split(',').map(Number) : [] };
}

/** Length of a prototype: a film that has no timeline yet and does not say how long it is. */
export const PROTOTYPE_SECONDS = 8;

/** Folder for the pictures of a job, emptied. */
export function freshFolder(id, mode) {
  const out = mode === 'film' ? `build/public/clips/${id}` : `build/${mode}/${id}`;
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  return out;
}

export const pictureName = (i) => `f_${String(i).padStart(4, '0')}.jpg`;

/** How alike two pictures are, 1 = the same. */
export function alike(a, b) {
  const { stderr } = spawnSync('ffmpeg', ['-i', a, '-i', b, '-lavfi', 'ssim', '-f', 'null', '-'], {
    encoding: 'utf8',
  });
  const found = /All:([\d.]+)/.exec(stderr);
  if (!found) throw new Error(`cannot compare ${a} and ${b}`);
  return Number(found[1]);
}

/** The step from the end to the start may not be bigger than a normal step from picture to picture. */
export const loops = (end, normal) => 1 - end <= 2 * (1 - normal) + 0.01;

/** The timeline of an episode, if there is one already. */
export function manifestOf(id) {
  const folder =
    existsSync('episodes') && readdirSync('episodes').find((n) => n.startsWith(`${id}-`));
  const file = folder && join('episodes', folder, 'work/episode.json');
  return file && existsSync(file) ? file : undefined;
}

/** Checks the loop, then ends on the first picture, which the loop check of the build expects. */
export function closeLoop(folder, count) {
  const at = (i) => join(folder, pictureName(i));
  const end = alike(at(count - 1), at(0));
  const normal = alike(at(0), at(1));
  if (!loops(end, normal)) {
    // Not every channel loops; where it has to, the check of episode:build refuses the film.
    console.log(`LOOP JUMPS: ${end} at the end, ${normal} normally`);
    return;
  }
  copyFileSync(at(0), at(count - 1));
  console.log(`loop closes: ${end.toFixed(3)} at the end, ${normal.toFixed(3)} normally`);
}

/** All stills, or two pictures per second of a film, on one sheet. Returns its path. */
export function sheet(out, { id, mode, count, fps }) {
  const film = mode !== 'stills';
  const every = film ? fps / 2 : 1;
  const shown = Math.ceil(count / every);
  const wide = film ? 11 : Math.min(6, shown);
  const file = `build/${id}-${mode}.jpg`;
  execFileSync('ffmpeg', [
    ...['-loglevel', 'error', '-y', '-framerate', String(fps), '-i', join(out, 'f_%04d.jpg')],
    '-vf',
    `select='not(mod(n,${every}))',scale=${film ? 180 : 330}:-1,tile=${wide}x${Math.ceil(shown / wide)}:padding=6`,
    ...['-frames:v', '1', '-fps_mode', 'vfr', file],
  ]);
  return file;
}
