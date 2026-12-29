#!/usr/bin/env node
/**
 * Lets the cat drop heavier and heavier things on every design of a folder, until the egg is lost. The task is egg.md.
 * Usage: node tools/arena/egg.mjs <designs dir> [--steps 32]
 * One unit is 10 cm and gravity is ten times as strong: the same movement, in sizes the solver likes.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import RAPIER from '@dimforge/rapier3d-compat';

export const FPS = 60;
export const REST = 2;
export const SIZE = { flat: [2, 1], up: [1, 2] };
export const EGG = { r: 0.6, h: 1.8, mass: 0.5, newtons: 300 };
export const TABLE = 3;
export const DROP = { x: 0.2, z: 15 };
/** [name, shape, size (wide, high, deep), kilograms] in the order of the task. */
export const THINGS = [
  ['yarn', 'ball', [1.4, 1.4, 1.4], 0.2],
  ['mug', 'cylinder', [1.2, 1.2, 1.2], 0.5],
  ['cactus', 'cylinder', [1.4, 2.2, 1.4], 2],
  ['melon', 'ball', [2.4, 2.4, 2.4], 6],
  ['tv', 'box', [3.6, 2.6, 1.2], 12],
  ['anvil', 'box', [2.6, 1.8, 1.4], 40],
  ['washer', 'box', [3.6, 4, 3.6], 70],
  ['piano', 'box', [4.8, 4, 2.4], 250],
];
/** Not in the task: when an egg survives everything, the cat gets something bigger. */
export const EXTRA = ['taxi', 'box', [4.7, 1.62, 1.76], 1500];
const BRICKS = 10;

/** Everything that breaks the rules of the task. */
export function faults(bricks) {
  if (!Array.isArray(bricks)) return ['no design'];
  const bad = bricks.length > BRICKS ? [`${bricks.length} bricks`] : [];
  const solid = [[0, EGG.h / 2, EGG.r * 2, EGG.h]];
  for (const [i, brick] of bricks.entries()) {
    const [x, z, how] = brick;
    if (!SIZE[how] || !Number.isFinite(x) || !Number.isFinite(z))
      return [`brick ${i + 1}: ${brick}`];
    const [w, h] = SIZE[how];
    const box = [x / 10, z / 10, w, h];
    if (box[1] - h / 2 < -0.002) bad.push(`brick ${i + 1} is inside the table`);
    if (Math.abs(box[0]) + w / 2 > TABLE + 0.002 || box[1] + h / 2 > 9.002)
      bad.push(`brick ${i + 1} is out of bounds`);
    for (const [j, [x2, z2, w2, h2]] of solid.entries())
      if (
        (w + w2) / 2 - Math.abs(box[0] - x2) > 0.002 &&
        (h + h2) / 2 - Math.abs(box[1] - z2) > 0.002
      )
        bad.push(`brick ${i + 1} overlaps ${j ? `brick ${j}` : 'the egg'}`);
    solid.push(box);
  }
  return bad;
}

const round = (n) => Math.round(n * 1e4) / 1e4;

/**
 * After the test: the cat pushes EXTRA onto the design that won, next to the design that lost. Both stand in one world,
 * so that nothing falls through the neighbour. winner, loser: the last picture of each and its bricks; gap: the way
 * between the middles of the two tables, the loser stands left. Returns the pictures of both and when the egg is lost.
 */
export function finale(winner, loser, gap, { steps = 320, stiff = 2400, solver = 40 } = {}) {
  const world = new RAPIER.World({ x: 0, y: 0, z: -98.1 });
  world.timestep = 1 / FPS / steps;
  world.numSolverIterations = solver;
  world.integrationParameters.contact_natural_frequency = stiff;
  world.lengthUnit = 1;
  const box = (w, d, h) => RAPIER.ColliderDesc.cuboid(w / 2, d / 2, h / 2).setFriction(0.5);
  for (const x of [0, -gap]) {
    // Table top, legs and name plate, as they are in the picture.
    const still = (x2, y, z, shape) =>
      world.createCollider(
        shape,
        world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(x + x2, y, z)),
      );
    still(0, 0, -0.2, box(2 * TABLE, 3, 0.4));
    still(0, -1.28, -1.02, box(5, 0.3, 1.25));
    for (const a of [-2.65, 2.65])
      for (const b of [-1.15, 1.15]) still(a, b, -4.7, box(0.42, 0.42, 8.7));
  }
  const put = ([x, y, z, qx, qy, qz, qw], dx, shape, mass) => {
    const body = world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(x + dx, y, z)
        .setRotation({ x: qx, y: qy, z: qz, w: qw })
        .setCcdEnabled(true)
        .setCanSleep(false),
    );
    return [
      body,
      world.createCollider(shape.setFriction(0.5).setRestitution(0).setMass(mass), body),
    ];
  };
  const bricksOf = ({ bricks, last }, dx) =>
    bricks.map(([, , how], k) => {
      const [w, h] = SIZE[how];
      return put(last.bodies[k + 1], dx, box(w, 2, h), 1)[0];
    });
  const [egg, shell] = put(
    winner.last.bodies[0],
    0,
    RAPIER.ColliderDesc.cylinder(EGG.h / 2, EGG.r)
      .setRotation({ x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 })
      .setActiveEvents(RAPIER.ActiveEvents.CONTACT_FORCE_EVENTS),
    EGG.mass,
  );
  const [own, other] = [bricksOf(winner, 0), bricksOf(loser, -gap)];
  const [name, , [w, h, d], mass] = EXTRA;
  const [thing] = put([DROP.x, 0, DROP.z + h / 2, 0, 0, 0, 1], 0, box(w, d, h), mass);
  const queue = new RAPIER.EventQueue(true);
  const pose = (b, dx = 0) => {
    const [p, q] = [b.translation(), b.rotation()];
    return [p.x + dx, p.y, p.z, q.x, q.y, q.z, q.w].map(round);
  };
  const [mine, theirs] = [[], []];
  let [press, broken] = [0, null];
  for (let f = 0; f < Math.round((0.6 + REST) * FPS); f++) {
    mine.push({ bodies: [egg, ...own].map((b) => pose(b)), thing: pose(thing) });
    theirs.push({ bodies: [loser.last.bodies[0], ...other.map((b) => pose(b, gap))], thing: null });
    for (let s = 0; s < steps; s++) {
      world.step(queue);
      let now = 0;
      queue.drainContactForceEvents((e) => {
        if (e.collider1() === shell.handle || e.collider2() === shell.handle)
          now = Math.max(now, e.maxForceMagnitude() / 10);
      });
      press += (now - press) * Math.min(1, world.timestep / 0.004);
      if (press > EGG.newtons && broken === null) broken = mine.length - 1;
    }
    const [, , z, qx, qy] = pose(egg);
    if (broken === null && (1 - 2 * (qx * qx + qy * qy) < 0.7 || z < 0.5)) broken = mine.length;
  }
  return { name, mine, theirs, broken };
}

/**
 * The whole test of one design: how many rounds the egg survived, and every picture of it. Per picture the egg and
 * then the bricks as [x, y, z, qx, qy, qz, qw] with z up, and the thing in the air (or nothing).
 * steps, stiff, solver: fine enough that a piano does not press the bricks into each other (egg.test.mjs looks at it).
 * things: what the cat pushes; after: what it still pushes when the egg is already lost, which counts for nothing.
 */
export function run(
  bricks,
  { steps = 32, things = THINGS, after = [], stiff = 240, solver = 40 } = {},
) {
  const world = new RAPIER.World({ x: 0, y: 0, z: -98.1 });
  world.timestep = 1 / FPS / steps;
  world.numSolverIterations = solver;
  world.integrationParameters.contact_natural_frequency = stiff;
  world.lengthUnit = 1;
  const add = (desc, shape, mass) => {
    const body = world.createRigidBody(desc);
    const collider = world.createCollider(
      shape.setFriction(0.5).setRestitution(0).setMass(mass),
      body,
    );
    return [body, collider];
  };
  add(
    RAPIER.RigidBodyDesc.fixed().setTranslation(0, 0, -0.2),
    RAPIER.ColliderDesc.cuboid(TABLE, 1.5, 0.2),
    1,
  );
  const free = (x, z) => RAPIER.RigidBodyDesc.dynamic().setTranslation(x, 0, z).setCanSleep(false);
  // Rapier's cylinders stand along Y.
  const upright = { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 };
  const shapeOf = {
    ball: ([w]) => RAPIER.ColliderDesc.ball(w / 2),
    cylinder: ([w, h]) => RAPIER.ColliderDesc.cylinder(h / 2, w / 2).setRotation(upright),
    box: ([w, h, d]) => RAPIER.ColliderDesc.cuboid(w / 2, d / 2, h / 2),
  };
  const [egg, shell] = add(
    free(0, EGG.h / 2),
    shapeOf.cylinder([EGG.r * 2, EGG.h]).setActiveEvents(RAPIER.ActiveEvents.CONTACT_FORCE_EVENTS),
    EGG.mass,
  );
  const movers = [egg];
  for (const [x, z, how] of bricks) {
    const [w, h] = SIZE[how];
    movers.push(add(free(x / 10, z / 10), shapeOf.box([w, h, 2]), 1)[0]);
  }
  const queue = new RAPIER.EventQueue(true);
  const pose = (b) => {
    const [p, q] = [b.translation(), b.rotation()];
    return [p.x, p.y, p.z, q.x, q.y, q.z, q.w].map(round);
  };
  const pictures = [];
  let press = 0;
  let broken = null;
  const film = (seconds, thing) => {
    for (let f = 0; f < Math.round(seconds * FPS); f++) {
      pictures.push({ bodies: movers.map(pose), thing: thing ? pose(thing) : null });
      // The solver spreads a blow over one step; an egg feels it over a few thousandths of a second.
      for (let s = 0; s < steps; s++) {
        world.step(queue);
        let now = 0;
        queue.drainContactForceEvents((e) => {
          if (e.collider1() === shell.handle || e.collider2() === shell.handle)
            now = Math.max(now, e.maxForceMagnitude() / 10);
        });
        press += (now - press) * Math.min(1, world.timestep / 0.004);
        peak = Math.max(peak, press);
        if (press > EGG.newtons && broken === null) broken = pictures.length - 1;
      }
      const [, , z, qx, qy] = pose(egg);
      if (broken === null && (1 - 2 * (qx * qx + qy * qy) < 0.7 || z < 0.5))
        broken = pictures.length;
    }
  };
  let peak = 0;
  film(1);
  const rounds = [];
  let held = 0;
  if (broken === null)
    for (const [name, kind, size, mass] of [
      ...things,
      ...after.filter((a) => !things.includes(a)),
    ]) {
      const over = broken !== null;
      if (over && !after.some(([n]) => n === name)) continue;
      const from = pictures.length;
      peak = 0;

      const [thing] = add(
        RAPIER.RigidBodyDesc.dynamic()
          .setTranslation(DROP.x, 0, DROP.z + size[1] / 2)
          .setCcdEnabled(true)
          .setCanSleep(false),
        shapeOf[kind](size),
        mass,
      );
      film(0.6 + REST, thing);
      world.removeRigidBody(thing);
      film(0.6);
      rounds.push({
        name,
        from,
        to: pictures.length,
        lost: broken !== null,
        newtons: Math.round(peak),
        x: round(egg.translation().x * 10),
      });
      if (broken === null) held++;
    }
  return {
    held,
    broken,
    early: rounds.length === 0,
    rounds,
    pictures,
    shift: Math.abs(rounds.at(-1)?.x ?? 0),
  };
}

export const ready = () => RAPIER.init();

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { steps: { type: 'string', default: '32' } },
  });
  await ready();
  for (const file of readdirSync(positionals[0])
    .filter((f) => f.endsWith('.json'))
    .sort()) {
    const { design } = JSON.parse(readFileSync(join(positionals[0], file), 'utf8'));
    const bad = faults(design?.bricks);
    const test = bad.length
      ? { held: null, rounds: [] }
      : run(design.bricks, { steps: Number(values.steps) });
    console.log(
      basename(file, '.json').padEnd(12),
      'held',
      test.held,
      test.rounds.map((r) => `${r.name} ${r.newtons}N ${r.x}`).join(' | '),
      bad.slice(0, 3).join('; '),
    );
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
