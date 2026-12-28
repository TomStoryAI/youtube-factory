/** Film 022: the cat makes the hamster's wheel faster and faster, until he stops it with one paw. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { hash } from '/domino/city.js';
import { lens, stage } from '/last/lens.js';
import { recorder } from '/race/encode.js';
import { sittingCat } from '/table/cat.js';
import { WOOD } from '/table/things.js';
import { kitchen } from '/table/worlds.js';
import { makeHamster } from './hamster.js';
import {
  AGAIN,
  catRate,
  catTurns,
  clamp,
  HOT,
  heat,
  LEAP,
  lerp,
  PUSHES,
  pawAround,
  running,
  SECONDS,
  SPIN,
  STOP,
  STORM,
  smooth,
  speed,
  strides,
  wheelTurns,
} from './model.mjs';
import { makeWheel } from './wheel.js';

const [W, H] = [1080, 1920];
const TAU = Math.PI * 2;
const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const renderer = stage(W, H);
const scene = new THREE.Scene();
{
  const s = new THREE.Scene();
  s.background = new THREE.Color('#4a4038');
  for (const [x, y, z, w, h, c, k] of [
    [-6, 6, 5, 5, 4, '#fff0d8', 8],
    [7, 4, 4, 2, 6, '#cfe4ff', 5],
    [0, 9, 0, 6, 6, '#ffe9cf', 2.5],
  ]) {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(c).multiplyScalar(k),
        side: THREE.DoubleSide,
      }),
    );
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    s.add(m);
  }
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(s, 0.02).texture;
  scene.environmentIntensity = 0.6;
}
const key = new THREE.DirectionalLight('#ffe6bd', 2.5);
const cool = new THREE.DirectionalLight('#9fc0ff', 1.1);
for (const [light, size] of [
  [key, 4096],
  [cool, 2048],
]) {
  light.castShadow = true;
  light.shadow.mapSize.set(size, size);
  light.shadow.bias = -0.0006;
  light.shadow.normalBias = 0.03;
}
const lights = [
  { light: key, dir: v(-0.6, 0.8, 0.9), wide: 0.2, centre: v(0, 3, -2), reach: 15 },
  { light: cool, dir: v(0.9, 0.7, 0.1), wide: 0.5, centre: v(0, 3, -2), reach: 15 },
];
// Light that comes back from the table, otherwise chins turn grey.
scene.add(new THREE.HemisphereLight('#dfeaff', '#ffcf9f', 0.6));

const CAT = 5;
const room = kitchen();
room.scale.setScalar(CAT);
room.position.set(0, -1.15 * CAT, -5);
room.traverse((o) => {
  // A blue sky behind both; the garden's green ate the words.
  if (!o.material?.isMeshBasicMaterial) return;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const s = c.getContext('2d');
  const f = s.createLinearGradient(0, 0, 0, 256);
  f.addColorStop(0, '#2f86e8');
  f.addColorStop(1, '#a9dcff');
  s.fillStyle = f;
  s.fillRect(0, 0, 256, 256);
  o.material.map = new THREE.CanvasTexture(c);
  o.material.map.colorSpace = THREE.SRGBColorSpace;
  o.material.color.setScalar(1.1);
});
const table = new THREE.Mesh(new RoundedBoxGeometry(60, 0.5, 14, 5, 0.12), WOOD());
table.position.set(0, -0.25, -2);
table.receiveShadow = true;
scene.add(room, table);

const cat = sittingCat(SECONDS);
// Mirrored: it uses its right paw, which is on the left in the picture.
cat.holder.scale.set(-CAT, CAT, CAT);
// Lighter skin under the fur, otherwise the white parts look dirty.
const DIRTY = new THREE.Color('#8a6a50').getHex();
cat.holder.traverse((o) => {
  if (o.isMesh && !o.isInstancedMesh && o.material.color?.getHex() === DIRTY)
    o.material.color.set('#d8bda2');
});
/** It spins about its own middle. */
const top = new THREE.Group();
top.position.set(-0.4, 0, -6.8);
const HOLD = v(-2.1, 0, -2.2);
cat.holder.position.copy(HOLD).sub(top.position);
top.add(cat.holder);
const eyes = cat.eyes.map((eye) => ({ eye, home: eye.rotation.clone() }));

const WHEEL = 2.15;
const AXLE = v(0.5, 0, 2.1);
const wheel = makeWheel();
AXLE.y = wheel.height * WHEEL;
wheel.holder.scale.setScalar(WHEEL);
const SIZE = 2.08;
const hamster = makeHamster();
hamster.holder.scale.setScalar(SIZE);
hamster.holder.rotation.y = Math.PI / 2;
const FLOOR = AXLE.y - 0.985 * WHEEL;
scene.add(top, wheel.holder, hamster.holder);

// Sunflower seeds: they lie there, fly round the wheel, and drop when it stops.
const SEEDS = 34;
const seedMaterial = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#2b2622';
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#f4ead6';
  for (let i = 0; i < 8; i++) g.fillRect(i * 16, 0, 5, 128);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map, roughness: 0.5 });
})();
const seeds = new THREE.InstancedMesh(
  new THREE.SphereGeometry(1, 24, 18).scale(0.095, 0.21, 0.055),
  seedMaterial,
  SEEDS,
);
seeds.castShadow = seeds.receiveShadow = true;
seeds.frustumCulled = false;
scene.add(seeds);
const helper = new THREE.Object3D();
function placeSeeds(t) {
  const up = STORM;
  // Turns of the storm since it began; it stands still from the moment he stops the wheel.
  const flown = Math.max(0, Math.min(t, STOP) - up);
  for (let i = 0; i < SEEDS; i++) {
    const r = (k) => hash(i * 3.7, k);
    const spin = (after) => -(0.9 + 0.5 * r(4)) * after * 5.2 - r(5) * TAU;
    // They come down on the side they are on, never across his fur.
    const side = Math.cos(spin(STOP - up)) < 0 ? -1 : 1;
    const home = v(AXLE.x + side * (1.45 + 1.5 * r(1)), 0.06, 3.1 + 1.1 * r(2));
    const start = 0.55 * r(3);
    const lift = smooth(start, start + 0.7, flown);
    const angle = spin(flown);
    const far = 2.75 + 1.25 * r(6) + 0.2 * Math.sin(flown * 5 + i);
    const at = home
      .clone()
      .lerp(
        v(AXLE.x + far * Math.cos(angle), AXLE.y + 0.5 + far * Math.sin(angle), 1.2 + 2.6 * r(7)),
        lift,
      );
    let calm = 1 - lift;
    if (t > STOP) {
      const d = t - STOP - 0.12 * r(8);
      const high = at.y;
      const land = Math.sqrt((2 * Math.max(0.01, high - 0.06)) / 26);
      const k = clamp(d / land);
      at.lerp(home, k);
      const after = Math.max(0, d - land);
      at.y =
        k < 1
          ? high - 13 * Math.max(0, d) ** 2
          : 0.06 + 0.35 * Math.abs(Math.sin(after * 13)) * Math.exp(-after * 9);
      calm = smooth(0.6, 1.3, d / land);
    }
    at.y = Math.max(0.06, at.y);
    const w = flown * (9 + 9 * r(9));
    helper.position.copy(at);
    helper.rotation.set(
      lerp(w, Math.PI / 2, calm),
      lerp(w * 0.7, 0, calm),
      lerp(w * 1.3, r(10) * TAU, calm),
    );
    helper.updateMatrix();
    seeds.setMatrixAt(i, helper.matrix);
  }
  seeds.instanceMatrix.needsUpdate = true;
}

// Sparks leave the rim where it is hottest.
const SPARKS = 90;
const sparks = new THREE.InstancedMesh(
  new THREE.SphereGeometry(1, 10, 8),
  new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 2.2, 0.5) }),
  SPARKS,
);
sparks.frustumCulled = false;
scene.add(sparks);
function placeSparks(t) {
  const hot = HOT + 0.1;
  for (let i = 0; i < SPARKS; i++) {
    const life = 0.55;
    const phase = (t - hot) / life + i / SPARKS;
    const born = t - (phase - Math.floor(phase)) * life;
    const d = t - born;
    const on = born > hot && born < STOP;
    const n = Math.floor(phase) * 97 + i;
    const a = -Math.PI * (0.2 + 0.75 * hash(n, 1));
    // Clockwise: at the bottom the rim runs to the left.
    const go = v(Math.sin(a), -Math.cos(a), 0).multiplyScalar(9 + 8 * hash(n, 2));
    helper.position.set(
      AXLE.x + Math.cos(a) * 2.35 + go.x * d,
      Math.max(0.05, AXLE.y + Math.sin(a) * 2.35 + go.y * d - 9 * d * d),
      AXLE.z + (hash(n, 3) - 0.5) * 1.6 + 5 * (hash(n, 4) - 0.35) * d,
    );
    helper.rotation.set(0, 0, 0);
    helper.scale.setScalar(on ? 0.05 * (1 - d / life) : 0);
    helper.updateMatrix();
    sparks.setMatrixAt(i, helper.matrix);
  }
  helper.scale.setScalar(1);
  sparks.instanceMatrix.needsUpdate = true;
}

// The speed itself: a glowing streak that leaves his paw, runs round the rim and up the cat's arm.
const TRAIL = 70;
const trail = new THREE.InstancedMesh(
  new THREE.SphereGeometry(1, 14, 10),
  new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 2.5, 0.5) }),
  TRAIL,
);
trail.frustumCulled = false;
const glow = new THREE.PointLight('#ffa850', 0, 9, 1.6);
scene.add(trail, glow);
/** Where the streak is at a moment: on the rim, then on top of the arm. */
function leapAt(t) {
  const start = -0.35;
  const { angle } = pawAround(LEAP.paw);
  const end = (angle * Math.PI) / 180;
  const u = clamp((t - LEAP.from) / (LEAP.paw - LEAP.from));
  const a = lerp(start, end, u * u * (3 - 2 * u));
  const rim = 1.05 * WHEEL;
  const at = v(AXLE.x + rim * Math.cos(a), AXLE.y + rim * Math.sin(a), AXLE.z + 0.45);
  const w = clamp((t - LEAP.paw) / (LEAP.body - LEAP.paw));
  if (w <= 0) return at;
  const on = (p, q, r, k) =>
    p
      .clone()
      .multiplyScalar((1 - k) ** 2)
      .addScaledVector(q, 2 * k * (1 - k))
      .addScaledVector(r, k * k);
  return on(at, v(-3.0, 5.0, 3.6), v(-1.3, 4.6, -2.0), w);
}
function placeTrail(t) {
  const alive = t > LEAP.from && t < LEAP.body + 0.12;
  const head = leapAt(Math.min(t, LEAP.body));
  glow.position.copy(head).add(v(0, 0.2, 1));
  // Weak near him, otherwise his eyes turn red.
  glow.intensity = alive ? lerp(5, 34, smooth(LEAP.paw - 0.12, LEAP.paw + 0.08, t)) : 0;
  for (let i = 0; i < TRAIL; i++) {
    const k = i / TRAIL;
    const then = t - k * 0.13;
    const on = alive && then > LEAP.from && then < LEAP.body;
    helper.position.copy(leapAt(then));
    helper.rotation.set(0, 0, 0);
    helper.scale.setScalar(on ? 0.2 * (1 - k) ** 0.8 : 0);
    helper.updateMatrix();
    trail.setMatrixAt(i, helper.matrix);
  }
  helper.scale.setScalar(1);
  trail.instanceMatrix.needsUpdate = true;
}

// Stars go round a dizzy head.
const stars = new THREE.Group();
{
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const [a, r] = [(i / 10) * TAU + Math.PI / 2, i % 2 ? 0.17 : 0.38];
    s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  const g = new THREE.ExtrudeGeometry(s, {
    depth: 0.08,
    bevelSize: 0.05,
    bevelThickness: 0.05,
    bevelSegments: 4,
  }).translate(0, 0, -0.04);
  const gold = new THREE.MeshPhysicalMaterial({
    color: '#ffc928',
    roughness: 0.3,
    clearcoat: 1,
    emissive: '#ff9a00',
    emissiveIntensity: 0.35,
  });
  for (let i = 0; i < 5; i++) {
    const m = new THREE.Mesh(g, gold);
    m.castShadow = true;
    stars.add(m);
  }
}
scene.add(stars);
const DIZZY = { from: SPIN.end - 0.45, to: SECONDS - 0.75 };

/** Everything that moves, at one moment. */
function act(t) {
  const h = heat(t);
  const wild = clamp((h - 2) / 2);
  const turned = wheelTurns.at(t);
  const buzz = (k, f) => Math.sin(t * f * TAU + k * 2.1);
  // The table rattles from the second push on.
  const rattle = 0.012 * wild + 0.02 * clamp(h - 3);
  wheel.holder.position.set(
    AXLE.x + rattle * buzz(1, 27),
    AXLE.y + rattle * Math.abs(buzz(2, 31)),
    AXLE.z,
  );
  wheel.turning.rotation.z = -turned * TAU;
  wheel.heat(clamp(h - 3) ** 1.5 * (0.85 + 0.15 * buzz(3, 9)));

  // The hamster gets calmer the faster it goes.
  const hum = smooth(HOT + 0.75, HOT + 0.95, t) * (1 - smooth(STOP - 1.05, STOP - 0.9, t));
  const raise = smooth(STOP - 0.8, STOP - 0.5, t);
  const tap = smooth(STOP - 0.1, STOP, t);
  const done = smooth(STOP + 1.0, STOP + 1.5, t);
  const wind = clamp((h - 1.2) / 1.6) * (1 - hum * 0.35);
  const blink = (at) => 1 - Math.min(1, Math.abs(t - at) / 0.07);
  const shut = Math.max(hum, blink(3.8), blink(5.4), blink(10.4), blink(13.4));
  const hand =
    raise > 0 && done < 1
      ? [
          lerp(lerp(lerp(-0.17, -0.42, raise), -0.34, tap), -0.17, done),
          lerp(lerp(lerp(0.05, 0.6, raise), 0.36, tap), 0.05, done),
          lerp(lerp(lerp(0.32, 0.8, raise), 0.79, tap), 0.32, done),
        ]
      : undefined;
  const sway = hum * Math.sin((t - 7) * TAU * 1.1);
  hamster.holder.position.set(
    AXLE.x + rattle * 0.6 * buzz(5, 27),
    FLOOR + rattle * 0.8 * Math.abs(buzz(6, 31)),
    AXLE.z,
  );
  hamster.pose({
    stride: strides.at(t),
    run:
      running(t) * (1 - smooth(STOP - 0.9, STOP - 0.65, t) * (1 - smooth(AGAIN, AGAIN + 0.4, t))),
    turn: [-0.95 - 0.12 * raise * (1 - done), 0.08 + 0.05 * hum + 0.04 * raise],
    tilt: -0.05 + 0.1 * sway + 0.1 * raise * (1 - done),
    shut,
    puff: wind * (0.75 + 0.25 * buzz(4, 13)),
    hand,
  });

  // The paw goes round the wheel.
  const { angle, off } = pawAround(t);
  const a = (angle * Math.PI) / 180;
  const contact = clamp(1 - off / 0.3) * clamp((h - 3) * 2);
  const r = (1.045 + 0.045) * WHEEL + 0.5 + off * WHEEL * 0.6 + 0.05 * contact * buzz(7, 33);
  const local = (x, y, z) => [(HOLD.x - x) / CAT, y / CAT, (z - HOLD.z) / CAT];
  const rest = local(AXLE.x + r * Math.cos(a), AXLE.y + r * Math.sin(a), AXLE.z + 0.05);
  const c = catRate(t);
  // The speed runs up the arm before the whole cat turns.
  const pulse =
    smooth(LEAP.paw - 0.03, LEAP.paw + 0.05, t) * (1 - smooth(SPIN.from + 0.1, SPIN.top, t));
  rest[1] += 0.035 * pulse * buzz(8, 21);
  const flung = clamp(c / 2.5);
  // Like a skater: the paw flies outwards.
  const at = rest.map((x, i) => lerp(x, [1.15, 1.2, -0.45][i], flung));
  const dizzy = smooth(DIZZY.from, DIZZY.from + 0.3, t) * (1 - smooth(DIZZY.to - 0.2, DIZZY.to, t));
  const w = t * TAU * 1.05;
  const near = (from, to, x = 0.2) => smooth(from, from + x, t) * (1 - smooth(to - x, to, t));
  const joy = near(STORM + 0.3, HOT - 0.2);
  // At both ends of the loop it looks at us: a secret between it and the viewer.
  const secret = Math.max(1 - smooth(0.4, 0.62, t), smooth(SECONDS - 0.95, SECONDS - 0.65, t));
  const shock = near(LEAP.paw - 0.1, SPIN.from + 0.4, 0.08);
  cat.pose({
    at,
    press: 0.4,
    look: [
      lerp(-0.1, -0.02, secret) + 0.16 * dizzy * Math.sin(w),
      lerp(-0.3, 0.0, secret) + 0.1 * joy + 0.12 * shock + 0.14 * dizzy * Math.cos(w) + 0.1 * flung,
    ],
    sly: 0.42 * secret + 0.3 * joy,
    lid: clamp(
      lerp(0.16, 0.3, secret) -
        0.14 * joy -
        0.2 * shock +
        0.22 * dizzy -
        0.2 * flung +
        blink(3.6) * 0.8,
    ),
    tilt:
      -0.05 +
      0.13 * joy * Math.sin(t * 9) +
      0.2 * dizzy * Math.sin(w + 0.8) +
      0.05 * pulse * buzz(9, 19),
    t,
    bob: 0.02 * wild * Math.abs(buzz(10, 23)),
  });
  for (const [i, { eye, home }] of eyes.entries()) {
    const roll = dizzy * 0.55;
    const s = i ? 1 : -1;
    eye.rotation.set(
      home.x + roll * Math.sin(t * 11 * s + i * 2),
      home.y + roll * Math.cos(t * 11 * s + i * 2),
      0,
    );
  }
  top.rotation.y = catTurns.at(t) * TAU;
  const lift = smooth(SPIN.from, SPIN.top + 0.3, t) * (1 - smooth(SPIN.slow, SPIN.end - 0.2, t));
  top.position.y = 0.75 * lift + 0.1 * lift * Math.sin(t * 17);
  top.rotation.z = 0.05 * lift * Math.sin(t * 8) + 0.05 * pulse * buzz(11, 17);
  top.scale.set(1 - 0.05 * lift, 1 + 0.07 * lift, 1 - 0.05 * lift);

  stars.visible = dizzy > 0.02;
  stars.position.set(-0.4, 10.3, -6.6);
  stars.children.forEach((m, i) => {
    const q = (i / 5) * TAU + t * 5.2;
    m.position.set(Math.cos(q) * 3.1, 0.3 * Math.sin(q * 2), Math.sin(q) * 2.4);
    m.rotation.y = t * 4 + i;
    m.scale.setScalar(1.5 * dizzy);
  });
  placeSeeds(t);
  placeSparks(t);
  placeTrail(t);
}

const WIDE = {
  from: v(0.1, 4.7, 21),
  look: v(-0.05, 5.15, 0),
  focus: v(0, 3, 2.6),
  open: 0.12,
  fov: 34,
};
const NEAR = {
  from: v(0.6, 4.2, 17),
  look: v(0.2, 4.35, 0),
  focus: v(0, 3, 2.8),
  open: 0.1,
  fov: 33,
};
const HIM = {
  from: v(2.4, 2.7, 13.5),
  look: v(0.95, 2.5, 2),
  focus: v(1, 2, 3),
  open: 0.07,
  fov: 27,
};
const FACE = {
  from: v(2.7, 2.5, 12),
  look: v(1.45, 2.1, 2),
  focus: v(1.2, 2, 3),
  open: 0.05,
  fov: 25.5,
};
const CATFACE = {
  from: v(-0.6, 7.2, 16),
  look: v(-0.5, 7.0, -5),
  focus: v(-0.4, 7, -3),
  open: 0.2,
  fov: 28,
};
const BACK = {
  from: v(0.1, 5.6, 23),
  look: v(-0.1, 5.7, 0),
  focus: v(0, 4, -2),
  open: 0.12,
  fov: 36,
};
const mix = (a, b, k) => ({
  from: a.from.clone().lerp(b.from, k),
  look: a.look.clone().lerp(b.look, k),
  focus: a.focus.clone().lerp(b.focus, k),
  fov: lerp(a.fov, b.fov, k),
  open: lerp(a.open, b.open, k),
});
/** [until, from this view, to that view] */
const CUTS = [
  [3.35, WIDE, NEAR],
  [4.15, HIM, FACE],
  [5.15, NEAR, WIDE],
  [5.65, CATFACE, CATFACE],
  [6.75, WIDE, NEAR],
  [8.15, HIM, FACE],
  [LEAP.from - 0.02, FACE, FACE],
  [SECONDS, BACK, WIDE],
];
/** The first taps come quickly; each one takes the camera a step closer. */
const closer = (t) =>
  PUSHES.slice(0, 3).reduce((k, { at }) => k + smooth(at - 0.12, at + 0.3, t) / 3, 0);
function view(frame, t) {
  const n = CUTS.findIndex(([to]) => frame < to);
  const [to, a, b] = CUTS[n];
  const from = n ? CUTS[n - 1][0] : 0;
  const k =
    n === CUTS.length - 1 ? smooth(12.2, SECONDS - 0.3, t) : clamp((t - from) / (to - from));
  const s = mix(a, b, n === 0 ? closer(t) : k);
  // Every hit goes through the camera, and at full speed everything trembles.
  let shake = 0.01 * clamp(heat(t) - 2) + 0.025 * clamp(heat(t) - 3);
  PUSHES.forEach((p, i) => {
    const d = t - p.at;
    if (d > 0) shake += 0.036 * (i + 1) * Math.exp(-d * 9);
  });
  const q = t * TAU;
  const d = v(Math.sin(q * 13) + Math.sin(q * 21.3), Math.sin(q * 17 + 1) + Math.sin(q * 23.7), 0);
  s.look.addScaledVector(d, shake);
  s.from.addScaledVector(d, shake * 0.5);
  return s;
}

let frame = 0;
const draw = lens({
  renderer,
  scene,
  W,
  H,
  SECONDS,
  SAMPLES: 44,
  lights,
  place: (t) => {
    act(t);
    return view(frame, t);
  },
});

const canvas = document.createElement('canvas');
canvas.width = W;
canvas.height = H;
const g = canvas.getContext('2d');
function line(text, y, big, colour, { alpha = 1, pop = 0 } = {}) {
  if (alpha <= 0) return;
  g.save();
  g.globalAlpha = alpha;
  g.translate(W / 2, y);
  g.scale(1 + pop, 1 + pop);
  g.font = `900 ${big}px "Arial Black", Arial`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  g.lineWidth = big * 0.2;
  g.strokeStyle = '#141a33';
  g.shadowColor = 'rgba(0,0,0,.45)';
  g.shadowBlur = big * 0.2;
  g.strokeText(text, 0, 0);
  g.shadowBlur = 0;
  g.fillStyle = colour;
  g.fillText(text, 0, 0);
  g.restore();
}
const kmh = (x) => `${Math.round(x).toLocaleString('en-US')} km/h`;
/** Two or three valid digits while it climbs, otherwise nobody can read it. */
const calm = (x) => {
  const step = 10 ** Math.max(0, Math.floor(Math.log10(Math.max(1, x))) - 1);
  return Math.round(x / step) * step;
};
function words(t) {
  const n = PUSHES.findLastIndex((p) => t >= p.at);
  const popped = (d) => (d > 0 ? 0.28 * Math.exp(-d * 11) * Math.cos(d * 26) : 0);
  if (t < STOP) {
    if (n < 0) {
      line('HE TRUSTS ME.', 235, 112, '#ffffff');
      line('5 km/h', 365, 84, '#ffd23c');
      return;
    }
    const d = t - PUSHES[n].at;
    line(kmh(calm(speed(t))), 235, 128, n === PUSHES.length - 1 ? '#ff6a3c' : '#ffd23c', {
      pop: popped(d),
    });
    line(PUSHES[n].says, 352, 53, '#ffffff', { alpha: smooth(0.08, 0.2, d) });
    return;
  }
  if (t < SPIN.from) return line('0 km/h', 235, 128, '#ffffff', { pop: popped(t - STOP) });
  const back = smooth(SECONDS - 0.92, SECONDS - 0.84, t);
  if (t < SECONDS - 0.9) {
    const x = 50_000 * clamp(catRate(t) / 7.2);
    line('CAT:', 190, 84, '#ffffff', { pop: popped(t - SPIN.from) });
    line(kmh(calm(x)), 310, 128, '#ff6a3c');
  }
  line('HE TRUSTS ME.', 235, 112, '#ffffff', { alpha: back });
  line('5 km/h', 365, 84, '#ffd23c', { alpha: back });
}
function picture(t) {
  frame = t;
  draw(t);
  g.drawImage(renderer.domElement, 0, 0);
  words(t);
}

window.seconds = SECONDS;
window.piece = 240;
window.still = (t) => {
  picture(t);
  return canvas.toDataURL('image/jpeg', 0.92).split(',')[1];
};
window.thumbnail = () => window.still(0.05);
recorder(canvas, picture);
window.ready = true;
