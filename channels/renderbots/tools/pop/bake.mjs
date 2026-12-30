#!/usr/bin/env node
/**
 * Pops the corn for real: every piece is a body in a physics simulation that pushes, falls and pours out of the door.
 * node tools/pop/bake.mjs   → build/race/pop/show.json and show.bin
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import RAPIER from '@dimforge/rapier3d-compat';
import { random } from '../race/physics.mjs';
import {
  BLOW,
  burst,
  DOOR,
  DOORWAY,
  FPS,
  FURNITURE,
  flight,
  KERNEL,
  notes,
  PAN,
  ROOM,
  RUN,
  SECONDS,
  SWELL,
  WINDOW,
} from './model.mjs';

const STEPS = 3;
/** A flake is lumpy: its body is a little smaller than its picture. */
const CORE = 0.9;

export async function pop({ seconds = SECONDS, onSecond } = {}) {
  await RAPIER.init();
  const rand = random(33);
  const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
  world.timestep = 1 / (FPS * STEPS);
  const box = ([x, y, z, a, b, c], turn) => {
    const d = RAPIER.ColliderDesc.cuboid(a, b, c).setTranslation(x, y, z).setFriction(0.7);
    if (turn) d.setRotation(turn);
    return world.createCollider(d);
  };
  const { x: X, z: Z, wall, top, thick } = ROOM;
  const h = thick / 2;
  box([0, -0.5, 0, 40, 0.5, 40]);
  for (const f of Object.values(FURNITURE)) box(f);
  box([-X - h, top / 2, 0, h, top / 2, Z + thick]);
  box([X + h, top / 2, 0, h, top / 2, Z + thick]);
  box([0, top / 2, -Z - h, X, top / 2, h]);
  // The front has a window and a door.
  const front = (x0, x1, y0, y1) =>
    x1 > x0 &&
    y1 > y0 &&
    box([(x0 + x1) / 2, (y0 + y1) / 2, Z + h, (x1 - x0) / 2, (y1 - y0) / 2, h]);
  const [wl, wr] = [WINDOW.x - WINDOW.wide / 2, WINDOW.x + WINDOW.wide / 2];
  const [dl, dr] = [DOORWAY.x - DOORWAY.wide / 2, DOORWAY.x + DOORWAY.wide / 2];
  front(-X, wl, 0, top);
  front(wl, wr, 0, WINDOW.from);
  front(wl, wr, WINDOW.to, top);
  front(wr, dl, 0, top);
  front(dl, dr, DOORWAY.to, top);
  front(dr, X, 0, top);
  let door = box([DOORWAY.x, DOORWAY.to / 2, Z + h, DOORWAY.wide / 2, DOORWAY.to / 2, h]);
  // Two sides of the roof, straight as boards.
  const slope = Math.atan2(top - wall, X);
  const long = Math.hypot(X, top - wall) / 2 + 0.2;
  let roof = [-1, 1].map((s) =>
    box([(s * X) / 2, (wall + top) / 2 + 0.08, 0, long, 0.08, Z + 0.2], {
      x: 0,
      y: 0,
      z: Math.sin((-s * slope) / 2),
      w: Math.cos(slope / 2),
    }),
  );
  // The pan: a floor and a ring of small boards.
  world.createCollider(
    RAPIER.ColliderDesc.cylinder(0.005, PAN.r).setTranslation(PAN.x, PAN.y - 0.005, PAN.z),
  );
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    box(
      [
        PAN.x + Math.cos(a) * (PAN.r + 0.004),
        PAN.y + PAN.high / 2,
        PAN.z + Math.sin(a) * (PAN.r + 0.004),
        0.004,
        PAN.high / 2,
        0.018,
      ],
      { x: 0, y: Math.sin(-a / 2), z: 0, w: Math.cos(-a / 2) },
    );
  }
  // Nothing may touch the lens on its way out of the window.
  const eye = world.createCollider(RAPIER.ColliderDesc.ball(0.3).setTranslation(0, 50, 0));

  const bodies = [];
  const spawn = (kind, r, at, speed, spin = 12) => {
    const body = world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(...at)
        .setLinvel(...speed)
        .setAngvel({
          x: (rand() - 0.5) * spin,
          y: (rand() - 0.5) * spin,
          z: (rand() - 0.5) * spin,
        })
        .setLinearDamping(0.25)
        .setAngularDamping(1.5)
        .setCcdEnabled(r < 0.04),
    );
    const small = kind === 'flake' ? 0.4 : 1;
    const collider = world.createCollider(
      RAPIER.ColliderDesc.ball(r * CORE * small)
        .setDensity(kind === 'flake' ? 60 : 400)
        .setFriction(0.75)
        .setRestitution(kind === 'flake' ? 0.12 : 0.3),
      body,
    );
    const b = { kind, r, body, collider, born: frame, track: [], small };
    bodies.push(b);
    return b;
  };
  let frame = 0;
  const kernels = [spawn('kernel', KERNEL, [PAN.x, PAN.y + KERNEL, PAN.z], [0, 0, 0], 0)];
  /** From a landed kernel straight up, a little to the side. */
  const toss = (at, up, side) => {
    const a = rand() * Math.PI * 2;
    // Never against the rim: back towards the middle of the pan.
    const back = 1.4;
    return [
      Math.cos(a) * side - (at[0] - PAN.x) * back,
      up * (0.85 + 0.3 * rand()),
      Math.sin(a) * side - (at[2] - PAN.z) * back,
    ];
  };
  const ground = (x, z, from) => {
    const hit = world.castRay(new RAPIER.Ray({ x, y: from, z }, { x: 0, y: -1, z: 0 }), 6, true);
    return hit ? from - hit.timeOfImpact : 0;
  };
  /** A free place on top of the heap; undefined when the room is full there. */
  const place = (r, wide) => {
    for (let n = 0; n < 14; n++) {
      const u = Math.sqrt(rand()) * wide;
      const a = rand() * Math.PI * 2;
      const x = Math.min(X - r, Math.max(-X + r, PAN.x + Math.cos(a) * u));
      const z = Math.min(Z - r, Math.max(-Z + r, PAN.z + Math.sin(a) * u));
      const lid = wall + (top - wall) * (1 - Math.abs(x) / X) - r * 1.4;
      const y = ground(x, z, lid);
      if (y + r < lid) return [x, y + r * 0.45, z];
    }
    return undefined;
  };

  const events = notes.map((n, i) => ({ at: n.at, n, i }));
  for (const [i, at] of [DOOR, SWELL, ...RUN].entries())
    events.push({ at, extra: i < 2 ? 34 : 9, r: 0.19 });
  events.sort((a, b) => a.at - b.at);
  const popped = [];
  let next = 0;
  let blown = false;
  const total = Math.round(seconds * FPS);
  for (frame = 0; frame < total; frame++) {
    const t = frame / FPS;
    while (next < events.length && events[next].at <= t) {
      const { n, i, extra, r: big } = events[next++];
      const { count, r } = n ? burst(n) : { count: extra, r: big };
      if (n?.phrase === 0) {
        const kernel = kernels.shift();
        const p = kernel.body.translation();
        kernel.gone = frame;
        world.removeRigidBody(kernel.body);
        kernel.body = undefined;
        const at = [p.x, Math.max(p.y, PAN.y + r * 0.5), p.z];
        const f = spawn('flake', r, at, toss(at, 1.05, 0.1));
        popped.push({ at: events[next - 1].at, p: at, r });
        f.hero = i;
        // Every pop throws the kernel of the note after the next; the first one throws two.
        for (let k = 0; k < (i === 0 ? 2 : 1); k++) {
          const up = [at[0], at[1] + r + KERNEL * 1.5 + k * KERNEL * 2.2, at[2]];
          kernels.push(spawn('kernel', KERNEL, up, toss(up, 1.5, 0.12)));
        }
        continue;
      }
      const wide = n ? (n.phrase === 1 ? 0.1 + 0.55 * n.k ** 1.5 : 3.6 * n.k) : 3.4;
      for (let c = 0; c < count; c++) {
        const size = r * (0.86 + 0.28 * rand());
        const at = place(size, c === 0 && n?.phrase === 1 ? 0.09 : wide);
        if (!at) continue;
        const lift = n ? 1.5 + 1.6 * n.k : 0.6;
        spawn('flake', size, at, [
          (rand() - 0.5) * 1.3,
          lift * (0.8 + 0.4 * rand()),
          (rand() - 0.5) * 1.3,
        ]);
        popped.push({ at: events[next - 1].at, p: at, r: size });
      }
    }
    if (door && t >= DOOR) {
      world.removeCollider(door, true);
      door = undefined;
      for (const b of bodies) {
        if (!b.body) continue;
        const p = b.body.translation();
        if (Math.abs(p.x - DOORWAY.x) < 0.7 && p.z > 0.2 && p.z < Z + 0.3)
          b.body.setLinvel({ x: (rand() - 0.5) * 1.4, y: 0.6 + rand(), z: 3 + 2.5 * rand() }, true);
      }
    }
    if (!blown && t >= BLOW) {
      blown = true;
      for (const c of roof) world.removeCollider(c, true);
      roof = [];
      for (const b of bodies) {
        if (!b.body) continue;
        const p = b.body.translation();
        if (Math.abs(p.x) > X || Math.abs(p.z) > Z) continue;
        // The ones on top fly first and fastest, so nobody has to pass through anybody.
        const up = 9 + 1.9 * p.y + 1.2 * rand();
        b.body.setLinvel(
          { x: p.x * 1.1 + (rand() - 0.5), y: up, z: p.z * 1.1 + (rand() - 0.5) },
          true,
        );
        b.body.setAngvel({ x: rand() * 9, y: rand() * 9, z: rand() * 9 }, true);
      }
    }
    if (blown)
      for (const b of bodies) {
        const p = b.body?.translation();
        if (!p) continue;
        const over = Math.abs(p.x) < X + 0.5 && Math.abs(p.z) < Z + 0.5;
        // The push from below lasts a moment: nobody stays behind, and nobody falls back in.
        const inside = Math.abs(p.x) < X && Math.abs(p.z) < Z;
        if (inside && p.y < 3.4 && t < BLOW + 1 && b.body.linvel().y < 8 && !b.opened) {
          const v = b.body.linvel();
          b.body.setLinvel({ x: v.x * 0.5, y: 9.5, z: v.z * 0.5 }, true);
        }
        if (over && b.opened) {
          const a = Math.atan2(p.z - PAN.z - 0.4, p.x - PAN.x);
          b.body.applyImpulse(
            {
              x: (Math.cos(a) * b.body.mass() * 22) / FPS,
              y: 0,
              z: (Math.sin(a) * b.body.mass() * 22) / FPS,
            },
            true,
          );
        }
        // Above the walls the cloud opens like a flower and comes down around the house.
        if (p.y < 3.4 || b.opened) continue;
        b.opened = true;
        const v = b.body.linvel();
        // Away from the line on which the last kernel falls back into the pan.
        const a = Math.atan2(p.z - PAN.z - 0.4, p.x - PAN.x) + (rand() - 0.5) * 0.4;
        const out = 3.4 + 2.8 * rand();
        b.body.setLinvel({ x: v.x + Math.cos(a) * out, y: v.y, z: v.z + Math.sin(a) * out }, true);
      }
    for (const b of bodies) {
      if (!b.body) continue;
      const age = frame - b.born;
      if (b.small < 1 && age <= 6) {
        b.small = Math.min(1, 0.4 + age * 0.1);
        b.collider.setRadius(b.r * CORE * b.small);
      }
    }
    if (t > 7 && t < 13.6) {
      const [, x, y, z] = flight(t);
      eye.setTranslation({ x, y, z });
    } else eye.setTranslation({ x: 0, y: 50, z: 0 });
    for (let s = 0; s < STEPS; s++) world.step();
    for (const b of bodies) {
      if (!b.body) continue;
      const p = b.body.translation();
      const q = b.body.rotation();
      b.track.push(p.x, p.y, p.z, q.x, q.y, q.z, q.w);
    }
    if (frame % 60 === 59) onSecond?.(t, bodies.length);
  }
  const left = bodies.filter((b) => {
    const p = b.body?.translation();
    return p && p.y < top && Math.abs(p.x) < X && Math.abs(p.z) < Z;
  });
  return { bodies, popped, total, left: left.length };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const started = Date.now();
  const { bodies, popped, total, left } = await pop({
    onSecond: (t, n) =>
      process.stdout.write(
        `${t.toFixed(0)}s ${n} pieces, ${((Date.now() - started) / 1000).toFixed(0)}s\n`,
      ),
  });
  const out = join('build', 'race', 'pop');
  mkdirSync(out, { recursive: true });
  let offset = 0;
  const list = bodies.map((b) => {
    const row = { kind: b.kind, r: b.r, born: b.born, gone: b.gone ?? total, offset };
    offset += b.track.length;
    return row;
  });
  const all = new Float32Array(offset);
  list.forEach((row, i) => {
    all.set(bodies[i].track, row.offset);
  });
  writeFileSync(join(out, 'show.bin'), Buffer.from(all.buffer));
  writeFileSync(
    join(out, 'show.json'),
    JSON.stringify({ id: 'pop', seconds: SECONDS, total, list, popped }),
  );
  console.log(`${left} pieces still in the house at the end`);
  console.log(`${bodies.length} pieces, ${(all.byteLength / 1e6).toFixed(0)} MB`);
}
