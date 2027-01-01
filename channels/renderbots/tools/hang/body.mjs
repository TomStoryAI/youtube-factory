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
/**
 * An arm that holds nothing is seen from the paw to the shoulder below her cheek, so it is a short one: thick at the shoulder, thin
 * at the wrist, in one soft bow. The long one above goes up behind her head, where nobody sees how long it is.
 */
const FREE = [0.135, -0.95, 0.09];
export const SHORT = 0.52;
/** From the shoulder to the paw when it swings: nearly straight. */
const FAR = 0.475;
export const sleeve = (u) => 0.046 + 0.04 * u ** 1.25;
/** When she leans to the side she turns about her right foot; bow is the angle. */
export const FOOT = [0.115, -1.335 - DROP];
export const bowed = ([x, y, z], bow = 0) => {
  const [c, s] = [Math.cos(bow), Math.sin(bow)];
  const [a, b] = [x - FOOT[0], y - FOOT[1]];
  return [FOOT[0] + a * c + b * s, FOOT[1] - a * s + b * c, z];
};
/** One fist over the other, as on a rope: what she holds runs through both, between the palm and the toes. */
const FIST = { at: [0.02, 0.06, -0.058], left: [0.02, -0.062, -0.058], elbow: UP, turn: [0, 0, 0] };
/**
 * What the right paw does; the left one is its mirror, unless it has a place of its own. at: where it is; elbow: to which side the
 * elbow points; turn: [nod, turn, tilt]; free: with the short arm.
 */
const POSES = {
  hold: FIST,
  // Empty: it opens, it stretches after what is gone, it waits for the jump.
  opens: { at: [0.03, -0.075, -0.03], elbow: UP, turn: [0, 0, 0] },
  reach: { at: [0.025, 0.085, -0.02], elbow: UP, turn: [0, 0, 0] },
  empty: { at: [0.13, 0.06, 0], elbow: UP, turn: [0, 0, -0.2] },
  // Beside her belly, before it reaches out.
  rest: { free: true, at: [0.29, -1.42, 0.17], elbow: [1, 0.2, 0], turn: [0, 0.5, -1.6] },
  // Short of what she is about to stop.
  side: { free: true, at: [0.6, -0.98, 0.34], elbow: [0.1, -1, 0], turn: [0, 0.9, -0.7] },
  // Flat against something that leans towards her: state(t) says where that is.
  stop: { free: true, at: [0.64, -0.83, 0.36], elbow: [0.1, -1, 0], turn: [0, 1.1, -0.45] },
  // How it lies while her short sleeve gets its fur (cat.js).
  wide: { free: true, at: [0.575, -0.8, 0.2], elbow: [0.3, -1, 0], turn: [0, 0.5, -0.6] },
  // Nothing in it: it hangs from the shoulder and swings; state(t) says how high. The elbow stays below, or the arm is a trunk.
  swings: { free: true, elbow: [0.1, -1, 0], turn: [0, 0.5, -0.85] },
};
export const isFree = (shares) => Object.keys(shares).some((name) => POSES[name]?.free);

/**
 * shares: how much of each pose, for example { hold: 0.3, opens: 0.7 }. side: -1 left, 1 right. bow: how far she leans; hand: where
 * the thing is that she stops; angle: how high an arm that swings is over the shoulder.
 */
export function limb(shares, side, { bow = 0, hand: there, angle = 0 } = {}) {
  // Points instead of shares: an arm of one's own, for a test.
  if (Array.isArray(shares)) return { points: shares.map((p) => p.clone()), turn: [0, 0, 0] };
  const of = (name, what) => {
    if (what !== 'at') return POSES[name][what];
    if (name === 'swings') {
      const [x, y, z] = bowed(FREE, bow);
      return [x + FAR * Math.cos(angle), y + FAR * Math.sin(angle), z + 0.06];
    }
    return (name === 'stop' && there) || (side < 0 && POSES[name].left) || POSES[name].at;
  };
  const blend = (what) =>
    [0, 1, 2].map((i) =>
      Object.entries(shares).reduce((sum, [name, k]) => sum + k * of(name, what)[i], 0),
    );
  const free = isFree(shares);
  const from = free ? FREE : SHOULDER;
  const root = bowed([side * from[0], from[1], from[2]], bow);
  root[0] *= side;
  const [hand, shoulder] = [v(...blend('at')), v(...root)];
  const way = shoulder.clone().sub(hand);
  const far = way.length();
  way.normalize();
  const out = v(...blend('elbow'));
  out.addScaledVector(way, -out.dot(way)).normalize();
  const points = free ? soft(hand, shoulder, far, out) : bones(hand, shoulder, far, way, out);
  for (const p of points) p.x *= side;
  const [nod, turn, tilt] = blend('turn');
  // A paw goes on where its arm points.
  const over = (shares.swings ?? 0) * angle;
  return { points, turn: [nod, side * turn, side * (tilt + over)] };
}
/** Two bones of the same length; the elbow is round. */
function bones(hand, root, long, way, out) {
  const far = Math.min(long, LONG * 0.999);
  const elbow = hand
    .clone()
    .addScaledVector(way, far / 2)
    .addScaledVector(out, Math.sqrt((LONG / 2) ** 2 - (far / 2) ** 2));
  return [
    hand,
    hand.clone().lerp(elbow, 0.45),
    hand.clone().lerp(elbow, 0.85),
    root.clone().lerp(elbow, 0.85),
    root.clone().lerp(elbow, 0.45),
    root,
  ];
}
/** One bow, as deep as the length of the arm asks for. */
function soft(hand, root, far, out) {
  const deep = Math.sqrt(Math.max(0.0008, (3 * far * (SHORT - far)) / 8));
  return [0, 0.2, 0.4, 0.6, 0.8, 1].map((k) =>
    hand
      .clone()
      .lerp(root, k)
      .addScaledVector(out, 4 * deep * k * (1 - k)),
  );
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
export function skinOf(shares, side, open = 0, stance = {}) {
  const { points, turn } = limb(shares, side, stance);
  const thick = isFree(shares) ? sleeve : arm;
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
          .addScaledVector(a, Math.cos(d) * thick(i / 16))
          .addScaledVector(b, Math.sin(d) * thick(i / 16)),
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
/** head: [turn, nod, tilt, how far it is to the side]. */
export const neckOf = (head) => v(NECK[0] + (head[3] ?? 0), NECK[1], NECK[2]);
/** Where the tips of her ears are. */
export const EAR_TIPS = (head) => {
  const turn = new THREE.Euler(head[1], head[0], head[2], 'YXZ');
  return EARS.map((m) =>
    v(0, 0.031, 0)
      .applyMatrix4(m.clone().invert())
      .multiplyScalar(FACE.scale)
      .add(v(...FACE.at))
      .applyEuler(turn)
      .add(neckOf(head)),
  );
};
/** Says of any point in her measure whether it is in an ear or in the head, hair included. */
export function skull(head) {
  const neck = new THREE.Matrix4().compose(
    neckOf(head),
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
export function clashes({ head, arms, open = [0, 0], stance }, eye, seen = () => true) {
  const hits = new Set();
  const inside = skull(head);
  const [step, at] = [v(0, 0, 0), v(0, 0, 0)];
  for (const [i, shares] of arms.entries()) {
    const name = i ? 'right arm' : 'left arm';
    for (const { p, u } of skinOf(shares, i ? 1 : -1, open[i], stance)) {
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
          .add(neckOf(head)),
      );
  }
  return out;
}
