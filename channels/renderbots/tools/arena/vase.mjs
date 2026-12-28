#!/usr/bin/env node
/**
 * Lets the cat swipe at every design of a folder, harder each time, until the vase is lost. The task is vase.md.
 * Usage: node tools/arena/vase.mjs <designs dir> <out.json> [--steps 16]
 * One unit is 10 cm and gravity is ten times as strong: the same movement, in sizes the solver likes.
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import RAPIER from '@dimforge/rapier3d-compat';

export const FPS = 60;
const REST = 2;
const MOST = 15;
const SIZE = { flat: [2, 1], up: [1, 2] };
export const VASE = { r: 0.7, h: 3 };
const PAW = { r: 0.6, z: 1.5, from: -7, mass: 2 };
const BRICKS = 10;

/** Everything that breaks the rules of the task. */
export function faults(bricks) {
  if (!Array.isArray(bricks)) return ['no design'];
  const bad = bricks.length > BRICKS ? [`${bricks.length} bricks`] : [];
  const solid = [[0, VASE.h / 2, VASE.r * 2, VASE.h]];
  for (const [i, brick] of bricks.entries()) {
    const [x, z, how] = brick;
    if (!SIZE[how] || !Number.isFinite(x) || !Number.isFinite(z))
      return [`brick ${i + 1}: ${brick}`];
    const [w, h] = SIZE[how];
    const box = [x / 10, z / 10, w, h];
    if (box[1] - h / 2 < -0.002) bad.push(`brick ${i + 1} is inside the shelf`);
    if (box[0] - w / 2 < -4.002 || box[0] + w / 2 > 5.002)
      bad.push(`brick ${i + 1} is out of bounds`);
    for (const [j, [x2, z2, w2, h2]] of solid.entries())
      if (
        (w + w2) / 2 - Math.abs(box[0] - x2) > 0.002 &&
        (h + h2) / 2 - Math.abs(box[1] - z2) > 0.002
      )
        bad.push(`brick ${i + 1} overlaps ${j ? `brick ${j}` : 'the vase'}`);
    solid.push(box);
  }
  return bad;
}

const round = (n) => Math.round(n * 1e4) / 1e4;
/** Fallen over, or no longer standing on the shelf. */
const lost = ([, , z, qx, qy]) => 1 - 2 * (qx * qx + qy * qy) < 0.7 || z < 0.5;

/**
 * The whole test of one design. Answers how many swipes the vase survived, and every picture of it:
 * per picture the vase and then the bricks as [x, y, z, qx, qy, qz, qw] with z up, and where the paw is.
 */
export function run(bricks, { steps = 16 } = {}) {
  const world = new RAPIER.World({ x: 0, y: 0, z: -98.1 });
  world.timestep = 1 / FPS / steps;
  world.numSolverIterations = 12;
  world.lengthUnit = 1;
  const add = (desc, shape, mass) => {
    const body = world.createRigidBody(desc);
    world.createCollider(shape.setFriction(0.5).setRestitution(0).setMass(mass), body);
    return body;
  };
  add(
    RAPIER.RigidBodyDesc.fixed().setTranslation(0, 0, -0.2),
    RAPIER.ColliderDesc.cuboid(5, 1.5, 0.2),
    1,
  );
  const free = (x, z) => RAPIER.RigidBodyDesc.dynamic().setTranslation(x, 0, z).setCanSleep(false);
  // Rapier's cylinders stand along Y.
  const upright = { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 };
  const vase = add(
    free(0, VASE.h / 2),
    RAPIER.ColliderDesc.cylinder(VASE.h / 2, VASE.r).setRotation(upright),
    1,
  );
  const movers = [vase];
  for (const [x, z, how] of bricks)
    movers.push(
      add(
        free(x / 10, z / 10),
        RAPIER.ColliderDesc.cuboid(SIZE[how][0] / 2, 1, SIZE[how][1] / 2),
        1,
      ),
    );
  const pose = (b) => {
    const [p, q] = [b.translation(), b.rotation()];
    return [p.x, p.y, p.z, q.x, q.y, q.z, q.w].map(round);
  };
  const pictures = [];
  const swipes = [];
  const film = (seconds, paw) => {
    for (let f = 0; f < Math.round(seconds * FPS); f++) {
      pictures.push({ bodies: movers.map(pose), paw: paw ? round(paw.translation().x) : null });
      for (let s = 0; s < steps; s++) world.step();
    }
  };
  film(1);
  const still = pose(vase);
  if (lost(still)) return { held: 0, swipes, pictures, shift: 0, early: true };
  let held = 0;
  for (let n = 1; n <= MOST; n++) {
    const from = pictures.length;
    const paw = add(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(PAW.from, 0, PAW.z)
        .setLinvel(n * 10, 0, 0)
        .setGravityScale(0)
        .setCcdEnabled(true)
        .enabledTranslations(true, false, false)
        .enabledRotations(false, false, false),
      RAPIER.ColliderDesc.ball(PAW.r),
      PAW.mass,
    );
    // Long enough for the slowest paw to arrive and to push; then the cat takes it back.
    film(0.35 / n + 0.6, paw);
    world.removeRigidBody(paw);
    film(REST);
    const gone = lost(pose(vase));
    swipes.push({ speed: n, from, lost: gone, x: round(vase.translation().x * 10) });
    if (gone) break;
    held = n;
  }
  return { held, swipes, pictures, shift: Math.abs(swipes.at(-1)?.x ?? 0) };
}

export const ready = () => RAPIER.init();

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { steps: { type: 'string', default: '16' } },
  });
  await ready();
  const result = {};
  for (const file of readdirSync(positionals[0])
    .filter((f) => f.endsWith('.json'))
    .sort()) {
    const name = basename(file, '.json');
    const { design } = JSON.parse(readFileSync(join(positionals[0], file), 'utf8'));
    const bad = faults(design?.bricks);
    const test = bad.length
      ? { held: null, swipes: [] }
      : run(design.bricks, { steps: Number(values.steps) });
    result[name] = { bricks: design?.bricks, faults: bad, held: test.held, swipes: test.swipes };
    console.log(
      name.padEnd(12),
      'held',
      test.held,
      '| vase at',
      test.swipes.map((s) => s.x).join(' '),
      bad.slice(0, 3).join('; '),
    );
  }
  writeFileSync(positionals[1], `${JSON.stringify(result, null, 1)}\n`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
