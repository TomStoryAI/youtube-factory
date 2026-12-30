/**
 * The whole film: four holes, each smaller than the last, then the open door. The last picture runs into the first.
 * She is always described as walking along her own +z; `yaw` turns her, so both directions through the wall are one movement.
 */
import { simulate } from './flow.mjs';
import { clamp, during, HOLE, LONG, lerp, pose, smooth } from './model.mjs';

const TAU = Math.PI * 2;
export const FILM = 20.9;
/** Where she can turn round without touching the wall. */
export const CLEAR = 2.06;
/** One centimetre of the words is a tenth of a unit across: 4 cm are a radius of 0.2, the door is 11 cm wide. */
export const HOLES = [
  { cm: 4, r: 0.2, from: 0 },
  { cm: 3, r: 0.15, from: 4.05 },
  { cm: 2, r: 0.1, from: 7.2 },
  { cm: 1, r: 0.05, from: 11.35 },
];
export const DOORSTEP = 16.45;
export const AGAIN = 19.45;
/** The ring closes in clicks of a third of a second; behind her back it opens again. */
export function ring(t) {
  let r = HOLES[0].r;
  for (const h of HOLES.slice(1)) r = lerp(r, h.r, smooth(h.from, h.from + 0.35, t));
  return lerp(r, HOLES[0].r, smooth(18.75, 19.35, t));
}
export function words(t) {
  if (t >= DOORSTEP && t < AGAIN) return ['DOOR: 11 CM', 'CAT: 9 CM', DOORSTEP];
  const h = t >= AGAIN ? HOLES[0] : HOLES.findLast((x) => t >= x.from);
  return [`HOLE: ${h.cm} CM`, 'CAT: 9 CM', t >= AGAIN ? AGAIN : h.from];
}

/** The four ways through: when she starts, when the face is free, when the behind is stuck, when it comes free. */
export const PASSES = [
  { yaw: 0, start: 19.65 - FILM, face: 0.74, stuck: 2.5, pop: 3.3, flow: 0.45, clear: 4.05 },
  { yaw: 1, start: 4.65, face: 5.15, stuck: 5.5, pop: 6.325, flow: 0.55, clear: 7.25 },
  { yaw: 2, start: 7.95, face: 9.15, stuck: 9.6, pop: 10.45, flow: 0.6, clear: 11.35 },
  { yaw: 3, start: 12.65, face: 13.65, stuck: 14.1, pop: 15.125, flow: 0.85, clear: 16.3 },
];
/** Round again: the first way through begins one film later. */
const AGAIN_PASS = {
  ...PASSES[0],
  start: 19.65,
  face: FILM + 0.74,
  stuck: 99,
  pop: 100,
  clear: 101,
};
/** How far she is through the wall: middle of the trunk along her own way, 0 is the middle of the wall. */
export function along(p, t) {
  const inside = smooth(p.start, p.start + 0.42, t);
  let a = lerp(-CLEAR, -1.42, inside);
  a += 0.09 * smooth(p.start + 0.42, p.face, t);
  a = lerp(a, -0.78, smooth(p.face - 0.1, p.face + 0.16, t));
  a = lerp(a, -0.12, smooth(p.stuck - 0.42, p.stuck, t));
  a = lerp(a, 0.16, smooth(p.stuck, p.pop, t));
  // Her behind flows through: slowly at first, then all at once; the tail comes last.
  const u = clamp((t - p.pop) / p.flow);
  a = lerp(a, 1.02, u * u * (1.8 - 0.8 * u));
  a = lerp(a, CLEAR, smooth(p.pop + 0.75 * p.flow, p.clear, t));
  // She heaves in time with the tune.
  const strain =
    0.5 * smooth(p.start + 0.3, p.start + 0.45, t) * (1 - smooth(p.face - 0.1, p.face, t)) +
    during(t, p.stuck, p.stuck + 0.12, p.pop - 0.12, p.pop);
  return a + 0.045 * strain * Math.sin((t / 0.275) * TAU);
}

/** Planted while she moves over it, then lifted and set down in front. `way`: what she has walked. */
export function gait(way, phase, far = 0.13) {
  const u = (((way / (far / 0.34) + phase) % 1) + 1) % 1;
  if (u < 0.68) return { z: far - (2 * far * u) / 0.68, y: 0 };
  const k = (u - 0.68) / 0.32;
  return { z: lerp(-far, far, k * k * (3 - 2 * k)), y: 0.12 * Math.sin(Math.PI * k) };
}
/**
 * Paws and feet relative to the middle of the trunk. `a`: where the trunk is; undefined: far from any wall.
 * `body`: what the ring does to her; a paw on the floor stays where it is, however long she gets.
 */
function limbs(way, a, body) {
  const [front, rear] = body ? [body.place(0.72), body.place(-0.62)] : [0.72, -0.62];
  const shoulder = (a ?? 9) + front;
  const hip = (a ?? 9) + rear;
  const fly = during(shoulder, -0.92, -0.24, 0.14, 0.62);
  // Her feet leave the wall last: they lie together behind her until they are through.
  const trail = during(hip, -0.72, -0.3, 0.98, 1.36);
  const tight = trail * smooth(-0.1, 0.4, a ?? 9);
  const kick = Math.sin((way * TAU) / 0.45);
  const planted = (z, more) => (body ? body.slice(z + more) : z + more);
  return {
    paws: [0, 0.5].map((phase, i) => {
      const s = gait(way + front - 0.72, phase);
      return {
        x: (i ? 1 : -1) * lerp(0.19, 0.07, fly),
        y: lerp(s.y, HOLE.y - 0.1, fly),
        z: lerp(planted(front + 0.02, s.z), 0.88, fly),
      };
    }),
    feet: [0.25, 0.75].map((phase, i) => {
      const s = gait(way + rear + 0.62, phase, 0.11);
      return {
        x: (i ? 1 : -1) * lerp(0.24, 0.085, tight),
        // Dragged along behind her they kick; close to the ring they lie together.
        y: lerp(s.y * 0.8, lerp(0.3 + 0.13 * kick * (i ? 1 : -1), HOLE.y - 0.07, tight), trail),
        z: lerp(planted(rear - 0.06, s.z), -1.42, trail),
        trail,
        tight,
      };
    }),
  };
}

const LOOKS = [
  // [from, to, right, up]: where she looks besides straight ahead; her own right, so it depends on the way she faces.
  [2.7, 3.25, 0.62, 0.06],
  [3.6, 4.0, 0.35, 0.1],
  [5.7, 6.3, -1.75, 0.06],
  [9.3, 9.95, 0.45, 0.06],
  [10.05, 10.4, 0.7, 0.08],
  [14.3, 15.1, -1.75, 0.06],
];
/** The doubt before the smallest hole: down to it, over the shoulder to us, back to it. */
const DOUBT = [11.65, 11.9, 12.32, 12.65];
const BLINKS = [1.0, 3.05, 6.3, 9.7, 12.3, 14.9, 18.55];

function glance(t) {
  let [right, up] = [0, 0];
  for (const [from, to, x, y] of LOOKS) {
    const k = during(t, from, from + 0.18, to - 0.05, to + 0.12);
    right = lerp(right, x, k);
    up = lerp(up, y, k);
  }
  const k = during(t, ...DOUBT);
  return [lerp(right, -1.6, k), lerp(up, 0.08, k)];
}

/** Behind the wall, in the open doorway: she comes, one paw tests the floor, no. */
function doorway(t) {
  const come = smooth(16.3, 17.2, t);
  const go = smooth(18.85, 19.65, t);
  // First round, then over: her head would touch the open leaf otherwise.
  const over = smooth(16.55, 17.2, t) * (1 - go);
  const there = come * (1 - go);
  // She turns on the way, always over the side that shows her in the doorway.
  const yaw = lerp(Math.PI, 0, smooth(16.3, 16.95, t)) - 0.9 * during(t, 18.8, 19.1, 19.25, 19.65);
  const test = during(t, 17.25, 17.45, 17.82, 18);
  const shake = during(t, 17.55, 17.62, 17.75, 17.85);
  const way = 2.6 * come + 2.2 * go;
  const { paws, feet } = limbs(way);
  paws[1] = {
    x: lerp(paws[1].x, 0.13, test),
    y:
      lerp(paws[1].y, 0.1 + 0.05 * Math.sin(t * 40) * shake, test) +
      0.1 * during(t, 17.5, 17.58, 17.8, 17.9),
    z: lerp(paws[1].z, 1.18, test),
  };
  const down = during(t, 17.2, 17.4, 17.8, 18);
  const us = during(t, 17.9, 18.1, 18.85, 19.0);
  return {
    free: true,
    flat: 1.4 * (1 - smooth(PASSES[3].clear, PASSES[3].clear + 0.3, t)),
    x: 1.06 * over,
    z: lerp(-CLEAR, -1.72, there),
    yaw,
    head: [0, 0.27 - 0.14 * down + 0.03 * us, 0.2 + 0.1 * down],
    look: [0.24 * us + 0.12 * down, -0.42 * down + 0.1 * us],
    tilt: 0.14 * during(t, 18.05, 18.25, 18.8, 18.95),
    lid: lerp(0.15, 0.36, us),
    paws,
    feet,
  };
}

const mix = (p, q, k) => {
  if (typeof p === 'number') return lerp(p, q, k);
  if (Array.isArray(p)) return p.map((x, i) => mix(x, q[i], k));
  return Object.fromEntries(Object.keys(p).map((key) => [key, mix(p[key], q[key], k)]));
};
/** The tested opening, in the words of this file. */
function opening(t, body) {
  const p = pose(t);
  const at = along(PASSES[0], t);
  const rel = (q) => ({
    x: q.x,
    y: q.y,
    trail: 0,
    tight: 0,
    z: body ? body.slice(q.z - at) : q.z - at,
  });
  return { ...p, at, paws: p.paws.map(rel), feet: p.feet.map(rel) };
}

function passing(t, body) {
  const i = PASSES.findLastIndex((p) => t >= p.start);
  const p = PASSES[i];
  const next = PASSES[i + 1];
  const a = along(p, t);
  const stuck = during(t, p.stuck, p.stuck + 0.15, p.pop - 0.1, p.pop);
  const head = a + LONG + 0.25;
  const inside = during(head, -0.62, -0.3, 0.32, 0.62);
  const turn = next ? smooth(p.clear, next.start, t) : 0;
  // Stuck feet keep walking and get nowhere.
  const way = a + 1.5 * Math.max(0, Math.min(t, p.pop) - p.stuck) + 1.6 * turn;
  const tailAt = a - 0.93;
  const free = turn > 0;
  // Her behind is here, her face comes round to the open door.
  const peek = i % 2 ? during(t, p.stuck + 0.15, p.stuck + 0.33, p.pop - 0.2, p.pop - 0.03) : 0;
  return {
    at: a,
    free,
    x: 0,
    z: a * (i % 2 ? -1 : 1),
    yaw: Math.PI * ((i % 2) + (i % 2 ? -turn : turn)),
    swing: (i % 2 ? 0.13 : 0.05) * Math.sin((t / 0.55) * TAU) * stuck,
    head: [-0.1 * peek, lerp(0.27, -0.02, inside) - 0.1 * peek, lerp(0.2, 0.3, inside)],
    look: glance(t),
    tilt:
      0.12 *
      Math.sin((t / 0.55) * TAU) *
      during(t, p.start + 0.4, p.start + 0.5, p.face - 0.05, p.face),
    lid: 0.2 + 0.12 * stuck,
    ...limbs(way, free ? undefined : a, free ? undefined : body),
    // Before the hole she lays the tail back; it follows her through as the last thing.
    flat: 1.4 * smooth(-0.75, -0.3, tailAt) * (1 - smooth(0, 0.4, turn)),
  };
}

function drawn(t, body) {
  const calm = { swing: 0, tilt: 0, flat: 0, free: false, x: 0, z: 0, yaw: 0, at: 0 };
  const sway = 0.4 * Math.sin((t / 1.1) * TAU);
  const blink = Math.max(0, ...BLINKS.map((b) => 1 - Math.abs(t - b) / 0.08));
  const full = (p) => ({
    ...calm,
    ...p,
    blink,
    tail: sway * (1 - (p.flat ?? 0) / 1.4),
    hole: ring(t),
  });
  const start = (s) => {
    const p = opening(s, body);
    return full({
      at: p.at,
      z: p.at,
      head: p.head,
      look: p.look,
      tilt: p.tilt,
      lid: p.lid,
      paws: p.paws,
      feet: p.feet,
    });
  };
  const joined = (p, q, k) => ({
    ...mix({ ...p, free: 0 }, { ...q, free: 0 }, k),
    free: p.free && q.free,
  });
  if (t < 2) return start(t);
  if (t < 2.4) return joined(start(t), full(passing(t, body)), smooth(2, 2.4, t));
  if (t < PASSES[3].clear) return full(passing(t, body));
  if (t < 19.65) return full(doorway(t));
  // Round again: the first way through begins, one film later.
  const a = along(AGAIN_PASS, t);
  const head = during(a + LONG + 0.25, -0.62, -0.3, 0.32, 0.62);
  const back = full({
    at: a,
    z: a,
    head: [0, lerp(0.27, -0.02, head), lerp(0.2, 0.3, head)],
    look: [0, 0],
    lid: 0.15,
    ...limbs(4.8 + a + CLEAR, a, body),
  });
  return joined(back, start(t - FILM), smooth(19.9, 20.45, t));
}

/** What the ring feels: how far she is and whether she touches it at all. */
export function motion(t) {
  const hole = ring(t);
  if (t < PASSES[3].clear) {
    const i = PASSES.findLastIndex((p) => t >= p.start);
    const next = PASSES[i + 1];
    const free = next !== undefined && t > PASSES[i].clear;
    return { at: free ? CLEAR : along(PASSES[i], t), hole, free };
  }
  if (t < 19.65) return { at: CLEAR, hole, free: true };
  return { at: along(AGAIN_PASS, t), hole, free: false };
}
let soft;
/** Her body at a moment; the whole film is worked out once. */
export const body = (t) => {
  soft ??= simulate(motion, FILM);
  return soft(t);
};
export const act = (t) => {
  const now = body(t);
  return { ...drawn(t, now), body: now };
};
