/** The turtle that is an island, and what stands on it. The sand of the island is at height 0, the belly at BELLY; it looks along +z. */
import * as THREE from 'three';
import { clay, limb, lump } from '/kit/clay.js';
import { at, ball, group, mesh, one, std, TAU } from '/kit/solids.js';
import { hash, smooth, v } from '/kit/studio.js';
import { pair, vinyl } from '/zoo/heads.js';
import { SPOTS, STONES, sand } from './model.mjs';

export const BELLY = -3.7;
const GREEN = '#5cab35';
const LIGHT = '#cbdc6c';
const DARK = '#256b2c';
const seam = new THREE.Color('#e0b765');
const plate = new THREE.Color('#9c4f2b');
const deep = new THREE.Color('#5e2a1c');

/** Way to the next border of a pattern of six-sided plates. */
function hexes(x, y, size) {
  const [a, b] = [x / size, y / size];
  let [best, next, id] = [9, 9, 0];
  const row = Math.round(b / 0.866);
  for (let j = row - 1; j <= row + 1; j++) {
    const i0 = Math.round(a - (j & 1) * 0.5);
    for (let i = i0 - 1; i <= i0 + 1; i++) {
      const d = Math.hypot(a - i - (j & 1) * 0.5, b - j * 0.866);
      if (d < best) [next, best, id] = [best, d, i * 7 + j * 13];
      else if (d < next) next = d;
    }
  }
  return [next - best, id];
}
const c = new THREE.Color();
const spots = (p, col) => {
  const [w, id] = hexes(p.x + 0.3 * Math.sin(p.y * 2), p.y + p.z * 0.6, 0.62);
  if (hash(id, 3) > 0.45)
    col.lerp(c.set(DARK), 0.55 * smooth(0.18, 0.4, w) * smooth(-0.35, 0.25, p.y + 0.2 * p.x * p.x));
};
function flipper(k, long, wide) {
  const o = group(
    mesh(
      clay(
        [
          lump([k * long * 0.5, 0, 0], [long * 0.56, 0.24, wide], GREEN, {
            turn: [0, k * 0.25, 0],
          }),
          lump([k * long * 0.98, -0.02, -0.5], [long * 0.3, 0.15, wide * 0.62], GREEN, {
            turn: [0, k * 0.75, 0],
          }),
        ],
        {
          step: 0.07,
          melt: 0.5,
          paint: (p, col) => {
            if (hash(hexes(p.x, p.z, 0.5)[1], 5) > 0.4)
              col.lerp(c.set(DARK), 0.5 * smooth(0.12, 0.3, hexes(p.x, p.z, 0.5)[0]));
          },
        },
      ),
      vinyl(),
    ),
  );
  return o;
}
function palm() {
  const curve = new THREE.CatmullRomCurve3([
    v(0, 0, 0),
    v(0.08, 0.7, 0),
    v(0.26, 1.4, 0),
    v(0.52, 2.0, 0),
  ]);
  const g = new THREE.TubeGeometry(curve, 60, 0.1, 14);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = Math.floor(i / 15) / 60;
    const m = curve.getPoint(u);
    const k = (1.15 - 0.45 * u) * (1 + 0.14 * ((u * 11) % 1));
    p.setXYZ(i, m.x + (p.getX(i) - m.x) * k, p.getY(i), m.z + (p.getZ(i) - m.z) * k);
  }
  g.computeVertexNormals();
  const crown = new THREE.Group();
  crown.position.copy(curve.getPoint(1));
  for (let i = 0; i < 8; i++) {
    const n = 26;
    const pos = [];
    const idx = [];
    for (let j = 0; j <= n; j++) {
      const u = j / n;
      const w =
        0.17 * Math.sin(Math.PI * Math.min(1, u * 0.94 + 0.06)) ** 0.6 * (1 - 0.28 * (j % 2));
      const [x, y] = [0.95 * u, 0.34 * u - 0.78 * u * u];
      pos.push(x, y - w * 0.35, w, x, y + 0.02, 0, x, y - w * 0.35, -w);
      if (j)
        for (const q of [0, 1]) {
          const a = 3 * j + q;
          idx.push(a - 3, a, a + 1, a - 3, a + 1, a - 2);
        }
    }
    const leaf = new THREE.BufferGeometry();
    leaf.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    leaf.setIndex(idx);
    leaf.computeVertexNormals();
    const m = mesh(
      leaf,
      std(i % 2 ? '#4fae3a' : '#69c24a', { side: THREE.DoubleSide, roughness: 0.55 }),
    );
    m.rotation.y = (i / 8) * TAU + 0.2;
    m.rotation.z = 0.12 * (i % 3) - 0.1;
    crown.add(m);
  }
  crown.add(
    mesh(
      one(
        [0, 1, 2].map((i) => ball(0.1, 0.11 * Math.cos(i * 2.1), -0.09, 0.11 * Math.sin(i * 2.1))),
      ),
      '#7a4a2a',
    ),
  );
  return { all: group(mesh(g, std('#b98a56', { roughness: 0.9 })), crown), crown };
}
export function duck() {
  const y = std('#ffd21f', { roughness: 0.3, clearcoat: 0.6 });
  const eye = std('#1b1420', { roughness: 0.2 });
  return group(
    mesh(ball(0.2, 0, 0.09, 0, 0.95, 0.72, 1.15), y),
    mesh(ball(0.07, 0, 0.18, -0.21, 0.8, 1, 1.2), y),
    mesh(ball(0.135, 0, 0.31, 0.1), y),
    mesh(ball(0.06, 0, 0.29, 0.235, 1.15, 0.45, 1), std('#ff7a1a', { roughness: 0.35 })),
    mesh(one([-1, 1].map((k) => ball(0.022, k * 0.062, 0.345, 0.205))), eye),
  );
}
export function turtle() {
  const shell = mesh(
    clay(
      [
        lump([0, -2.1, -0.1], [3.05, 2.02, 3.2], plate),
        lump([0, -2.95, 0], [3.3, 0.5, 3.45], seam, { melt: 0.3 }),
        lump([0, -3.1, 0], [2.7, 0.6, 2.9], LIGHT),
      ],
      {
        step: 0.075,
        melt: 0.25,
        paint: (p, col) => {
          if (p.y < -2.75) return;
          const a = Math.atan2(p.x, p.z);
          const r = Math.hypot(p.x, p.z) + Math.max(0, -p.y - 0.6) * 0.9;
          const [w, id] = hexes(Math.sin(a) * r, Math.cos(a) * r, 1.55);
          col
            .copy(plate)
            .lerp(deep, 0.25 + 0.5 * hash(id, 1))
            .lerp(plate, smooth(0.25, 0.8, w) * 0.6);
          col.lerp(seam, 1 - smooth(0.05, 0.13, w));
          col.lerp(c.set('#5f9a4a'), 0.35 * smooth(-1.1, -0.2, p.y));
        },
      },
    ),
    vinyl({ roughness: 0.5 }),
  );
  // The island: sand, stones, a palm.
  const ringed = new THREE.RingGeometry(0.0001, 2.25, 110, 40).rotateX(-Math.PI / 2);
  const p = ringed.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [x, z] = [p.getX(i), p.getZ(i)];
    const a = Math.atan2(z, x);
    const r = Math.hypot(x, z) * (1 + 0.05 * Math.sin(a * 3 + 1) + 0.03 * Math.sin(a * 5));
    // Where she sits the sand is flat, or her tail would hang in the air.
    const [sx, sy, sz] = SPOTS[0];
    const flat = 1 - smooth(0.42, 0.75, Math.hypot(x - sx, z - sz));
    const h = sand(r) + 0.012 * Math.sin(x * 9) * Math.sin(z * 8 + x * 3);
    p.setY(i, h + (sy - h) * flat);
  }
  ringed.computeVertexNormals();
  const ground = mesh(ringed, std('#f0cd86', { roughness: 1, side: THREE.DoubleSide }));
  const rocks = STONES.map((r, i) => {
    if (!r) return null;
    const [x, top, z] = SPOTS[i];
    const tall = top + 0.75;
    const q = mesh(
      clay([lump([0, -tall / 2, 0], [r * 1.22, tall * 0.5 + 0.02, r * 1.16], '#a08f80')], {
        step: 0.045,
        paint: (s, col) => {
          col.lerp(
            c.set('#75665c'),
            hash(Math.floor(s.x * 14), Math.floor(s.z * 14 + s.y * 9)) * 0.35,
          );
          col.lerp(
            c.set('#7fae55'),
            0.55 * smooth(-0.1, -0.01, s.y + 0.04 * Math.sin(s.x * 11 + s.z * 7)),
          );
        },
      }),
      vinyl({ roughness: 0.9, clearcoat: 0 }),
    );
    // Flat on top, so that paws stand on it and not in it.
    const pos = q.geometry.attributes.position;
    for (let j = 0; j < pos.count; j++) pos.setY(j, Math.min(pos.getY(j) * 1.0 + 0.09, 0));
    q.geometry.computeVertexNormals();
    return at(q, x, top, z);
  });
  const tree = palm();
  at(tree.all, 1.1, 0.05, -0.78);

  // The head hangs in front, with a neck that goes under the shell.
  const face = new THREE.Group();
  face.position.set(0, -2.35, 3.3);
  const skull = mesh(
    clay(
      [
        lump([0, 0.12, 0.35], [1.5, 1.18, 1.25], GREEN),
        lump([0, -0.38, 0.85], [1.34, 0.72, 1.02], LIGHT, { melt: 0.4 }),
        lump([-0.82, 0.55, 0.75], [0.62, 0.55, 0.55], GREEN, { melt: 0.35 }),
        lump([0.82, 0.55, 0.75], [0.62, 0.55, 0.55], GREEN, { melt: 0.35 }),
        limb([0, -0.1, -0.2], [0, 0.1, -2], 0.85, 1.0, GREEN, { melt: 0.5 }),
        lump([-0.2, 0.02, 1.84], [0.06, 0.075, 0.16], '#3d5a22', { cut: true, melt: 0.04 }),
        lump([0.2, 0.02, 1.84], [0.06, 0.075, 0.16], '#3d5a22', { cut: true, melt: 0.04 }),
      ],
      { step: 0.05, melt: 0.3, paint: spots },
    ),
    vinyl(),
  );
  // A smile: a smooth line laid on the skin of the snout.
  skull.updateMatrixWorld(true);
  const ray = new THREE.Raycaster();
  const line = [];
  for (let j = 0; j <= 28; j++) {
    const k = j / 14 - 1;
    ray.set(new THREE.Vector3(1.02 * k, -0.66 + 0.26 * k * k, 9), new THREE.Vector3(0, 0, -1));
    const hit = ray.intersectObject(skull)[0];
    if (hit) line.push(hit.point.clone());
  }
  // The skin is made of small steps: the middle of five neighbours is smooth.
  const soft = line.map((_, i) => {
    const near = line.slice(Math.max(0, i - 2), i + 3);
    return near.reduce((sum, p) => sum.add(p), new THREE.Vector3()).divideScalar(near.length);
  });
  const mouth = '#2c4a1e';
  face.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(soft), 90, 0.036, 12), mouth));
  for (const p of [soft[0], soft.at(-1)])
    face.add(at(mesh(new THREE.SphereGeometry(0.036, 16, 12), mouth), p.x, p.y, p.z));
  const look = pair(face, 0.5, [0.78, 0.56, 0.98], GREEN, '#ffb52e', { out: 0.14 });
  // The dark line of a shut eye: without it a sleeping face has no eyes at all.
  const lashes = [-1, 1].map((k) => {
    const o = at(
      mesh(new THREE.TorusGeometry(0.555, 0.035, 10, 50, Math.PI), '#2c4a1e'),
      k * 0.78,
      0.56,
      0.98,
    );
    face.add(o);
    return o;
  });
  // The lower lid meets the upper one a little below the middle.
  for (const k of [-1, 1]) {
    const low = at(
      mesh(
        new THREE.SphereGeometry(0.538, 40, 16, 0, TAU, Math.PI / 2, Math.PI / 2),
        std('#79bb45', { roughness: 0.5, side: THREE.DoubleSide }),
      ),
      k * 0.78,
      0.56,
      0.98,
    );
    low.rotation.set(0.5, k * 0.14, 0, 'YXZ');
    face.add(low);
  }
  const blush = [-1, 1].map((k) =>
    at(
      mesh(ball(0.22, 0, 0, 0, 1, 0.62, 0.25), std('#f29a7a', { roughness: 0.8 })),
      k * 1.02,
      -0.12,
      1.5,
    ),
  );
  for (const [i, b] of blush.entries()) b.rotation.y = (i ? 1 : -1) * 0.62;
  face.add(skull, ...blush);
  const arms = [-1, 1].map((k) => at(flipper(k, 2.3, 0.85), k * 2.25, -2.75, 1.9));
  const legs = [-1, 1].map((k) => at(flipper(k, 1.3, 0.62), k * 2.0, -3.0, -2.2));
  const isle = group(ground, ...rocks, tree.all);
  const all = group(shell, isle, face, ...arms, ...legs);
  return {
    all,
    isle,
    face,
    shell,
    skull,
    /** lid 0 open; look [right, up]; nod: head up; flap: angle of the arms; kick: one arm in a dream. */
    pose({
      lid = 1,
      look: to = [0, 0],
      cross = 0,
      nod = 0,
      turn = 0,
      flap = 0,
      kick = 0,
      wind = 0,
    }) {
      face.rotation.set(-nod, turn, 0, 'YXZ');
      const shut = 0.02 + 0.64 * lid;
      look({ lid: shut, look: to });
      if (cross)
        for (const [i, k] of [-1, 1].entries())
          face.children.filter((o) => o.isGroup)[i].rotation.y -= k * cross;
      const down = -1.25 + 2.6 * shut;
      lashes.forEach((l, i) => {
        l.rotation.set(Math.PI / 2 + down, 0, 0);
        l.rotation.order = 'YXZ';
        l.rotation.y = (i ? 1 : -1) * 0.14;
      });
      arms.forEach((a, i) => {
        const k = i ? 1 : -1;
        a.rotation.set(0.15, -k * 0.35, k * (-0.28 + flap) + (i ? kick : 0), 'YXZ');
      });
      legs.forEach((a, i) => {
        a.rotation.set(0, (i ? 1 : -1) * 0.5, (i ? 1 : -1) * (-0.25 + 0.6 * flap), 'YXZ');
      });
      tree.crown.rotation.set(0.04 * Math.sin(wind * 3), 0, 0.05 * Math.sin(wind * 4));
    },
  };
}
