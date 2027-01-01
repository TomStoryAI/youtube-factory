/**
 * Where the arms of the giant are, and where her head and her ears are. Arms go round the outside of the head, never behind an ear,
 * so a paw can leave and come back without passing one. In her own measure: the paws hold on at the origin, she looks along +z.
 */
import * as THREE from 'three';
import { DROP } from './model.mjs';

const v = (x, y, z) => new THREE.Vector3(x, y, z);
export const NECK = [0, -0.5 - DROP, 0.265];
/** From the measure of the kit's head into hers. */
const FACE = { at: [0, 0.1, 0.03], scale: 7.2 };
/** How far each paw is from the middle of what it holds. */
export const GRIP = 0.0535;
/** Half the thickness of an arm; u runs from the paw to the shoulder. */
export const arm = (u) => 0.045 + 0.033 * u;

/** From the paw to the shoulder, for the right arm; the left one is its mirror. */
const POSES = {
  // All her weight on them: as straight as the head between them allows.
  hang: [
    [GRIP + 0.006, -0.012, 0],
    [0.21, -0.075, 0.04],
    [0.395, -0.27, 0.09],
    [0.485, -0.57, 0.08],
    [0.37, -0.87, 0],
    [0.1, -0.95, 0.02],
  ],
  // She stands: elbows out.
  hold: [
    [GRIP + 0.006, -0.012, 0],
    [0.215, -0.06, 0.05],
    [0.43, -0.235, 0.15],
    [0.51, -0.53, 0.12],
    [0.37, -0.85, 0],
    [0.1, -0.95, 0.02],
  ],
  // On the way out and back: high over everything.
  out: [
    [0.48, 0.02, 0.2],
    [0.53, -0.13, 0.18],
    [0.57, -0.33, 0.14],
    [0.55, -0.57, 0.06],
    [0.38, -0.83, -0.01],
    [0.1, -0.95, 0.02],
  ],
  // In front of her chest, on the way to the side.
  tuck: [
    [0.58, -0.56, 0.4],
    [0.58, -0.72, 0.34],
    [0.53, -0.86, 0.25],
    [0.42, -0.95, 0.14],
    [0.28, -0.97, 0.07],
    [0.1, -0.95, 0.02],
  ],
  // Flat against something that leans towards her.
  stop: [
    [0.755, -0.77, 0.48],
    [0.665, -0.85, 0.43],
    [0.55, -0.94, 0.33],
    [0.41, -1.0, 0.2],
    [0.27, -1.0, 0.1],
    [0.1, -0.95, 0.02],
  ],
  // Empty, and it cannot believe it.
  empty: [
    [0.17, 0.09, 0.07],
    [0.31, 0.01, 0.1],
    [0.45, -0.18, 0.15],
    [0.51, -0.52, 0.12],
    [0.37, -0.85, 0],
    [0.1, -0.95, 0.02],
  ],
};
/** How each paw is turned in these poses: [nod, turn, tilt] for the right one. */
const TURNS = {
  hang: [0, 0, 0],
  hold: [0, 0, 0],
  out: [0, 0.35, -0.35],
  tuck: [0, 0.7, -0.4],
  stop: [0, 1.2, -0.5],
  empty: [0, 0, -0.35],
};

/** shares: how much of each pose, for example { hold: 0.3, out: 0.7 }. side: -1 left, 1 right. */
export function limb(shares, side) {
  // Points instead of shares: an arm of one's own, for a test.
  if (Array.isArray(shares)) return { points: shares.map((p) => p.clone()), turn: [0, 0, 0] };
  const blend = (table, i, j) =>
    Object.entries(shares).reduce(
      (sum, [name, k]) => sum + k * (j === undefined ? table[name][i] : table[name][i][j]),
      0,
    );
  return {
    points: POSES.hold.map((_, i) =>
      v(side * blend(POSES, i, 0), blend(POSES, i, 1), blend(POSES, i, 2)),
    ),
    turn: [blend(TURNS, 0), side * blend(TURNS, 1), side * blend(TURNS, 2)],
  };
}
const mix = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
/** Each part of a paw, seen from its own middle: the palm and three toes. open: 0 a fist, 1 toes spread like a fan. */
export const pads = (side, open = 0) => [
  { at: [0, 0, 0], size: [0.05, 0.062, mix([0.066], [0.046], open)[0]], tilt: 0 },
  ...[-1, 0, 1].map((n) => ({
    // Shut, the toes of both paws close in front of what she holds, like the teeth of a zip.
    at: mix(
      [-side * 0.021, 0.002 + 0.032 * n - (side > 0 ? 0.017 : 0), 0.05],
      [-side * 0.041 * n, 0.068 - 0.018 * n * n, 0.018],
      open,
    ),
    size: mix([0.031, 0.0175, 0.026], [0.021, 0.035, 0.024], open),
    tilt: side * 0.5 * n * open,
  })),
];

const DIRS = Array.from({ length: 8 }, (_, i) => (i / 8) * Math.PI * 2);
/** Points on the skin of one arm with its paw: { p, u }; u is 0 in the paw and 1 in the shoulder. */
export function skinOf(shares, side, open = 0) {
  const { points, turn } = limb(shares, side);
  const curve = new THREE.CatmullRomCurve3(points);
  const out = [];
  for (let i = 0; i <= 16; i++) {
    const c = curve.getPoint(i / 16);
    const way = curve.getTangent(i / 16);
    const a = v(0, 0, 1).cross(way).normalize();
    const b = way.clone().cross(a);
    for (const d of DIRS)
      out.push({
        u: i / 16,
        p: c
          .clone()
          .addScaledVector(a, Math.cos(d) * arm(i / 16))
          .addScaledVector(b, Math.sin(d) * arm(i / 16)),
      });
  }
  const spin = new THREE.Euler(...turn);
  for (const { at, size } of pads(side, open))
    for (const [x, y, z] of [
      [1, 0, 0],
      [-1, 0, 0],
      [0, 1, 0],
      [0, -1, 0],
      [0, 0, 1],
      [0, 0, -1],
      [0.6, 0.6, 0.53],
      [-0.6, 0.6, 0.53],
      [0.6, -0.6, 0.53],
      [-0.6, -0.6, 0.53],
    ])
      out.push({
        u: 0,
        p: v(at[0] + x * size[0], at[1] + y * size[1], at[2] + z * size[2])
          .applyEuler(spin)
          .add(points[0]),
      });
  return out;
}

const EARS = [-1, 1].map((side) =>
  new THREE.Matrix4()
    .compose(
      v(side * 0.0265, 0.0225, 0.002),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(0.12, side * 0.35, -side * 0.42)),
      v(1, 1, 1),
    )
    .invert(),
);
/** Says of any point in her measure whether it is in an ear or in the head, hair included. */
export function skull(head) {
  const neck = new THREE.Matrix4().compose(
    v(...NECK),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(head[1], head[0], head[2], 'YXZ')),
    v(1, 1, 1),
  );
  const face = new THREE.Matrix4().compose(
    v(...FACE.at),
    new THREE.Quaternion(),
    v(1, 1, 1).multiplyScalar(FACE.scale),
  );
  const back = neck.multiply(face).invert();
  const [q, e] = [v(0, 0, 0), v(0, 0, 0)];
  return (p) => {
    q.copy(p).applyMatrix4(back);
    for (const [i, m] of EARS.entries()) {
      e.copy(q).applyMatrix4(m);
      const r = 0.0145 * (1 - e.y / 0.031) + 0.0028;
      if (e.y > -0.002 && e.y < 0.0325 && Math.hypot(e.x, e.z / 0.5) < r)
        return i ? 'right ear' : 'left ear';
    }
    // The same cheeks as in the kit, and the hair on them.
    const n = [q.x / 0.0447, q.y / 0.0377, q.z / 0.0377];
    const far = Math.hypot(...n);
    const [x, y] = [Math.abs(n[0] / far), n[1] / far];
    const cheeks = Math.exp(-(((x - 0.62) / 0.35) ** 2) - ((y + 0.3) / 0.4) ** 2) * 0.12;
    return far < 1 + cheeks ? 'head' : '';
  };
}
/** What of her arms is where it must not be, and what an ear or the head hides from the camera at `eye`; [] is good. */
export function clashes({ head, arms, open = [0, 0] }, eye, seen = () => true) {
  const hits = new Set();
  const inside = skull(head);
  const [step, at] = [v(0, 0, 0), v(0, 0, 0)];
  for (const [i, shares] of arms.entries()) {
    const name = i ? 'right arm' : 'left arm';
    for (const { p, u } of skinOf(shares, i ? 1 : -1, open[i])) {
      const hit = inside(p);
      if (hit) hits.add(`${name} in ${hit}`);
      // The upper arm may come out from behind a cheek; a hand and a forearm are always seen.
      if (!eye || u > 0.45 || !seen(p)) continue;
      step.copy(eye).sub(p).setLength(0.035);
      at.copy(p);
      for (let n = 0; n < 24; n++) {
        const behind = inside(at.add(step));
        if (!behind) continue;
        hits.add(`${name} behind ${behind}`);
        break;
      }
    }
  }
  return [...hits];
}
