/**
 * Where the arms of the giant are, and where her head and her ears are. Arms go up behind the head; a paw is always high over
 * the ears or far outside of them. In her own measure: the paws hold on at the origin, she looks along +z.
 */
import * as THREE from 'three';
import { DROP } from './model.mjs';

const v = (x, y, z) => new THREE.Vector3(x, y, z);
export const NECK = [0, -0.5 - DROP, 0.265];
/** From the measure of the kit's head into hers. */
const FACE = { at: [0, 0.1, 0.03], scale: 7.2 };
/** Half the thickness of an arm; u runs from the paw to the shoulder. */
export const arm = (u) => 0.045 + 0.033 * u;

/** Where the right arm begins, and how long it is: the same in every picture. */
const SHOULDER = [0.12, -0.92, -0.06];
export const LONG = 1.04;
/** Up behind her head. */
const UP = [0.25, 0, -1];
/** One fist over the other, as on a rope: what she holds runs through both, between the palm and the toes. */
const FIST = { at: [0.02, 0.06, -0.058], left: [0.02, -0.062, -0.058], elbow: UP, turn: [0, 0, 0] };
/**
 * What the right paw does; the left one is its mirror, unless it has a place of its own. at: where it is; elbow: to which side the
 * elbow points; turn: [nod, turn, tilt].
 */
const POSES = {
  hold: FIST,
  // On the way out and back: high over the tip of her ear, then far outside of it, with the elbow beside her and not behind her cheek.
  high: { at: [0.68, -0.14, 0.04], elbow: [1, -0.3, 0], turn: [0, 0.1, -0.3] },
  wide: { at: [0.71, -0.33, 0.2], elbow: [0.6, -1, 0], turn: [0, 0.5, -0.3] },
  // Short of what she is about to stop, below its raised arm.
  side: { at: [0.56, -0.7, 0.6], elbow: [0.3, -1, 0], turn: [0, 0.9, -0.4] },
  // Pulled back from it, so that it can fall past in front of the arm.
  back: { at: [0.6, -0.7, 0.27], elbow: [0.5, -1, -0.1], turn: [0, 0.6, -0.4] },
  // Flung down by the jerk when the tail stops her.
  flung: { at: [0.82, -0.62, 0.22], elbow: [0.5, -1, 0], turn: [0, 0.5, -0.75] },
  // Flat against something that leans towards her.
  stop: { at: [0.755, -0.77, 0.48], elbow: [0, -1, -0.4], turn: [0, 1.2, -0.5] },
  // Empty: it opens, it stretches after what is gone, it waits for the jump.
  opens: { at: [0.03, -0.075, -0.03], elbow: UP, turn: [0, 0, 0] },
  reach: { at: [0.025, 0.085, -0.02], elbow: UP, turn: [0, 0, 0] },
  empty: { at: [0.13, 0.06, 0], elbow: UP, turn: [0, 0, -0.2] },
};

/** shares: how much of each pose, for example { hold: 0.3, out: 0.7 }. side: -1 left, 1 right. */
export function limb(shares, side) {
  // Points instead of shares: an arm of one's own, for a test.
  if (Array.isArray(shares)) return { points: shares.map((p) => p.clone()), turn: [0, 0, 0] };
  const blend = (what) =>
    [0, 1, 2].map((i) =>
      Object.entries(shares).reduce((sum, [name, k]) => sum + k * of(POSES[name], what)[i], 0),
    );
  const of = (pose, what) => (what === 'at' && side < 0 && pose.left) || pose[what];
  const [hand, root] = [v(...blend('at')), v(...SHOULDER)];
  const way = root.clone().sub(hand);
  const far = Math.min(way.length(), LONG * 0.999);
  way.normalize();
  const out = v(...blend('elbow'));
  out.addScaledVector(way, -out.dot(way)).normalize();
  // Two bones of the same length; the elbow is round.
  const elbow = hand
    .clone()
    .addScaledVector(way, far / 2)
    .addScaledVector(out, Math.sqrt((LONG / 2) ** 2 - (far / 2) ** 2));
  const points = [
    hand,
    hand.clone().lerp(elbow, 0.45),
    hand.clone().lerp(elbow, 0.85),
    root.clone().lerp(elbow, 0.85),
    root.clone().lerp(elbow, 0.45),
    root,
  ];
  for (const p of points) p.x *= side;
  const [nod, turn, tilt] = blend('turn');
  return { points, turn: [nod, side * turn, side * tilt] };
}
const mix = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
/** Each part of a paw, seen from its own middle: the palm and three toes. open: 0 a fist, 1 toes spread like a fan. */
export const pads = (side, open = 0) => [
  { at: [0, 0, 0], size: [0.05, 0.062, 0.048], tilt: 0 },
  ...[-1, 0, 1].map((n) => ({
    // Shut, the toes close in front of what she holds.
    at: mix(
      [-side * 0.016, 0.002 + 0.034 * n, 0.084],
      [-side * 0.041 * n, 0.068 - 0.018 * n * n, 0.018],
      open,
    ),
    size: mix([0.041, 0.0185, 0.024], [0.021, 0.035, 0.024], open),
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
/** Where the tips of her ears are. */
export const EAR_TIPS = (head) => {
  const turn = new THREE.Euler(head[1], head[0], head[2], 'YXZ');
  return EARS.map((m) =>
    v(0, 0.031, 0)
      .applyMatrix4(m.clone().invert())
      .multiplyScalar(FACE.scale)
      .add(v(...FACE.at))
      .applyEuler(turn)
      .add(v(...NECK)),
  );
};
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
    // Far from all of it, as most points are.
    if (q.lengthSq() > 0.07 ** 2) return '';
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
      // An arm may pass behind her head; a hand never does.
      if (!eye || u > 0.1 || !seen(p)) continue;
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

/** Points on the skin of an ear, hair included: 0 the left one, 1 the right one. */
export function earOf(head, i) {
  const turn = new THREE.Euler(head[1], head[0], head[2], 'YXZ');
  const out = [];
  for (const y of [0, 0.008, 0.016, 0.024, 0.031]) {
    const r = 0.0145 * (1 - y / 0.031) + 0.0028;
    for (const d of DIRS)
      out.push(
        v(Math.cos(d) * r, y, Math.sin(d) * r * 0.5)
          .applyMatrix4(EARS[i].clone().invert())
          .multiplyScalar(FACE.scale)
          .add(v(...FACE.at))
          .applyEuler(turn)
          .add(v(...NECK)),
      );
  }
  return out;
}
