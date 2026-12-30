#!/usr/bin/env node
/**
 * Turns the room for real: every thing is a body in a physics simulation, only the room and the cat are held.
 * node tools/tilt/bake.mjs   → build/race/tilt/show.json and show.bin
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import RAPIER from '@dimforge/rapier3d-compat';
import { clips } from './clip.mjs';
import {
  angle,
  BACK,
  BODY,
  CAT,
  FASTEST,
  FPS,
  FRAMES,
  FRONT,
  HALF,
  LEAD,
  PENDANT,
  REST,
  slide,
  TAKE,
  TALL,
  THINGS,
} from './model.mjs';

const STEPS = 8;
/** How hard a contact pushes back. With Rapier's 30 a book sank 0.6 into the floor of the spinning room. */
const STIFF = 360;
const INNER = 4;
const GRAVITY = 24;
const RAD = Math.PI / 180;
const MIDDLE = HALF;

const shape = ({ kind, size: [a, b, c], at }) => {
  const d =
    kind === 'ball'
      ? RAPIER.ColliderDesc.ball(a)
      : kind === 'pipe'
        ? RAPIER.ColliderDesc.cylinder(b / 2, a)
        : RAPIER.ColliderDesc.cuboid(a / 2, b / 2, c / 2);
  return d.setTranslation(...at);
};

/** The deepest place where a thing is inside the cat, over all pictures: { deep, id, t }. */
export function deepest(things) {
  const worst = { deep: 0 };
  const balls = BODY.map((p) => p.map((k) => k * TALL));
  things.forEach(({ id, track }, n) => {
    for (let i = 0; i < track.length; i += 7) {
      const [x, y, z, a, b, c, w] = track.slice(i, i + 7);
      const t = i / 7 / FPS;
      for (const [bx, by, bz, r] of balls) {
        // The ball of the cat, seen from the thing.
        const p = [CAT[0] + slide(t) + bx - x, CAT[1] + by - y, CAT[2] + bz - z];
        if (Math.hypot(...p) > r + 2.6) continue;
        const [qx, qy, qz] = [-a, -b, -c];
        const u = [qy * p[2] - qz * p[1], qz * p[0] - qx * p[2], qx * p[1] - qy * p[0]].map(
          (k) => 2 * k,
        );
        const l = [
          p[0] + w * u[0] + qy * u[2] - qz * u[1],
          p[1] + w * u[1] + qz * u[0] - qx * u[2],
          p[2] + w * u[2] + qx * u[1] - qy * u[0],
        ];
        for (const part of THINGS[n].parts) {
          const [px, py, pz] = l.map((k, j) => k - part.at[j]);
          const [s0, s1, s2] = part.size;
          const gap =
            part.kind === 'ball'
              ? Math.hypot(px, py, pz) - s0
              : part.kind === 'pipe'
                ? Math.hypot(
                    Math.max(0, Math.hypot(px, pz) - s0),
                    Math.max(0, Math.abs(py) - s1 / 2),
                  )
                : Math.hypot(
                    Math.max(0, Math.abs(px) - s0 / 2),
                    Math.max(0, Math.abs(py) - s1 / 2),
                    Math.max(0, Math.abs(pz) - s2 / 2),
                  );
          if (r - gap > worst.deep) Object.assign(worst, { deep: r - gap, id, t });
        }
      }
    }
  });
  return worst;
}

/** { things: [{ id, track }], frames, hits } with every place measured in the room, so the picture can turn the room itself. */
export async function turn({ until = REST, take = TAKE } = {}) {
  await RAPIER.init();
  const world = new RAPIER.World({ x: 0, y: -GRAVITY, z: 0 });
  world.timestep = 1 / (FPS * STEPS);
  world.integrationParameters.contact_natural_frequency = STIFF;
  world.integrationParameters.numInternalPgsIterations = INNER;
  world.numSolverIterations = 16;
  // The room turns about its middle, which is the origin.
  const room = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased());
  const wall = (w, h, d, x, y, z) =>
    world.createCollider(
      RAPIER.ColliderDesc.cuboid(w / 2, h / 2, d / 2)
        .setTranslation(x, y - MIDDLE, z)
        .setFriction(0.45)
        .setRestitution(0.15),
      room,
    );
  const [T, L] = [6, 2 * HALF + 12];
  const mid = (BACK + FRONT) / 2;
  wall(L, T, 16, 0, -T / 2, mid);
  wall(L, T, 16, 0, 2 * HALF + T / 2, mid);
  wall(T, L, 16, -HALF - T / 2, HALF, mid);
  wall(T, L, 16, HALF + T / 2, HALF, mid);
  // The pictures hang on the back wall and need room to swing.
  wall(L, L, T, 0, HALF, BACK + 0.14 - T / 2);
  const glass = wall(L, L, T, 0, HALF, FRONT + T / 2);
  glass.setFriction(0.05);
  // The cat turns with the room; only at the very end she gives way a little.
  const cat = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased());
  for (const [x, y, z, r] of BODY.map((p) => p.map((k) => k * TALL)))
    world.createCollider(
      RAPIER.ColliderDesc.ball(r)
        .setTranslation(CAT[0] + x, CAT[1] + y - MIDDLE, CAT[2] + z)
        .setFriction(0.5)
        .setRestitution(0.1),
      cat,
    );

  const things = THINGS.map((thing) => {
    const [x, y, z0] = thing.at;
    // Another take: the ball lies a hair further back, and everything after it falls differently.
    const z = thing.id === 'ball' ? z0 - 0.01 * take : z0;
    const body = world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(x, y - MIDDLE, z)
        .setLinearDamping(0.05)
        .setAngularDamping(0.25)
        .setCcdEnabled(true),
    );
    for (const part of thing.parts)
      world.createCollider(
        shape(part).setDensity(thing.density).setFriction(thing.grip).setRestitution(thing.bounce),
        body,
      );
    return { thing, body, track: [], v: { x: 0, y: 0, z: 0 }, last: -9 };
  });
  // The lamp under the ceiling hangs on a joint and bumps into things.
  const drop = PENDANT.cord;
  const pendant = world.createRigidBody(
    RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(PENDANT.x, HALF - drop, PENDANT.z)
      .setAngularDamping(0.8),
  );
  world.createCollider(
    RAPIER.ColliderDesc.ball(PENDANT.r).setDensity(0.6).setFriction(0.3),
    pendant,
  );
  world.createImpulseJoint(
    RAPIER.JointData.revolute(
      { x: PENDANT.x, y: HALF, z: PENDANT.z },
      { x: 0, y: drop, z: 0 },
      { x: 0, y: 0, z: 1 },
    ),
    room,
    pendant,
    true,
  );
  // Pictures only feel the nail and gravity.
  const frames = FRAMES.map(([x, y, z, , h]) => {
    const body = world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(x, y - MIDDLE - h / 2, z)
        .setAngularDamping(1.6),
    );
    world.createCollider(RAPIER.ColliderDesc.cuboid(0.4, h / 2, 0.02).setCollisionGroups(0), body);
    world.createImpulseJoint(
      RAPIER.JointData.revolute(
        { x, y: y - MIDDLE, z },
        { x: 0, y: h / 2, z: 0 },
        { x: 0, y: 0, z: 1 },
      ),
      room,
      body,
      true,
    );
    return { body, track: [] };
  });

  const hits = [];
  const swing = [];
  const turnBack = (p, a) => [
    p.x * Math.cos(a) - p.y * Math.sin(a),
    p.x * Math.sin(a) + p.y * Math.cos(a),
    p.z,
  ];
  const spinBack = (q, a) => {
    const [s, c] = [Math.sin(a / 2), Math.cos(a / 2)];
    return [c * q.x - s * q.y, c * q.y + s * q.x, c * q.z + s * q.w, c * q.w - s * q.z];
  };
  const note = (track, body, a) => {
    const [x, y, z] = turnBack(body.translation(), a);
    track.push(x, y + MIDDLE, z, ...spinBack(body.rotation(), a));
  };
  const first = Math.round(-(LEAD + 0.8) * FPS);
  const last = Math.round(until * FPS);
  for (let f = first; f <= last; f++) {
    const a = angle(f / FPS) * RAD;
    if (f >= 0) for (const o of [...things, ...frames]) note(o.track, o.body, a);
    if (f >= 0) note(swing, pendant, a);
    for (let s = 1; s <= STEPS; s++) {
      const b = -angle((f + s / STEPS) / FPS) * RAD;
      room.setNextKinematicRotation({ x: 0, y: 0, z: Math.sin(b / 2), w: Math.cos(b / 2) });
      const q = room.nextRotation();
      cat.setNextKinematicRotation(q);
      const away = slide((f + s / STEPS) / FPS);
      cat.setNextKinematicTranslation({ x: away * Math.cos(b), y: away * Math.sin(b), z: 0 });
      world.step();
      const t = (f + s / STEPS) / FPS;
      for (const o of things) {
        const v = o.body.linvel();
        const jump = Math.hypot(v.x - o.v.x, v.y - o.v.y + GRAVITY * world.timestep, v.z - o.v.z);
        o.v = v;
        if (jump > 0.55 && t - o.last > 0.07 && t >= 0) {
          o.last = t;
          const [x, y] = turnBack(o.body.translation(), a);
          hits.push([
            +t.toFixed(3),
            o.thing.id,
            +jump.toFixed(2),
            +(x / HALF).toFixed(2),
            +(y + MIDDLE).toFixed(2),
          ]);
        }
      }
    }
  }
  return {
    things: things.map(({ thing, track }) => ({ id: thing.id, track })),
    frames: frames.map((f) => f.track),
    pendant: swing,
    hits,
    total: last + 1,
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const started = Date.now();
  const { things, frames, pendant, hits, total } = await turn();
  const out = join('build', 'race', 'tilt');
  mkdirSync(out, { recursive: true });
  const tracks = [...things.map((t) => t.track), ...frames, pendant];
  const all = new Float32Array(tracks.length * total * 7);
  tracks.forEach((t, i) => {
    all.set(t, i * total * 7);
  });
  writeFileSync(join(out, 'show.bin'), Buffer.from(all.buffer));
  writeFileSync(join(out, 'show.json'), JSON.stringify({ id: 'tilt', total, hits }));
  const lost = things.filter(({ track }) => {
    const [x, y, z] = track.slice(-7);
    return Math.abs(x) > HALF || y < -0.05 || y > 2 * HALF || z < BACK || z > FRONT;
  });
  console.log(`fastest ${FASTEST.toFixed(0)}° a second`);
  console.log(
    `${((Date.now() - started) / 1000).toFixed(0)} s, ${total} pictures, ${hits.length} knocks, lost: ${lost.map((l) => l.id).join() || 'none'}`,
  );
  const { deep, id: who, t: at } = deepest(things);
  const [worst] = await clips(all, total);
  console.log(`deepest in each other or a wall: ${worst.deep.toFixed(3)} (${worst.pair})`);
  if (worst.deep > 0.1 || deep > 0.06) {
    console.error('Things pass through each other: take another one (takes.mjs).');
    process.exitCode = 1;
  }
  console.log(`deepest in the cat: ${deep.toFixed(3)} (${who} at ${at?.toFixed(2)} s)`);
  // When does everything start to move, and where does it end?
  for (const { id, track } of things.filter((t) => !/marble([1-9]|1\d|2[0-5])$/.test(t.id))) {
    let k = 0;
    while (k < total && Math.hypot(track[k * 7] - track[0], track[k * 7 + 1] - track[1]) < 0.15)
      k++;
    console.log(
      id.padEnd(9),
      `moves at ${(k / 60).toFixed(1)} s = ${angle(k / 60).toFixed(0)}°`,
      'ends',
      track
        .slice(-7, -4)
        .map((x) => x.toFixed(1))
        .join(' '),
    );
  }
}
