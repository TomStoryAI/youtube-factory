/** What the magnet pulls in. The middle of every thing is 0 and it fills the box that model.mjs gives it. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { taxi } from '/domino/city.js';
import { clamp, hash, POLE } from './model.mjs';

const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const std = (color, more = {}) =>
  new THREE.MeshPhysicalMaterial({ color, roughness: 0.45, ...more });
const steel = std('#dfe6ee', { metalness: 1, roughness: 0.2, envMapIntensity: 1.6 });
export const mesh = (g, m) => {
  const o = new THREE.Mesh(g, m);
  o.castShadow = o.receiveShadow = true;
  return o;
};
const group = (...parts) => new THREE.Group().add(...parts);
const round = (w, h, d, r, x = 0, y = 0, z = 0) =>
  new RoundedBoxGeometry(w, h, d, 5, r).translate(x, y, z);
const pipe = (a, b, h, x = 0, y = 0, z = 0, n = 40) =>
  new THREE.CylinderGeometry(a, b, h, n).translate(x, y, z);
const one = (list) => mergeGeometries(list.map((g) => (g.index ? g.toNonIndexed() : g)));
const wire = (points, r, n = 60) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => v(...p))), n, r, 10);

function clip(i = 0) {
  const s = 0.23;
  const at = (x, y, z = 0) => [x * s, y * s, z * s * 0.15];
  return mesh(
    wire(
      [
        at(-0.12, 0.35),
        at(-0.12, -0.55),
        at(0.05, -0.72),
        at(0.2, -0.55),
        at(0.2, 0.75, 0.5),
        at(-0.02, 0.98, 0.6),
        at(-0.27, 0.75, 0.6),
        at(-0.27, -0.7, 0.6),
        at(0.02, -0.98, 0.6),
        at(0.32, -0.7, 0.6),
        at(0.32, 0.45, 0.6),
      ],
      0.0125,
      90,
    ),
    i % 3
      ? steel
      : std(['#ff3f5e', '#2f8fff', '#ffc21f'][((i / 3) % 3) | 0], { roughness: 0.3, clearcoat: 1 }),
  );
}
const lathe = (points, n = 64) =>
  new THREE.LatheGeometry(
    points.map(([x, y]) => new THREE.Vector2(x, y)),
    n,
  );
/** Handles are up: they hang by them. */
function spoon() {
  return group(
    mesh(
      new THREE.SphereGeometry(1, 40, 24, 0, Math.PI * 2, 0, Math.PI / 2)
        .rotateX(Math.PI / 2)
        .scale(0.1, 0.15, 0.045)
        .translate(0, -0.31, 0),
      Object.assign(steel.clone(), { side: THREE.DoubleSide }),
    ),
    mesh(
      one([round(0.035, 0.6, 0.02, 0.009, 0, 0.12), round(0.06, 0.16, 0.022, 0.01, 0, 0.36)]),
      steel,
    ),
  );
}
function fork() {
  return mesh(
    one([
      round(0.035, 0.6, 0.02, 0.009, 0, 0.14),
      round(0.06, 0.16, 0.022, 0.01, 0, 0.36),
      round(0.14, 0.1, 0.02, 0.009, 0, -0.18),
      ...[-0.055, -0.018, 0.018, 0.055].map((x) => round(0.02, 0.26, 0.018, 0.008, x, -0.32)),
    ]),
    steel,
  );
}
function knife() {
  const s = new THREE.Shape();
  s.moveTo(-0.05, 0);
  s.lineTo(0.05, 0);
  s.lineTo(0.05, -0.38);
  s.quadraticCurveTo(0.045, -0.5, -0.05, -0.54);
  const blade = new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false }).translate(
    0,
    0.08,
    -0.006,
  );
  return group(
    mesh(blade, steel),
    mesh(
      round(0.09, 0.38, 0.05, 0.022, 0, 0.27),
      std('#c8342b', { clearcoat: 1, roughness: 0.25 }),
    ),
  );
}
function pan() {
  const iron = std('#2c3036', { metalness: 0.7, roughness: 0.38 });
  iron.side = THREE.DoubleSide;
  return group(
    mesh(
      lathe([
        [0, -0.07],
        [0.4, -0.07],
        [0.49, 0.07],
        [0.46, 0.07],
        [0.385, -0.045],
        [0, -0.045],
      ]),
      iron,
    ),
    mesh(round(0.72, 0.045, 0.11, 0.02, -0.82, 0.05, 0), std('#c8342b', { clearcoat: 1 })),
    // Breakfast was still in it.
    mesh(
      new THREE.SphereGeometry(1, 40, 20).scale(0.27, 0.02, 0.24).translate(0.03, -0.03, 0.02),
      std('#fffdf4', { roughness: 0.25, clearcoat: 0.6 }),
    ),
    mesh(
      new THREE.SphereGeometry(1, 30, 20).scale(0.1, 0.055, 0.1).translate(0.06, -0.012, 0.04),
      std('#ffb013', { roughness: 0.15, clearcoat: 1 }),
    ),
  );
}
function pot() {
  const blue = std('#2f6fd0', { clearcoat: 1, roughness: 0.22, side: THREE.DoubleSide });
  return group(
    mesh(
      lathe([
        [0, -0.3],
        [0.36, -0.3],
        [0.385, -0.26],
        [0.385, 0.27],
        [0.41, 0.3],
        [0.37, 0.3],
        [0.36, -0.26],
        [0, -0.26],
      ]),
      blue,
    ),
    ...[-1, 1].map((k) =>
      mesh(
        new THREE.TorusGeometry(0.1, 0.026, 12, 28, Math.PI)
          .rotateX(Math.PI / 2)
          .rotateY(k < 0 ? Math.PI / 2 : -Math.PI / 2)
          .translate(k * 0.37, 0.14, 0),
        steel,
      ),
    ),
  );
}
function fridge() {
  const red = std('#e8463a', { clearcoat: 1, roughness: 0.22 });
  const white = std('#f7fbff', { roughness: 0.4 });
  const body = mesh(
    one([
      round(0.09, 3.2, 1.14, 0.03, -0.675, 0, -0.08),
      round(0.09, 3.2, 1.14, 0.03, 0.675, 0, -0.08),
      round(1.4, 0.09, 1.14, 0.03, 0, 1.555, -0.08),
      round(1.4, 0.3, 1.14, 0.03, 0, -1.45, -0.08),
      round(1.4, 3.1, 0.08, 0.03, 0, 0, -0.61),
    ]),
    red,
  );
  const inner = mesh(
    one([
      round(1.27, 2.8, 0.04, 0.01, 0, 0.1, -0.54),
      ...[-0.62, 0.62].map((x) => round(0.03, 2.8, 1, 0.01, x, 0.1, -0.05)),
      ...[-0.6, 0.15, 0.85].map((y) => round(1.24, 0.035, 0.85, 0.01, 0, y, -0.1)),
    ]),
    std('#f7fbff', { emissive: '#dff2ff', emissiveIntensity: 0.35 }),
  );
  const food = group(
    mesh(round(0.3, 0.55, 0.3, 0.04, -0.35, 0.46, 0), white),
    mesh(round(0.31, 0.14, 0.31, 0.04, -0.35, 0.42, 0), std('#2f8fff')),
    mesh(pipe(0.16, 0.16, 0.36, 0.1, 0.35, 0), std('#f3a712')),
    mesh(new THREE.SphereGeometry(0.17, 30, 20).translate(-0.3, -0.42, 0), std('#e0322b')),
    mesh(new THREE.SphereGeometry(0.17, 30, 20).translate(0.06, -0.42, 0.05), std('#7bc950')),
    mesh(round(0.5, 0.22, 0.34, 0.03, 0.25, 0.98, 0), std('#ffd84a')),
  );
  const door = new THREE.Group();
  door.position.set(0.7, 0, 0.5);
  door.add(
    mesh(round(1.42, 3.18, 0.15, 0.06, -0.7, 0, 0.08), red),
    mesh(round(1.28, 2.85, 0.03, 0.01, -0.7, 0.05, -0.005), white),
    mesh(one([round(0.06, 0.9, 0.07, 0.025, -1.27, 0.25, 0.19)]), steel),
    mesh(round(0.42, 0.52, 0.01, 0.004, -0.62, 0.55, 0.163), std('#fffdf0')),
    mesh(new THREE.TorusGeometry(0.11, 0.018, 8, 30).translate(-0.62, 0.52, 0.168), std('#e88a2e')),
    ...[-0.09, 0.09].map((x) =>
      mesh(
        new THREE.ConeGeometry(0.045, 0.09, 3).translate(-0.62 + x, 0.66, 0.168),
        std('#e88a2e'),
      ),
    ),
    mesh(
      pipe(0.05, 0.05, 0.03)
        .rotateX(Math.PI / 2)
        .translate(-0.62, 0.79, 0.18),
      std('#2f8fff'),
    ),
    mesh(
      pipe(0.06, 0.06, 0.03)
        .rotateX(Math.PI / 2)
        .translate(-0.3, 0.2, 0.18),
      std('#ffc21f'),
    ),
    mesh(
      pipe(0.06, 0.06, 0.03)
        .rotateX(Math.PI / 2)
        .translate(-0.9, 0.05, 0.18),
      std('#7bc950'),
    ),
  );
  const all = group(body, inner, food, door);
  all.door = door;
  return all;
}
function cab() {
  const t = taxi();
  t.position.y = -0.74;
  return group(t);
}
/** The bow of a big ship. Its stem is z = 0, the rest is behind it. */
function ship() {
  const [L, N, M] = [8, 90, 34];
  const at = (s, h) => {
    // s: along the ship, h: 0 keel to 1 deck.
    const start = 1.25 * (1 - h) ** 1.4;
    const z = start + s * (L - start);
    const full = 1 - (1 - clamp((z - start) / 4.4)) ** 2;
    return [
      1.68 * full ** 0.8 * (0.4 + 0.6 * h ** 0.55),
      -1.75 + 3.4 * h + 0.1 * (1 - s) ** 3 * h,
      -z,
    ];
  };
  const [p, c, index] = [[], [], []];
  const tint = (h) =>
    new THREE.Color(h < 0.36 ? '#b3261c' : h < 0.4 ? '#ffffff' : h > 0.94 ? '#ffffff' : '#173a66');
  for (const side of [-1, 1]) {
    const from = p.length / 3;
    for (let i = 0; i <= N; i++)
      for (let j = 0; j <= M; j++) {
        const [x, y, z] = at((i / N) ** 1.8, j / M);
        p.push(side * x, y, z);
        const q = tint(j / M);
        c.push(q.r, q.g, q.b);
        if (i < N && j < M) {
          const k = from + i * (M + 1) + j;
          const [a, b, d, e] = [k, k + 1, k + M + 1, k + M + 2];
          if (side > 0) index.push(a, d, b, b, d, e);
          else index.push(a, b, d, b, e, d);
        }
      }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  const hull = mesh(
    g,
    std('#ffffff', { vertexColors: true, side: THREE.DoubleSide, roughness: 0.35, clearcoat: 0.5 }),
  );
  const deck = new THREE.Shape();
  const edge = Array.from({ length: 30 }, (_, i) => at((i / 29) ** 1.8, 0.95));
  edge.forEach(([x, , z], i) => {
    if (i) deck.lineTo(x, -z);
    else deck.moveTo(x, -z);
  });
  for (const [x, , z] of [...edge].reverse()) deck.lineTo(-x, -z);
  const planks = mesh(
    new THREE.ShapeGeometry(deck).rotateX(-Math.PI / 2).translate(0, 1.5, 0),
    std('#b98650', { side: THREE.DoubleSide }),
  );
  const rail = [];
  for (const side of [-1, 1]) {
    const top = Array.from({ length: 16 }, (_, i) => at((i / 15) ** 1.8 * 0.8, 1));
    rail.push(
      wire(
        top.map(([x, y, z]) => [side * x * 0.97, y + 0.34, z]),
        0.022,
      ),
      wire(
        top.map(([x, y, z]) => [side * x * 0.97, y + 0.18, z]),
        0.014,
      ),
      ...top.map(([x, y, z]) => pipe(0.018, 0.018, 0.36, side * x * 0.97, y + 0.17, z, 10)),
    );
  }
  const white = std('#ffffff', { roughness: 0.3 });
  const anchors = [-1, 1].map((side) => {
    const [x, y, z] = at(0.16, 0.72);
    const a = mesh(
      one([
        pipe(0.045, 0.045, 0.62),
        new THREE.TorusGeometry(0.24, 0.045, 12, 30, Math.PI)
          .rotateZ(Math.PI)
          .translate(0, -0.1, 0),
        round(0.32, 0.06, 0.07, 0.02, 0, 0.2, 0),
        new THREE.TorusGeometry(0.075, 0.025, 10, 24).translate(0, 0.37, 0),
      ]),
      std('#e3e8ee', { metalness: 0.6, roughness: 0.35 }),
    );
    a.position.set(side * (x + 0.06), y, z + 0.05);
    a.rotation.set(0, side * 0.95, side * 0.1);
    return a;
  });
  return group(hull, planks, mesh(one(rail), white), ...anchors);
}
function ufo() {
  const shell = std('#cfd8e2', { metalness: 0.95, roughness: 0.2, envMapIntensity: 1.6 });
  const all = group(
    mesh(
      lathe(
        [
          [0, -0.2],
          [0.3, -0.18],
          [0.93, -0.03],
          [0.95, 0.0],
          [0.92, 0.03],
          [0.44, 0.14],
          [0.4, 0.17],
          [0, 0.17],
        ],
        90,
      ),
      shell,
    ),
    mesh(
      new THREE.TorusGeometry(0.42, 0.035, 12, 60).rotateX(Math.PI / 2).translate(0, 0.17, 0),
      std('#7a3cff', { roughness: 0.3 }),
    ),
  );
  const green = std('#7be04a', { roughness: 0.35, clearcoat: 0.6 });
  const black = std('#0a0c10', { roughness: 0.05, clearcoat: 1 });
  const pilot = group(
    mesh(new THREE.SphereGeometry(1, 40, 30).scale(0.21, 0.2, 0.18).translate(0, 0.36, 0), green),
    mesh(pipe(0.07, 0.11, 0.14, 0, 0.17, 0), green),
    ...[-1, 1].map((k) =>
      mesh(
        new THREE.SphereGeometry(1, 28, 20)
          .scale(0.075, 0.095, 0.05)
          .rotateZ(k * 0.35)
          .translate(k * 0.095, 0.38, 0.135),
        black,
      ),
    ),
    mesh(new THREE.TorusGeometry(0.028, 0.01, 8, 20).translate(0, 0.245, 0.165), black),
    ...[-1, 1].map((k) =>
      mesh(
        one([
          pipe(0.01, 0.01, 0.13, k * 0.09, 0.57, 0),
          new THREE.SphereGeometry(0.03, 14, 10).translate(k * 0.09, 0.64, 0),
        ]),
        green,
      ),
    ),
  );
  all.lights = Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2;
    const o = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 18, 12).translate(
        Math.cos(a) * 0.72,
        0.09,
        Math.sin(a) * 0.72,
      ),
      new THREE.MeshBasicMaterial(),
    );
    all.add(o);
    return o;
  });
  const glass = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2)
      .scale(1, 1.25, 1)
      .translate(0, 0.17, 0),
    std('#c8f4ff', {
      transparent: true,
      opacity: 0.22,
      roughness: 0.03,
      clearcoat: 1,
      envMapIntensity: 2.4,
      depthWrite: false,
    }),
  );
  all.add(pilot, glass);
  all.pilot = pilot;
  return all;
}
export const MAKE = { ufo, clip, spoon, fork, knife, pan, pot, fridge, taxi: cab, ship };

/** The horseshoe; the faces of its poles are y = 0. */
export function magnet() {
  const { at, wide, deep, tall } = POLE;
  const [r0, r1] = [at - wide / 2, at + wide / 2];
  const leg = (y0, y1, arc) => {
    const s = new THREE.Shape();
    if (arc) {
      s.moveTo(r1, y0);
      s.lineTo(r1, y1);
      s.absarc(0, y1, r1, 0, Math.PI, false);
      s.lineTo(-r1, y0);
      s.lineTo(-r0, y0);
      s.lineTo(-r0, y1);
      s.absarc(0, y1, r0, Math.PI, 0, true);
      s.lineTo(r0, y0);
      s.closePath();
    }
    return new THREE.ExtrudeGeometry(s, {
      depth: deep - 0.06,
      bevelSize: 0.03,
      bevelThickness: 0.03,
      bevelSegments: 4,
      curveSegments: 48,
    }).translate(0, 0, -deep / 2 + 0.03);
  };
  const red = std('#e3202c', { clearcoat: 1, roughness: 0.2 });
  const body = mesh(leg(0.34, tall, true), red);
  const tips = mesh(
    one([-at, at].map((x) => round(wide + 0.06, 0.34, deep, 0.03, x, 0.17, 0))),
    std('#eef2f6', { metalness: 0.9, roughness: 0.22, envMapIntensity: 1.5 }),
  );
  const top = tall + r1;
  const hook = mesh(
    one([
      round(0.5, 0.24, 0.5, 0.05, 0, top + 0.1, 0),
      pipe(0.06, 0.06, 9, 0, top + 4.6, 0),
      ...[-0.17, 0.17].map((x) => pipe(0.045, 0.045, 0.2, x, top + 0.26, 0)),
    ]),
    std('#f2b21c', { clearcoat: 0.6, roughness: 0.35 }),
  );
  return group(body, tips, hook);
}
export function button() {
  const base = mesh(
    lathe([
      [0, 0],
      [0.36, 0],
      [0.36, 0.07],
      [0.33, 0.1],
      [0.26, 0.1],
      [0.26, 0.05],
      [0, 0.05],
    ]),
    std('#23262e', { roughness: 0.35, clearcoat: 0.6 }),
  );
  const cap = mesh(
    lathe([
      [0, 0.13],
      [0.1, 0.125],
      [0.18, 0.105],
      [0.235, 0.06],
      [0.24, 0],
      [0.24, -0.06],
    ]),
    std('#ff2418', { clearcoat: 1, roughness: 0.18, emissive: '#ff1a00', emissiveIntensity: 0.25 }),
  );
  const all = group(base, cap);
  all.cap = cap;
  return all;
}
export function collar() {
  const band = mesh(
    new THREE.TorusGeometry(1, 0.13, 16, 80).rotateX(Math.PI / 2).scale(0.37, 0.4, 0.37),
    std('#2f8fff', { roughness: 0.4 }),
  );
  const gold = std('#ffc629', { metalness: 1, roughness: 0.18, envMapIntensity: 1.7 });
  const bell = new THREE.Group();
  bell.add(
    mesh(new THREE.TorusGeometry(0.035, 0.012, 10, 24).translate(0, -0.03, 0), gold),
    mesh(new THREE.SphereGeometry(0.11, 40, 28).translate(0, -0.165, 0), gold),
    mesh(
      new THREE.TorusGeometry(0.111, 0.014, 10, 40).rotateX(Math.PI / 2).translate(0, -0.165, 0),
      gold,
    ),
    mesh(round(0.03, 0.06, 0.24, 0.01, 0, -0.26, 0), std('#2a1a08')),
  );
  bell.position.set(0, -0.04, 0.4);
  const all = group(band, bell);
  all.bell = bell;
  return all;
}
export function cucumber() {
  const g = new THREE.CapsuleGeometry(0.105, 0.52, 12, 32).rotateZ(Math.PI / 2);
  const p = g.attributes.position;
  const list = [];
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const a = Math.atan2(z, y);
    p.setY(i, y + 0.28 * x * x);
    c.set('#2f7d2c').lerp(new THREE.Color('#8fca5a'), 0.55 * (0.5 + 0.5 * Math.sin(a * 9)) ** 3);
    list.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(list, 3));
  g.computeVertexNormals();
  return mesh(g, std('#fff', { vertexColors: true, roughness: 0.3, clearcoat: 0.7 }));
}
export { hash, one, round, std, v };
