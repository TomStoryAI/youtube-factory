/**
 * Does scenery change the vase test? Runs the best design of each AI without and with the floor and wall that were
 * meant for the picture. The physics is Clanker Studio's own test, only `room` is added.
 *   node scenery.mjs   (Node 22)  → scenery.json
 */
import { execFile } from 'node:child_process';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { promisify } from 'node:util';

const self = fileURLToPath(import.meta.url);
const here = dirname(self);
const clanker = join(here, '../../../../renderbots');
const arena = join(clanker, 'tools/arena');
// The three designs stood in three strips, so each had its floor at another height. One unit is 10 cm.
const FLOORS = { 'chatgpt-3': -13.8, 'gemini-3': -8.2, 'opus-1': -2.6 };
const WALL = 7.5;

async function loadTest() {
  const swap = (text, from, to) => {
    if (!text.includes(from)) throw new Error(`the test has changed: ${from}`);
    return text.replace(from, () => to);
  };
  let test = readFileSync(join(arena, 'vase.mjs'), 'utf8');
  test = swap(test, '{ steps = 16 } = {}', '{ steps = 16, room } = {}');
  test = swap(
    test,
    '  const free = (x, z)',
    `  const fixed = (x, z, w, h) =>
    add(RAPIER.RigidBodyDesc.fixed().setTranslation(x, 0, z), RAPIER.ColliderDesc.cuboid(w, 20, h), 1);
  if (room?.floor !== undefined) fixed(0, room.floor - 1, 60, 1);
  if (room?.wall !== undefined) fixed(room.wall + 1, 0, 1, 60);
  const free = (x, z)`,
  );
  // Next to the original, so that it finds the physics engine. Removed again at once.
  const copy = join(arena, `.scenery-${process.pid}.mjs`);
  writeFileSync(copy, test);
  try {
    return await import(pathToFileURL(copy).href);
  } finally {
    rmSync(copy);
  }
}

const own = (file) => ({ floor: FLOORS[file], wall: WALL });
const CASES = {
  without: () => undefined,
  floorOnly: (file) => ({ floor: FLOORS[file] }),
  wallOnly: () => ({ wall: WALL }),
  floorAndWall: own,
  // Was Claude's design better, or only its floor?
  claudesFloorAndWall: () => own('opus-1'),
};

const [, , file, name] = process.argv;
if (file) {
  const physics = await loadTest();
  await physics.ready();
  const design = join(clanker, `episodes/021-3-ais-vs-1-cat/work/designs/${file}.json`);
  const { bricks } = JSON.parse(readFileSync(design, 'utf8')).design;
  console.log(physics.run(bricks, { room: CASES[name](file) }).held);
} else {
  const run = promisify(execFile);
  const held = Object.fromEntries(Object.keys(FLOORS).map((f) => [f, {}]));
  // Four at a time, to leave the computer some air.
  const jobs = Object.keys(FLOORS).flatMap((f) => Object.keys(CASES).map((c) => [f, c]));
  const work = async () => {
    for (let job = jobs.shift(); job; job = jobs.shift()) {
      const { stdout } = await run(process.execPath, [self, ...job]);
      held[job[0]][job[1]] = Number(stdout.trim().split('\n').at(-1));
    }
  };
  await Promise.all([work(), work(), work(), work()]);
  console.log(held);
  writeFileSync(
    join(here, 'scenery.json'),
    `${JSON.stringify({ measured: '2026-12-29', most: 15, held }, null, 2)}\n`,
  );
}
