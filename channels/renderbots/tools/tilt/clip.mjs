#!/usr/bin/env node
/**
 * How deep do things stick in each other and in the walls? Reads the baked show, every third picture.
 * node tools/tilt/clip.mjs   → the worst pairs; 0.03 is the thickness of a picture frame, a marble is about 0.1
 */
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import RAPIER from '@dimforge/rapier3d-compat';
import { BACK, CAT, FPS, FRONT, HALF, THINGS } from './model.mjs';

const form = ({ kind, size: [a, b, c] }) =>
  kind === 'ball'
    ? new RAPIER.Ball(a)
    : kind === 'pipe'
      ? new RAPIER.Cylinder(b / 2, a)
      : new RAPIER.Cuboid(a / 2, b / 2, c / 2);
const around = ({ kind, size: [a, b, c] }) =>
  kind === 'ball' ? a : kind === 'pipe' ? Math.hypot(a, b / 2) : Math.hypot(a, b, c) / 2;
const turned = ([x, y, z], [a, b, c, w]) => {
  const u = [b * z - c * y, c * x - a * z, a * y - b * x].map((k) => 2 * k);
  return [
    x + w * u[0] + b * u[2] - c * u[1],
    y + w * u[1] + c * u[0] - a * u[2],
    z + w * u[2] + a * u[1] - b * u[0],
  ];
};
const xyz = ([x, y, z]) => ({ x, y, z });

/** Every stretch in which something is between her face and the lens: [{ from, to, by }] in seconds, the longest first. */
export async function covers(all, total) {
  await RAPIER.init();
  const [near, half] = [0.75, (FRONT - 0.75) / 2];
  const face = new RAPIER.Cuboid(0.34, 0.3, half);
  const at = { x: CAT[0], y: 1.5, z: near + half };
  const still = { x: 0, y: 0, z: 0, w: 1 };
  const list = [];
  let open = null;
  for (let f = 0; f <= total; f += 3) {
    let by = null;
    for (const [n, thing] of THINGS.entries()) {
      if (f >= total || by || /^marble/.test(thing.id)) continue;
      const [x, y, z, ...q] = all.subarray((n * total + f) * 7, (n * total + f) * 7 + 7);
      for (const part of thing.parts) {
        const [a, b, c] = turned(part.at, q);
        const p = { x: x + a, y: y + b, z: z + c };
        const hit = form(part).contactShape(
          p,
          { x: q[0], y: q[1], z: q[2], w: q[3] },
          face,
          at,
          still,
          0,
        );
        if (hit && hit.distance < 0) by = thing.id;
      }
    }
    if (by && !open) open = { from: f / FPS, by };
    if (!by && open) {
      list.push({ ...open, to: f / FPS });
      open = null;
    }
  }
  return list.sort((a, b) => b.to - b.from - (a.to - a.from));
}

/** [{ pair, deep, t, pictures }], the deepest first; `pictures` counts the looked-at pictures in which the pair is deeper than 0.05. */
export async function clips(all, total, every = 3) {
  await RAPIER.init();
  const found = new Map();
  const note = (pair, deep, t) => {
    const f = found.get(pair) ?? { pair, deep: 0, t, pictures: 0 };
    if (deep > f.deep) Object.assign(f, { deep, t });
    if (deep > 0.05) f.pictures++;
    found.set(pair, f);
  };
  const parts = THINGS.flatMap((thing, n) =>
    thing.parts.map((p) => ({ n, id: thing.id, at: p.at, form: form(p), r: around(p) })),
  );
  const flat = { x: 0, y: 0, z: 0, w: 1 };
  const wall = new RAPIER.Cuboid(20, 20, 20);
  const walls = [
    ['floor', [0, -20, 0]],
    ['ceiling', [0, 2 * HALF + 20, 0]],
    ['left wall', [-HALF - 20, HALF, 0]],
    ['right wall', [HALF + 20, HALF, 0]],
    ['back wall', [0, HALF, BACK - 20]],
    ['front', [0, HALF, FRONT + 20]],
  ];
  for (let f = 0; f < total; f += every) {
    const now = parts.map((p) => {
      const [x, y, z, ...q] = all.subarray((p.n * total + f) * 7, (p.n * total + f) * 7 + 7);
      const [a, b, c] = turned(p.at, q);
      return { ...p, p: [x + a, y + b, z + c], q: { x: q[0], y: q[1], z: q[2], w: q[3] } };
    });
    // One entry a picture and pair of things, whichever of their parts is deepest.
    const worst = new Map();
    const see = (pair, c) => {
      if (c && c.distance < 0) worst.set(pair, Math.max(worst.get(pair) ?? 0, -c.distance));
    };
    now.forEach((a, i) => {
      for (const [name, at] of walls)
        see(`${a.id} / ${name}`, a.form.contactShape(xyz(a.p), a.q, wall, xyz(at), flat, 0));
      for (let j = i + 1; j < now.length; j++) {
        const b = now[j];
        if (a.n === b.n) continue;
        if (Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1], a.p[2] - b.p[2]) > a.r + b.r) continue;
        see(`${a.id} / ${b.id}`, a.form.contactShape(xyz(a.p), a.q, b.form, xyz(b.p), b.q, 0));
      }
    });
    for (const [pair, deep] of worst) note(pair, deep, f / FPS);
  }
  return [...found.values()].sort((a, b) => b.deep - a.deep);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dir = join('build', 'race', 'tilt');
  const { total } = JSON.parse(readFileSync(join(dir, 'show.json'), 'utf8'));
  const raw = readFileSync(join(dir, 'show.bin'));
  const all = new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4);
  const list = await clips(all, total);
  for (const { pair, deep, t, pictures } of list.slice(0, 25))
    console.log(
      `${deep.toFixed(3)}  ${pair.padEnd(26)} worst at ${t.toFixed(2)} s, ${pictures} pictures`,
    );
  console.log(
    `${list.filter((l) => l.deep > 0.05).length} of ${list.length} touching pairs deeper than 0.05`,
  );
}
