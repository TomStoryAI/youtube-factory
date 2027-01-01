/** What they pass on their way: trees, a signpost, a fish stall. Everything in units of the scene, they come along +z. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ball, box, group, mesh, one, paint, pipe, std } from '/kit/solids.js';
import { hash, v } from '/kit/studio.js';
import { BOARD } from './model.mjs';

const tinted = (g, colour) => {
  const c = new THREE.Color(colour);
  const n = g.attributes.position.count;
  const list = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(list, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(list, 3));
  return g;
};
/** A fish that hangs by its tail fin from the origin, nose down. 0.36 long. */
const FISH = (() => {
  const body = new THREE.SphereGeometry(1, 30, 22);
  const p = body.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    // Thick behind the head, slim towards the fin.
    const wide = 0.72 - 0.34 * y;
    p.setXYZ(i, p.getX(i) * 0.072 * wide * 1.1, y * 0.145 - 0.2, p.getZ(i) * 0.1 * wide * 1.15);
  }
  body.computeVertexNormals();
  const colour = new Float32Array(p.count * 3);
  const back = new THREE.Color('#9a9a9a');
  const belly = new THREE.Color('#ffffff');
  for (let i = 0; i < p.count; i++)
    back
      .clone()
      .lerp(belly, Math.min(1, Math.max(0, 0.55 - p.getZ(i) * 14)))
      .toArray(colour, i * 3);
  body.setAttribute('color', new THREE.BufferAttribute(colour, 3));
  const fin = (a, b, c, d = 0.012) =>
    tinted(new THREE.SphereGeometry(1, 14, 10).scale(d, b, a).rotateX(c), '#d9d2e6');
  const eyes = [-1, 1].flatMap((k) => [
    tinted(new THREE.SphereGeometry(0.021, 14, 10).translate(k * 0.05, -0.285, 0.015), '#ffffff'),
    tinted(new THREE.SphereGeometry(0.0125, 12, 8).translate(k * 0.062, -0.287, 0.016), '#15131a'),
  ]);
  return mergeGeometries(
    [
      body,
      fin(0.03, 0.06, 0.55).translate(0, -0.015, 0.035),
      fin(0.03, 0.06, -0.55).translate(0, -0.015, -0.035),
      fin(0.03, 0.055, -0.5).translate(0, -0.19, 0.085),
      ...eyes,
    ].map((g) => {
      const h = g.toNonIndexed();
      h.deleteAttribute('uv');
      return h;
    }),
  );
})();
const COLOURS = ['#7fa8d8', '#ff9d7a', '#8ec9c2', '#f0b04e', '#a7b4cc'].map(
  (c) => new THREE.Color(c),
);
const scales = () =>
  new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, metalness: 0.15 });
export const oneFish = () => mesh(FISH, Object.assign(scales(), { color: COLOURS[0] }));
/** The same fish afterwards, as in every cartoon: head, spine, ribs and fin. */
export function skeleton() {
  const bone = (a, b, c, x, y, z, turn = 0) =>
    new THREE.SphereGeometry(1, 16, 12).scale(a, b, c).rotateX(turn).translate(x, y, z);
  const ribs = [-0.07, -0.11, -0.15, -0.19, -0.23].flatMap((y, i) =>
    [-1, 1].map((k) =>
      bone(0.008, 0.024 + 0.006 * i, 0.008, 0, y + 0.008, k * (0.022 + 0.006 * i), -k * 1.05),
    ),
  );
  return group(
    mesh(
      one([
        pipe(0.009, 0.009, 0.26, 0, -0.14, 0, 12),
        bone(0.034, 0.055, 0.056, 0, -0.3, 0),
        bone(0.012, 0.06, 0.028, 0, -0.015, 0.035, 0.55),
        bone(0.012, 0.06, 0.028, 0, -0.015, -0.035, -0.55),
        ...ribs,
      ]),
      std('#fffdf4', { roughness: 0.45 }),
    ),
    mesh(
      one(
        [-1, 1].map((k) =>
          new THREE.SphereGeometry(0.015, 14, 10).translate(k * 0.029, -0.305, 0.01),
        ),
      ),
      std('#2a2026'),
    ),
  );
}
/** Many of them: list of [x, y, z, [rx, ry, rz], size]. */
function shoal(list) {
  const o = new THREE.InstancedMesh(FISH, scales(), list.length);
  const m = new THREE.Matrix4();
  list.forEach(([x, y, z, r, s], i) => {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...r));
    o.setMatrixAt(i, m.compose(v(x, y, z), q, v(s, s, s)));
    o.setColorAt(i, COLOURS[Math.floor(hash(i, 21) * COLOURS.length)]);
  });
  o.castShadow = o.receiveShadow = true;
  o.frustumCulled = false;
  return o;
}
const ICE = () => std('#e6f4ff', { roughness: 0.25 });
const lumps = (n, place, r) =>
  one(
    Array.from({ length: n }, (_, i) =>
      new THREE.IcosahedronGeometry(r * (0.6 + 0.7 * hash(i, 31)), 1)
        .rotateX(hash(i, 32) * 6)
        .translate(...place(i)),
    ),
  );

/** A wooden crate full of ice and fish. x, z: [from, to]. */
export function crate({ x: [a, b], z: [c, d], top }) {
  const [w, l] = [b - a, d - c];
  const planks = [];
  for (const y of [0.05, 0.17, 0.29]) {
    for (const z of [0.015, l - 0.015]) planks.push(box(w, 0.1, 0.03, 0.008, w / 2, y, z));
    for (const x of [0.015, w - 0.015]) planks.push(box(0.03, 0.1, l, 0.008, x, y, l / 2));
  }
  const o = group(
    mesh(one(planks), std('#d9a566', { roughness: 0.8 })),
    mesh(box(w - 0.06, 0.2, l - 0.06, 0.02, w / 2, 0.1, l / 2), ICE()),
    mesh(
      lumps(
        90,
        (i) => [
          0.07 + (w - 0.14) * hash(i, 1),
          0.3 + 0.03 * hash(i, 2),
          0.07 + (l - 0.14) * hash(i, 3),
        ],
        0.04,
      ),
      ICE(),
    ),
    shoal(
      Array.from({ length: 8 }, (_, i) => [
        0.12 + (w - 0.24) * ((i % 4) / 3),
        top - 0.03 + 0.015 * (i % 2),
        0.07 + (l - 0.45) * Math.floor(i / 4),
        [-Math.PI / 2, (hash(i, 5) - 0.5) * 0.3, 0, 'YXZ'],
        0.95,
      ]),
    ),
  );
  o.position.set(a, 0, c);
  return o;
}
/** The stall: a counter that leans towards us, an awning with stripes. Its front edge is at z = 0. */
export function stall() {
  const WIDE = 4.6;
  const tray = group(
    mesh(box(WIDE, 0.08, 0.95, 0.02, 0, 0, -0.45), std('#f7fbff', { roughness: 0.4 })),
    mesh(
      lumps(
        420,
        (i) => [
          (hash(i, 1) - 0.5) * (WIDE - 0.15),
          0.05 + 0.02 * hash(i, 2),
          -0.9 * hash(i, 3) - 0.02,
        ],
        0.045,
      ),
      ICE(),
    ),
    shoal(
      Array.from({ length: 30 }, (_, i) => [
        -WIDE / 2 + 0.12 + (i % 10) * 0.445 + 0.15 * (Math.floor(i / 10) % 2),
        0.12,
        -0.14 - 0.29 * Math.floor(i / 10),
        [0, 0, Math.PI / 2 + 0.06, 'XYZ'],
        1.2,
      ]),
    ),
  );
  tray.position.set(0, 0.78, 0);
  tray.rotation.x = 0.7;
  const planks = [];
  for (let i = 0; i < 20; i++)
    planks.push(
      box(WIDE / 20 - 0.012, 0.76, 0.05, 0.01, -WIDE / 2 + (i + 0.5) * (WIDE / 20), 0.38, -0.05),
    );
  const cloth = { red: [], white: [] };
  const w = (WIDE + 0.5) / 14;
  for (let i = 0; i < 14; i++) {
    const x = -(WIDE + 0.5) / 2 + (i + 0.5) * w;
    cloth[i % 2 ? 'white' : 'red'].push(
      box(w, 0.03, 1.5, 0.004, 0, 0, -0.75).rotateX(0.42).translate(x, 2.05, 0.35),
      box(w, 0.2, 0.03, 0.01, x, 1.97, 0.35),
      new THREE.CylinderGeometry(w / 2, w / 2, 0.03, 24)
        .rotateX(Math.PI / 2)
        .translate(x, 1.87, 0.35),
    );
  }
  const posts = [-1, 1].flatMap((k) => [
    pipe(0.035, 0.035, 2, k * (WIDE / 2 + 0.06), 1, 0.15),
    pipe(0.035, 0.035, 2.6, k * (WIDE / 2 + 0.06), 1.3, -1),
  ]);
  return group(
    mesh(one(planks), std('#3f8fb5', { roughness: 0.6 })),
    tray,
    mesh(one(posts), std('#fdf8ee')),
    mesh(one(cloth.red), std('#e2483d', { roughness: 0.75 })),
    mesh(one(cloth.white), std('#fffaf0', { roughness: 0.75 })),
    mesh(box(WIDE + 0.1, 2.5, 0.05, 0.01, 0, 1.25, -1.05), std('#a9d8e6', { roughness: 0.9 })),
  );
}
const arrow = (colour, k, draw) => {
  const [w, h] = [1.9, 0.46];
  const s = new THREE.Shape();
  const corners = [
    [-w / 2, -h / 2],
    [w / 2 - 0.24, -h / 2],
    [w / 2, 0],
    [w / 2 - 0.24, h / 2],
    [-w / 2, h / 2],
  ];
  for (const [i, [x, y]] of corners.entries()) s[i ? 'lineTo' : 'moveTo'](x * k, y);
  const board = mesh(
    new THREE.ExtrudeGeometry(s, {
      depth: 0.05,
      bevelSize: 0.015,
      bevelThickness: 0.015,
      bevelSegments: 3,
    }),
    std(colour, { roughness: 0.6 }),
  );
  const face = mesh(
    new THREE.PlaneGeometry(1.5, 0.4).translate(-0.08 * k, 0, 0.07),
    std('#fff', { transparent: true, roughness: 0.6, map: paint(600, 160, draw) }),
  );
  face.castShadow = false;
  return group(board, face);
};
/** From where to where each word reaches on its board of 600. */
export const WORDS = {};
const write = (text, from, to) => (g) => {
  const font = (size) => `900 ${size}px "Arial Rounded MT Bold", Arial, sans-serif`;
  g.fillStyle = '#fffaf0';
  g.font = font(100);
  g.font = font(Math.min(108, (100 * (to - from)) / g.measureText(text).width));
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const wide = g.measureText(text).width;
  WORDS[text] = [(from + to - wide) / 2, (from + to + wide) / 2];
  g.fillText(text, (from + to) / 2, 86);
};
/** Two boards on a post: the one the mice want, and the one she wants. The second one hangs on a nail and rocks. */
export function signpost() {
  const far = arrow('#3c6fb8', 1, write('FAR AWAY', 40, 560));
  const food = arrow('#e2673d', -1, (g) => {
    write('FISH', 300, 555)(g);
    g.beginPath();
    g.ellipse(140, 80, 72, 38, 0, 0, 7);
    g.moveTo(198, 80);
    g.lineTo(245, 42);
    g.lineTo(245, 118);
    g.fill();
    g.fillStyle = '#e2673d';
    g.beginPath();
    g.arc(100, 70, 9, 0, 7);
    g.fill();
  });
  const size = 0.82;
  for (const o of [far, food]) o.scale.setScalar(size);
  // The front of an arrow is 0.065 in front of its middle.
  const deep = BOARD.front - 0.065 * size;
  far.position.set(0.11, BOARD.y + 0.46, deep);
  food.position.set(BOARD.x, 0, deep);
  far.rotation.z = 0.03;
  food.rotation.z = 0.03;
  const rocks = group(food);
  rocks.position.y = BOARD.y;
  const wood = std('#8a5a33', { roughness: 0.8 });
  const blocks = [0, 0.46].map((y) => box(0.1, 0.14, deep, 0.01, 0, BOARD.y + y, deep / 2));
  const all = group(
    mesh(pipe(0.05, 0.06, 2.06, 0, 1.03, 0), wood),
    mesh(ball(0.085, 0, 2.1, 0), wood),
    mesh(one(blocks), wood),
    far,
    rocks,
  );
  return [all, rocks];
}
/** A round tree out of a picture book. */
export function tree(i) {
  const greens = ['#4f9a3d', '#6bb04a', '#3f8a46'];
  const crown = new THREE.SphereGeometry(1, 48, 34);
  const p = crown.attributes.position;
  const q = v();
  for (let n = 0; n < p.count; n++) {
    q.fromBufferAttribute(p, n);
    const k = 1 + 0.07 * Math.sin(q.x * 7 + i) * Math.sin(q.y * 6 + i) + 0.05 * Math.sin(q.z * 9);
    p.setXYZ(n, q.x * k, q.y * k * 1.08, q.z * k);
  }
  crown.computeVertexNormals();
  return group(
    mesh(pipe(0.13, 0.18, 1.6, 0, 0.8, 0), std('#8a5a33')),
    mesh(crown.translate(0, 2.3, 0), std(greens[i % 3], { roughness: 0.95 })),
  );
}
/** A drum with stripes, for somebody who has to be seen. */
export const podium = (h) =>
  group(
    ...[0, 1, 2, 3].map((i) =>
      mesh(
        pipe(0.34, 0.34, h / 4, 0, (i + 0.5) * (h / 4), 0),
        std(i % 2 ? '#fffaf0' : '#e2483d', { roughness: 0.5 }),
      ),
    ),
  );
