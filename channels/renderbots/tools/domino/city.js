/** Everything that shows how big a domino is: from a grain of rice to Manhattan. Metres, +y is up. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { COUNT, foot, height, WIDE } from './model.mjs';

const std = (color, more = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...more });
const box = (w, h, d, x = 0, y = 0, z = 0) =>
  new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z);
const tube = (r1, r2, h, x = 0, y = 0, z = 0, n = 32) =>
  new THREE.CylinderGeometry(r1, r2, h, n).translate(x, y + h / 2, z);
const mesh = (geometry, material) => {
  const m = new THREE.Mesh(geometry, material);
  m.castShadow = m.receiveShadow = true;
  return m;
};
const group = (...parts) => {
  const g = new THREE.Group();
  g.add(...parts);
  return g;
};
export const hash = (a, b = 0) => {
  const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

const chrome = () => std('#c9ced6', { metalness: 0.9, roughness: 0.25 });
const glass = () => std('#26384a', { metalness: 0.4, roughness: 0.08 });

function rice() {
  const g = new THREE.SphereGeometry(1, 32, 20).scale(0.0031, 0.001, 0.0011).translate(0, 0.001, 0);
  return mesh(g, new THREE.MeshPhysicalMaterial({ color: '#fff6e0', roughness: 0.45, sheen: 0.4 }));
}
function coin() {
  const gold = std('#e0a83a', { metalness: 1, roughness: 0.28 });
  const rim = mesh(new THREE.TorusGeometry(0.0112, 0.0008, 12, 64), gold);
  const face = mesh(
    new THREE.CylinderGeometry(0.0112, 0.0112, 0.0014, 64).rotateX(Math.PI / 2),
    gold,
  );
  const star = mesh(new THREE.TorusGeometry(0.0055, 0.0007, 10, 5), gold);
  star.position.z = 0.0008;
  const c = group(rim, face, star);
  c.position.y = 0.012;
  return group(c);
}
function mug() {
  const red = std('#d8342c', { roughness: 0.22 });
  const cup = mesh(
    new THREE.LatheGeometry(
      [
        [0, 0],
        [0.036, 0],
        [0.041, 0.006],
        [0.041, 0.095],
        [0.0375, 0.095],
        [0.0365, 0.012],
        [0, 0.01],
      ].map(([x, y]) => new THREE.Vector2(x, y)),
      64,
    ),
    red,
  );
  const ear = mesh(new THREE.TorusGeometry(0.026, 0.0058, 16, 40), red);
  ear.position.set(-0.044, 0.05, 0);
  const tea = mesh(
    new THREE.CircleGeometry(0.037, 48).rotateX(-Math.PI / 2).translate(0, 0.082, 0),
    std('#4a2410', { roughness: 0.1 }),
  );
  return group(cup, ear, tea);
}
function ball() {
  const r = 0.11;
  const black = std('#17181c', { roughness: 0.4 });
  const parts = [mesh(new THREE.SphereGeometry(r, 64, 48), std('#f4f4f0', { roughness: 0.38 }))];
  const at = new THREE.IcosahedronGeometry(1).attributes.position;
  const corners = [];
  for (let i = 0; i < at.count; i++) {
    const p = new THREE.Vector3().fromBufferAttribute(at, i).normalize();
    if (!corners.some((c) => c.distanceTo(p) < 0.1)) corners.push(p);
  }
  // A round cap whose rim is pulled in between five corners.
  const pentagon = new THREE.SphereGeometry(r * 1.003, 60, 8, 0, Math.PI * 2, 0, 0.4);
  const cap = pentagon.attributes.position;
  for (let i = 0; i < cap.count; i++) {
    const p = new THREE.Vector3().fromBufferAttribute(cap, i);
    const turn = Math.atan2(p.z, p.x) + Math.PI;
    const side = (turn % ((Math.PI * 2) / 5)) - Math.PI / 5;
    const polar = (Math.acos(p.y / p.length()) * Math.cos(Math.PI / 5)) / Math.cos(side);
    cap.setXYZ(
      i,
      ...new THREE.Vector3(
        Math.sin(polar) * Math.cos(turn - Math.PI),
        Math.cos(polar),
        Math.sin(polar) * Math.sin(turn - Math.PI),
      )
        .multiplyScalar(r * 1.003)
        .toArray(),
    );
  }
  const up = new THREE.Vector3(0, 1, 0);
  for (const c of corners) {
    const patch = mesh(pentagon, black);
    patch.quaternion.setFromUnitVectors(up, c);
    parts.push(patch);
    // Seams run from patch to patch.
    for (const d of corners) {
      if (c.x + c.y * 3 + c.z * 7 >= d.x + d.y * 3 + d.z * 7 || c.distanceTo(d) > 1.2) continue;
      const points = [0, 0.25, 0.5, 0.75, 1].map((k) =>
        c.clone().lerp(d, k).normalize().multiplyScalar(r),
      );
      parts.push(
        mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 16, 0.0011, 6), black),
      );
    }
  }
  const g = group(...parts);
  g.position.y = r;
  g.rotation.set(0.4, 0.3, 0.2);
  return group(g);
}
function chair() {
  const legs = [
    [-0.2, -0.2],
    [0.2, -0.2],
    [-0.2, 0.2],
    [0.2, 0.2],
  ].map(([x, z]) => tube(0.018, 0.014, 0.46, x, 0, z, 12));
  const back = [box(0.035, 0.5, 0.035, -0.2, 0.46, -0.2), box(0.035, 0.5, 0.035, -0.2, 0.46, 0.2)];
  const slats = [0.62, 0.74, 0.86].map((y) => box(0.022, 0.07, 0.4, -0.2, y, 0));
  return mesh(
    mergeGeometries(
      [...legs, ...back, ...slats, box(0.46, 0.035, 0.46, 0, 0.45, 0)].map((g) => g.toNonIndexed()),
    ),
    std('#2f8f8a'),
  );
}
function hydrant() {
  const g = [
    tube(0.13, 0.14, 0.08),
    tube(0.1, 0.1, 0.55, 0, 0.08),
    tube(0.13, 0.13, 0.05, 0, 0.56),
    new THREE.SphereGeometry(0.105, 24, 16).translate(0, 0.62, 0),
    tube(0.03, 0.03, 0.07, 0, 0.7),
    new THREE.CylinderGeometry(0.05, 0.05, 0.36, 20).rotateX(Math.PI / 2).translate(0, 0.42, 0),
    new THREE.CylinderGeometry(0.06, 0.06, 0.16, 20).rotateZ(Math.PI / 2).translate(0.1, 0.42, 0),
  ];
  return mesh(mergeGeometries(g.map((x) => x.toNonIndexed())), std('#d92f22', { roughness: 0.35 }));
}
const wheels = (list, r, w) =>
  mesh(
    mergeGeometries(
      list.map(([x, z]) =>
        new THREE.CylinderGeometry(r, r, w, 28).rotateX(Math.PI / 2).translate(x, r, z),
      ),
    ),
    std('#17181b', { roughness: 0.8 }),
  );
export function taxi() {
  const paint = std('#f7b90f', { roughness: 0.25, metalness: 0.1 });
  const shape = new THREE.Shape();
  [
    [-2.3, 0.35],
    [-2.35, 0.9],
    [-1.6, 1.0],
    [-1.05, 1.5],
    [0.55, 1.5],
    [1.25, 0.98],
    [2.2, 0.85],
    [2.3, 0.35],
  ].forEach(([x, y], i) => {
    if (i) shape.lineTo(x, y);
    else shape.moveTo(x, y);
  });
  const body = mesh(
    new THREE.ExtrudeGeometry(shape, {
      depth: 1.6,
      bevelSize: 0.08,
      bevelThickness: 0.08,
      bevelSegments: 4,
    }).translate(0, 0, -0.8),
    paint,
  );
  const pane = new THREE.Shape();
  [
    [-1.4, 1.03],
    [-0.98, 1.42],
    [0.48, 1.42],
    [1.0, 1.03],
  ].forEach(([x, y], i) => {
    if (i) pane.lineTo(x, y);
    else pane.moveTo(x, y);
  });
  const windows = mesh(
    new THREE.ExtrudeGeometry(pane, { depth: 1.8, bevelEnabled: false }).translate(0, 0, -0.9),
    glass(),
  );
  const sign = mesh(
    box(0.25, 0.16, 0.6, -0.2, 1.58),
    std('#fff', { emissive: '#ffdf90', emissiveIntensity: 0.6 }),
  );
  const dark = std('#1b1c20', { roughness: 0.5 });
  const checks = [];
  for (let i = 0; i < 18; i++)
    checks.push(box(0.11, 0.1, 1.79, -1.95 + i * 0.22, 0.74 + (i % 2) * 0.1));
  const trim = mesh(
    mergeGeometries([
      ...checks,
      box(0.16, 0.16, 1.74, -2.4, 0.4),
      box(0.16, 0.16, 1.74, 2.38, 0.4),
      box(0.06, 0.2, 0.8, -2.44, 0.66),
      ...[-0.42, 0.42].map((x) => box(0.05, 0.92, 1.79, x, 0.45)),
      box(0.05, 0.42, 1.82, -0.25, 1.02),
    ]),
    dark,
  );
  const lights = mesh(
    mergeGeometries([-0.6, 0.6].map((z) => box(0.07, 0.16, 0.32, -2.42, 0.68, z))),
    std('#fff', { emissive: '#fff2cc', emissiveIntensity: 0.7 }),
  );
  return group(
    trim,
    lights,
    body,
    windows,
    sign,
    wheels(
      [
        [-1.45, 0.82],
        [1.45, 0.82],
        [-1.45, -0.82],
        [1.45, -0.82],
      ],
      0.34,
      0.24,
    ),
  );
}
function bus() {
  const paint = std('#2b6fc4', { roughness: 0.3 });
  const panes = [];
  for (let i = 0; i < 8; i++) panes.push(box(1.0, 0.75, 2.56, -4.2 + i * 1.18, 1.75));
  return group(
    mesh(box(11, 2.55, 2.5, 0, 0.5), paint),
    mesh(box(10.6, 0.16, 2.3, 0, 3.05), std('#fbe9c0')),
    mesh(box(11.04, 0.3, 2.54, 0, 1.2), std('#f6f3ea')),
    mesh(
      mergeGeometries([
        box(11.2, 0.22, 2.6, 0, 0.42),
        ...[-3.4, 3.6].map((x) => box(1.36, 0.72, 2.53, x, 0.5)),
        ...[-1.9, 1.9].map((x) => box(1.1, 2.1, 2.53, x, 0.55)),
      ]),
      std('#1c1d22'),
    ),
    mesh(
      mergeGeometries(
        [-0.9, 0.9].flatMap((z) => [-5.52, 5.52].map((x) => box(0.08, 0.26, 0.4, x, 0.8, z))),
      ),
      std('#fff', { emissive: '#fff2cc', emissiveIntensity: 0.6 }),
    ),
    mesh(mergeGeometries([...panes, box(0.1, 1.1, 2.2, 5.48, 1.6)]), glass()),
    wheels(
      [
        [-3.4, 1.16],
        [3.6, 1.16],
        [-3.4, -1.16],
        [3.6, -1.16],
      ],
      0.52,
      0.32,
    ),
  );
}
function lamp() {
  const arm = new THREE.TorusGeometry(0.7, 0.05, 10, 24, Math.PI / 2)
    .rotateZ(Math.PI / 2)
    .translate(0.7, 5.4, 0);
  return group(
    mesh(
      mergeGeometries(
        [tube(0.07, 0.12, 5.4), tube(0.18, 0.2, 0.5), arm].map((g) => g.toNonIndexed()),
      ),
      std('#22343a', { metalness: 0.5 }),
    ),
    mesh(
      new THREE.SphereGeometry(0.24, 24, 16).translate(0.7, 6, 0),
      std('#fff', { emissive: '#ffe1a0', emissiveIntensity: 1.6 }),
    ),
  );
}
export function house(tint) {
  const roof = new THREE.CylinderGeometry(0.01, 6.6, 3.4, 4, 1)
    .rotateY(Math.PI / 4)
    .scale(1.05, 1, 0.9)
    .translate(0, 7.4, 0);
  const panes = [];
  for (const y of [1.3, 3.8])
    for (const x of [-2.6, 0, 2.6]) if (y > 2 || x) panes.push(box(1.1, 1.3, 8.1, x, y));
  const frames = [];
  for (const y of [1.2, 3.7])
    for (const x of [-2.6, 0, 2.6]) if (y > 2 || x) frames.push(box(1.35, 1.55, 8.06, x, y - 0.02));
  return group(
    mesh(box(8.4, 5.8, 8), std(tint)),
    mesh(roof, std('#8d3b2c', { flatShading: true })),
    mesh(mergeGeometries(frames), std('#fff')),
    mesh(mergeGeometries(panes), glass()),
    mesh(box(1.2, 2.2, 8.14, 0, 0), std('#2c5d73')),
    mesh(box(0.9, 2.4, 0.9, 2.4, 6.6, 1), std('#a35341')),
  );
}
export function church() {
  const stone = std('#e9dcc3');
  const slate = std('#4f6476', { flatShading: true });
  const roof = new THREE.CylinderGeometry(6.6, 6.6, 20, 3, 1)
    .rotateX(-Math.PI / 2)
    .rotateY(Math.PI / 2)
    .scale(1, 0.75, 0.92)
    .translate(-6, 12.4, 0);
  const panes = [-13, -9, -5, -1].map((x) => box(1.3, 5, 10.2, x, 2.5));
  return group(
    mesh(box(20, 10, 10, -6), stone),
    mesh(roof, slate),
    mesh(box(7, 21, 7, 7), stone),
    mesh(new THREE.ConeGeometry(5.1, 14, 4).rotateY(Math.PI / 4).translate(7, 28, 0), slate),
    mesh(mergeGeometries([...panes, box(2, 4, 7.2, 7, 14)]), glass()),
    mesh(mergeGeometries([box(0.35, 3, 0.35, 7, 35), box(0.35, 0.35, 1.7, 7, 36.6)]), chrome()),
  );
}

/** Walls with rows of windows, some of them lit; the rows follow the real size of the house. */
/** 1 at night: far more windows are lit. Set it before the first picture. */
export const NIGHT = { value: 0 };

export function facade(color = '#ffffff') {
  const material = std(color, { roughness: 0.75 });
  material.onBeforeCompile = (s) => {
    s.uniforms.night = NIGHT;
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vWall; varying vec3 vFlat; varying float vSeed;',
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec3 size = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); vSeed = fract(instanceMatrix[3].x*.137+instanceMatrix[3].z*.071);
        #else
          vec3 size = vec3(1.); vSeed = .3;
        #endif
        vWall = position * size; vFlat = normal;`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vWall; varying vec3 vFlat; varying float vSeed; float h2(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); } float pane; float lit; uniform float night;',
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        { vec2 q = vec2(abs(vFlat.x) > .5 ? vWall.z : vWall.x, vWall.y) / vec2(3.4, 3.9);
          vec2 f = fract(q), w = fwidth(q); vec2 e = max(w, vec2(.03));
          vec2 m = smoothstep(vec2(.2)-e, vec2(.2)+e, f) * (1. - smoothstep(vec2(.8)-e, vec2(.8)+e, f));
          pane = mix(m.x*m.y, .36, clamp(max(w.x,w.y)*1.4-.35, 0., 1.)) * step(abs(vFlat.y), .5);
          lit = step(mix(.93,.52,night), h2(floor(q)+vSeed*91.)) * pane * (1.-clamp(max(w.x,w.y)*1.4-.35,0.,1.));
          lit = mix(lit, .4*pane, night*clamp(max(w.x,w.y)*1.4-.35,0.,1.));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.09,.14,.2), pane*.85); }`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        'float roughnessFactor = mix(roughness, .12, pane);',
      )
      .replace(
        '#include <emissivemap_fragment>',
        'totalEmissiveRadiance += vec3(1.,.72,.35) * lit * mix(.55, 1.5, night);',
      );
  };
  return material;
}

export function empire() {
  const tiers = [
    [130, 57, 0, 26],
    [104, 50, 26, 60],
    [82, 44, 86, 40],
    [58, 40, 126, 195],
    [46, 34, 321, 30],
    [34, 26, 351, 30],
  ];
  // Three metres to a floor on a tower this high would shimmer: the walls carry long ribs instead.
  const walls = mergeGeometries(tiers.map(([d, w, y, h]) => box(w, h, d, 0, y)));
  const steel = std('#d5d9df', { metalness: 0.7, roughness: 0.3 });
  const ribs = [];
  for (const [d, w, y, h] of tiers)
    for (let i = 0; i <= Math.round(d / 7); i++)
      ribs.push(box(w + 2.6, h, 2.4, 0, y, -d / 2 + (i * d) / Math.round(d / 7)));
  return group(
    mesh(walls, facade('#d8c6a4')),
    mesh(mergeGeometries(ribs), std('#e9dcc0')),
    mesh(
      mergeGeometries([
        tube(7, 10, 26, 0, 381),
        tube(4.5, 7, 10, 0, 407),
        tube(0.8, 2.6, 34, 0, 417, 0),
      ]),
      steel,
    ),
  );
}

/** Props with the domino they stand next to: [thing, domino, forward, sideways, turn]; both in its heights. */
const PROPS = [
  [rice, 1, -0.75, 1.15, 0.5],
  [coin, 5, 0.4, -0.75, 0.5],
  [mug, 8, 0.6, -1.0, 0.6],
  [ball, 10, 0.5, -1.05, 0],
  [chair, 14, 0.4, -1.05, -0.5],
  [hydrant, 14, 1.1, 0.75, 0.6],
  [taxi, 16, 0.6, -1.5, 0.12],
  [bus, 17, 1.5, -1.5, 0.05],
  [lamp, 18, 0.35, -0.75, 0.3],
  [() => house('#f1e2c4'), 19, 0.5, -1.35, 0.1],
  [() => house('#c9dfe2'), 20, 0.6, -1.25, -0.06],
  [church, 22, 0.7, -1.15, 0.2],
];

export function makeWorld() {
  const all = [];
  for (const [make, i, dx, dz, turn] of PROPS) {
    const thing = make();
    thing.position.set(foot(i) + dx * height(i), 0, dz * height(i));
    thing.rotation.y = turn;
    all.push({ thing, i, x: thing.position.x, size: height(i) });
  }
  const tower = empire();
  return { props: all, tower };
}

/** Trees, blocks and towers, bigger the further the chain has come. `free` says whether a place may be built on. */
export function makeCity(free) {
  const holder = new THREE.Group();
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const c = new THREE.Color();
  const walls = [
    '#d9c3a0',
    '#b9705a',
    '#c9ccd2',
    '#8fa3b5',
    '#e6d9c4',
    '#a98f7c',
    '#7f8fa0',
    '#cfa98a',
  ];
  const houses = [];
  const trees = [];
  // From the garden to the sea of houses: the grid gets wider as the chain grows.
  for (const [step, from, to, low, high] of [
    [9, 14, 100, 0, 0],
    [34, 70, 420, 9, 26],
    [74, 380, 3300, 30, 150],
    [74, -2358, 380, 20, 70],
  ]) {
    const wide = step > 60 ? 3300 : to;
    for (let x = from; x < to; x += step)
      for (let z = -Math.ceil((wide * 0.9) / step) * step; z < wide * 0.75; z += step) {
        if (from < 0 && Math.abs(z) < 450) continue;
        const a = hash(x, z);
        const px = x + (hash(z, x) - 0.5) * step * 0.2;
        const h =
          low +
          (high - low) * a ** 2 * (step > 60 ? 1 + 1.2 * Math.exp(-(((x - 900) / 420) ** 2)) : 1);
        const w = step * (0.5 + 0.2 * hash(x + 5, z));
        if (high && a > 0.12 && free(px, z, w * 0.75, h))
          houses.push([px, z, w, h, step * (0.5 + 0.2 * hash(x, z + 9))]);
        else if (step < 60 && hash(x + 1, z + 1) > 0.45) {
          const s = 3.2 + 4 * hash(x + 2, z);
          if (free(px, z, s * 0.4, s)) trees.push([px, z, s]);
        }
      }
  }
  const blocks = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
    facade(),
    houses.length,
  );
  const tops = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
    std('#8b8178'),
    houses.length,
  );
  houses.forEach(([x, z, w, h, d], i) => {
    blocks.setMatrixAt(i, m.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(w, h, d)));
    blocks.setColorAt(i, c.set(walls[Math.floor(hash(x, z + 3) * walls.length)]));
    tops.setMatrixAt(
      i,
      m.compose(
        new THREE.Vector3(x + w * 0.1, h, z),
        q,
        new THREE.Vector3(w * 0.45, 2.5 + h * 0.06, d * 0.5),
      ),
    );
  });
  const crown = mergeGeometries([
    new THREE.IcosahedronGeometry(0.3, 2).translate(0, 0.62, 0),
    new THREE.IcosahedronGeometry(0.22, 2).translate(0.18, 0.5, 0.06),
    new THREE.IcosahedronGeometry(0.21, 2).translate(-0.15, 0.47, -0.1),
    new THREE.IcosahedronGeometry(0.19, 2).translate(0.02, 0.8, 0.05),
  ]);
  const leaves = new THREE.InstancedMesh(crown, std('#ffffff', { roughness: 0.9 }), trees.length);
  const trunks = new THREE.InstancedMesh(
    tube(0.03, 0.045, 0.45, 0, 0, 0, 8),
    std('#5b4030'),
    trees.length,
  );
  trees.forEach(([x, z, s], i) => {
    m.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(s, s, s));
    leaves.setMatrixAt(i, m);
    trunks.setMatrixAt(i, m);
    leaves.setColorAt(i, c.setHSL(0.24 + 0.07 * hash(x, z), 0.5, 0.26 + 0.1 * hash(z, x)));
  });
  for (const o of [blocks, tops, leaves, trunks]) {
    o.castShadow = o.receiveShadow = true;
    o.frustumCulled = false;
    holder.add(o);
  }
  return holder;
}

/** Nothing may stand where a domino falls. */
export const inTheWay = (x, z, r) => {
  const h = Math.max(0.005, (x + r) / 1.55);
  return x - r < foot(COUNT) + height(COUNT) * 1.4 && Math.abs(z) - r < h * WIDE * 0.5 * 1.25;
};
