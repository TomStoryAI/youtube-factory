/** Everything of the film "She Pulled One Thread" that picture and sound share: yarn, shapes, times, places. */
import { clamp, hash, lerp, smooth } from '../snow/model.mjs';

export { clamp, hash, lerp, smooth };

/** The planet: its middle is below the cat. */
export const R = 19;

/** One after the other hangs on the same thread: [what, from, to]. */
export const PULLS = [
  { id: 'sock', word: 'SOCK', at: 0.35, to: 1.55 },
  { id: 'sofa', word: 'SOFA', at: 2.0, to: 3.3 },
  { id: 'sheep', word: 'SHEEP', at: 3.8, to: 4.75 },
  { id: 'car', word: 'CAR', at: 5.8, to: 6.95 },
  { id: 'house', word: 'HOUSE', at: 8.35, to: 9.45 },
  { id: 'sun', word: 'SUN', at: 10.1, to: 11.0 },
  { id: 'moon', word: 'MOON', at: 11.95, to: 12.95 },
  { id: 'earth', word: 'EARTH', at: 13.75, to: 15.5 },
  { id: 'tail', word: 'HER TAIL?', at: 16.85, to: 17.55 },
];
export const pullOf = (id) => PULLS.find((p) => p.id === id);
/** The cat falls from the sofa, the sheep notices, the lamp comes on, the cat notices. */
export const BAA = 4.85;
/** The engine of the car sees us, and runs. */
export const EEP = 7.1;
export const FLEE = 7.6;
export const QUACK = 9.6;
export const LAMP = 11.15;
export const CHEESE = 13.08;
export const TAUT = 16.65;
export const OH = 17.65;
/** Everything winds itself up again, and the film starts anew. */
export const REWIND = 18.9;
export const SECONDS = 20.2;

/** How much of a thing is still knitted at a moment: 1 whole, 0 gone. It starts slowly and gets faster. */
export function left(id, t) {
  const p = pullOf(id);
  if (t >= REWIND) {
    // Backwards: what went last comes back first.
    const from = REWIND + 0.02 + 0.09 * (PULLS.length - 1 - PULLS.indexOf(p));
    return smooth(from, from + 0.46, t);
  }
  const u = clamp((t - p.at) / (p.to - p.at));
  return 1 - u ** 1.7;
}
/** Which thing hangs on the thread right now. */
export const pulled = (t) => PULLS.findLast((p) => t >= p.at - 0.35) ?? PULLS[0];

// ---- Shapes. A shape is a list of pieces, a piece is wound from bottom to top.
/**
 * list: rows as [x, y, z of the middle, half width, half depth, corner]; the rows lie across `up` (given per row or straight up).
 * Between them the yarn is wound with the distance `pitch`. ring: how many points one turn has.
 */
export function wind(list, { yarn, ring = 64, across = [1, 0, 0] }) {
  const pitch = yarn * 1.82;
  const long = [0];
  for (let i = 1; i < list.length; i++) {
    const [a, b] = [list[i - 1], list[i]];
    const along = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const wide = Math.max(Math.abs(b[3] - a[3]), Math.abs(b[4] - a[4]));
    long.push(long[i - 1] + Math.hypot(along, wide));
  }
  const all = long.at(-1);
  const turns = Math.max(2, Math.round(all / pitch));
  const count = turns * ring + 1;
  const at = new Float32Array(count * 3);
  const out = new Float32Array(count * 3);
  let k = 1;
  for (let i = 0; i < count; i++) {
    const s = (i / (count - 1)) * all;
    while (k < list.length - 1 && long[k] < s) k++;
    const u = (s - long[k - 1]) / Math.max(1e-9, long[k] - long[k - 1]);
    const [a, b] = [list[k - 1], list[k]];
    const mid = [0, 1, 2].map((j) => lerp(a[j], b[j], u));
    const [w, d, c] = [3, 4, 5].map((j) => lerp(a[j], b[j], u));
    // The way of the pieces, smoothed over the corners.
    const [p, q] = [list[Math.max(0, k - 2)], list[Math.min(list.length - 1, k + 1)]];
    let up = [0, 1, 2].map((j) => lerp(b[j] - p[j], q[j] - a[j], u));
    const size = Math.hypot(...up);
    up = size < 1e-9 ? [0, 1, 0] : up.map((x) => x / size);
    const dot = across.reduce((sum, x, j) => sum + x * up[j], 0);
    let e = across.map((x, j) => x - dot * up[j]);
    const el = Math.hypot(...e);
    e = e.map((x) => x / el);
    const f = [
      e[1] * up[2] - e[2] * up[1],
      e[2] * up[0] - e[0] * up[2],
      e[0] * up[1] - e[1] * up[0],
    ];
    const [x, z, nx, nz] = rounded((i / ring) % 1, w, d, c);
    // Where the shape gets narrower the outside looks up.
    const [dw, dl] = [b[3] - a[3], long[k] - long[k - 1]];
    const tilt = clamp(-dw / Math.max(1e-9, dl), -1, 1);
    const flat = Math.sqrt(1 - tilt * tilt);
    for (let j = 0; j < 3; j++) {
      at[i * 3 + j] = mid[j] + e[j] * x + f[j] * z;
      out[i * 3 + j] = (e[j] * nx + f[j] * nz) * flat + up[j] * tilt;
    }
  }
  return { at, out, count, turns, yarn };
}
/** A point on the edge of a rectangle with round corners, u from 0 to 1, and where outside is. */
export function rounded(u, w, d, corner) {
  const c = Math.min(corner, w, d);
  const [a, b, q] = [2 * (w - c), 2 * (d - c), (Math.PI / 2) * c];
  let s = u * (2 * a + 2 * b + 4 * q);
  const legs = [
    [b, w, -(d - c), 0, 1, 1, 0],
    [a, w - c, d, -1, 0, 0, 1],
    [b, -w, d - c, 0, -1, -1, 0],
    [a, -(w - c), -d, 1, 0, 0, -1],
  ];
  const centres = [
    [w - c, d - c, 0],
    [-(w - c), d - c, Math.PI / 2],
    [-(w - c), -(d - c), Math.PI],
    [w - c, -(d - c), 1.5 * Math.PI],
  ];
  for (let i = 0; i < 4; i++) {
    const [long, x, z, dx, dz, nx, nz] = legs[i];
    if (s < long) return [x + dx * s, z + dz * s, nx, nz];
    s -= long;
    const [cx, cz, from] = centres[i];
    if (s < q || i === 3) {
      const angle = from + (q > 0 ? Math.min(s, q) / c : 0);
      return [cx + c * Math.cos(angle), cz + c * Math.sin(angle), Math.cos(angle), Math.sin(angle)];
    }
    s -= q;
  }
  return [w, 0, 1, 0];
}
/** A box whose edges are round: from the ground to a closed top. */
export function box(x, y, z, w, h, d, r) {
  const rows = [
    [x, y, z, w / 2 - r * 0.6, d / 2 - r * 0.6, r],
    [x, y + r * 0.5, z, w / 2, d / 2, r],
    [x, y + h - r, z, w / 2, d / 2, r],
  ];
  for (const k of [0.25, 0.5, 0.75, 1]) {
    const a = (k * Math.PI) / 2;
    const less = r * (1 - Math.cos(a));
    rows.push([x, y + h - r + r * Math.sin(a), z, w / 2 - less, d / 2 - less, r]);
  }
  const small = Math.min(w, d) / 2 - r;
  rows.push([x, y + h, z, w / 2 - r - small + 0.02, d / 2 - r - small + 0.02, r * 0.1]);
  return rows;
}
/** A ball, or an egg lying on its side. */
export function ball(x, y, z, a, b, c, rows = 28) {
  return Array.from({ length: rows + 1 }, (_, i) => {
    const angle = (i / rows) * Math.PI;
    const s = Math.max(0.012, Math.sin(angle));
    return [x, y - b * Math.cos(angle), z, a * s, c * s, Math.min(a, c) * s];
  });
}
/** A thick worm along points [x, y, z, radius]; both ends are closed. */
export function worm(points, end = 0.9) {
  const [a, b] = [points[0], points.at(-1)];
  const from = points[1].map((x, i) => x - a[i]);
  const to = points.at(-2).map((x, i) => b[i] - x);
  const cap = (p, way, sign) => {
    const l = Math.hypot(way[0], way[1], way[2]);
    return [0.02, 0.45, 0.8].map((k) => {
      const away = Math.sqrt(1 - k * k) * p[3] * end * sign;
      return [...[0, 1, 2].map((i) => p[i] + (way[i] / l) * away), p[3] * k, p[3] * k, p[3] * k];
    });
  };
  return [
    ...cap(a, from, -1),
    ...points.map(([x, y, z, r]) => [x, y, z, r, r, r]),
    ...cap(b, to, 1).reverse(),
  ];
}

/** Where a thing stands on the round planet: x to the right, z to us, along the ground. Answers the middle and the way up. */
export function onPlanet(x, z) {
  const far = Math.hypot(x, z) / R;
  const angle = Math.atan2(x, z);
  const up = [Math.sin(far) * Math.sin(angle), Math.cos(far), Math.sin(far) * Math.cos(angle)];
  return { at: [up[0] * R, (up[1] - 1) * R, up[2] * R], up };
}
export const PLACES = {
  sock: [-3.15, 2.6],
  sofa: [0, -0.4],
  sheep: [7.9, -2.2],
  car: [-7.4, 1.6],
  house: [-6.2, -6.2],
};
export const SUN = { at: [6.9, 11.3, -13], r: 2.7 };
/** The moon comes up when the sun is gone. */
export const MOON = { at: [-4.6, 12.6, -13], low: -10, r: 2.4 };
export const SEAT = 1.5;

export const SHAPES = {
  sock: [
    {
      rows: worm([
        [1.25, 0.5, 0, 0.46],
        [0.6, 0.55, 0, 0.55],
        [0.12, 0.62, 0, 0.6],
        [-0.12, 0.95, 0, 0.6],
        [-0.18, 1.5, 0, 0.54],
        [-0.18, 2.5, 0, 0.56],
        [-0.18, 2.95, 0, 0.62],
      ]),
      across: [0, 0, 1],
    },
  ],
  // The arms go first, then the back, then what the cat sits on.
  sofa: [
    { rows: box(0, 0, 0.1, 6.6, SEAT, 3.5, 0.45) },
    { rows: box(0, -0.4, -1.95, 7.6, 4.7, 1.1, 0.5) },
    { rows: box(3.85, -0.6, 0.05, 1.15, 3.1, 3.7, 0.5) },
    { rows: box(-3.85, -0.6, 0.05, 1.15, 3.1, 3.7, 0.5) },
  ],
  sheep: [
    { rows: ball(0, 2.5, 0, 2.15, 1.6, 1.55, 26) },
    { rows: ball(2.05, 4.35, 0.3, 0.62, 0.42, 0.6, 12) },
  ],
  house: [
    { rows: box(0, -0.9, 0, 8, 5.9, 6, 0.3).slice(0, 3) },
    {
      rows: [
        [0, 4.7, 0, 4.7, 3.7, 0.4],
        [0, 5.0, 0, 4.7, 3.7, 0.4],
        [0, 8.2, 0, 1.6, 0.3, 0.2],
        [0, 8.3, 0, 1.3, 0.03, 0.02],
      ],
    },
    { rows: box(2.4, 6.1, 0.4, 1.1, 2.9, 1.1, 0.2) },
  ],
  car: [
    { rows: box(0, 0.55, 0, 5.2, 1.5, 2.4, 0.42) },
    { rows: box(0.25, 1.95, 0, 3.1, 1.35, 2.1, 0.42) },
  ],
  moon: [{ rows: ball(0, 0, 0, MOON.r, MOON.r, MOON.r, 40) }],
  sun: [{ rows: ball(0, 0, 0, SUN.r, SUN.r, SUN.r, 40) }],
  earth: [{ rows: ball(0, 0, 0, R, R, R, 120) }],
  // The same way as the tail in table/cat.js.
  tail: [
    {
      rows: worm([
        [0, 0, 0, 0.1],
        [-0.2, -0.02, 0.03, 0.105],
        [-0.37, 0.05, 0.05, 0.105],
        [-0.48, 0.19, 0.03, 0.105],
        [-0.52, 0.34, 0, 0.105],
        [-0.48, 0.52, -0.03, 0.105],
        [-0.42, 0.72, -0.06, 0.105],
        [-0.46, 0.88, -0.04, 0.105],
        [-0.6, 1.04, 0, 0.1],
      ]),
      across: [0, 0, 1],
    },
  ],
};
export const YARN = {
  sock: { yarn: 0.085, ring: 44 },
  sofa: { yarn: 0.13, ring: 110 },
  sheep: { yarn: 0.15, ring: 80 },
  house: { yarn: 0.17, ring: 130 },
  car: { yarn: 0.13, ring: 100 },
  sun: { yarn: 0.17, ring: 90 },
  moon: { yarn: 0.16, ring: 90 },
  earth: { yarn: 0.29, ring: 260 },
  tail: { yarn: 0.022, ring: 30 },
};

// ---- The cat.
export const CAT = 2.55;
/** How high the seat of the sofa still is while it is unwound from below her. */
const SEATS = SHAPES.sofa.map((s) => wind(s.rows, YARN.sofa));
const WHOLE = SEATS.reduce((n, p) => n + p.count, 0);
export function seat(t) {
  const last = Math.floor(left('sofa', t) * WHOLE);
  const [{ at, count, yarn }] = SEATS;
  const { ring } = YARN.sofa;
  if (last >= count) return SEAT;
  if (last < ring) return 0;
  return Math.max(0, Math.min(SEAT, at[(last - ring / 2) * 3 + 1] + yarn));
}
/** She falls when the yarn below her goes, and she never falls into it. */
export const FALL = (() => {
  let t = pullOf('sofa').at;
  while (seat(t) > SEAT - 0.03) t += 0.001;
  return t;
})();
const sinks = (t) => Math.max(SEAT - 30 * (t - FALL) ** 2, seat(t), 0);
export const LANDS = (() => {
  let t = FALL + 0.05;
  while (sinks(t) > 0.001) t += 0.001;
  return t;
})();
export const catY = (t) => {
  if (t >= REWIND) return seat(t);
  if (t < FALL) return SEAT;
  if (t < LANDS) return sinks(t);
  // Weightless, when there is no ground any more.
  return 0.12 * smooth(14.5, 15.5, t) * Math.sin((t - 14.5) * 1.9);
};

/** Every pull of the paw: [begins, ends]; it gets faster with everything it undoes. */
export const STROKES = PULLS.flatMap((p, i) => {
  const n = [3, 4, 3, 4, 4, 4, 4, 8, 2][i];
  const from = p.at - 0.14;
  const every = (p.to - from) / n;
  return Array.from({ length: n }, (_, k) => [from + k * every, from + (k + 1) * every]);
});
/** 0: the paw is out at the thread, 1: it has pulled it in. */
export function stroke(t) {
  const now = STROKES.find(([a, b]) => t >= a && t < b);
  if (!now) return 0;
  const u = (t - now[0]) / (now[1] - now[0]);
  return u < 0.55 ? smooth(0, 0.55, u) : 1 - smooth(0.55, 1, u);
}

/** How big the ball of yarn is. */
export function bobbin(t) {
  const full = {
    sock: 0.55,
    sofa: 0.85,
    sheep: 1.05,
    car: 1.23,
    house: 1.4,
    sun: 1.6,
    moon: 1.75,
    earth: 4.1,
    tail: 4.13,
  };
  let b = 0.3;
  for (const p of PULLS) {
    const gone = 1 - left(p.id, Math.min(t, REWIND));
    b = lerp(b, full[p.id], gone ** 0.6);
  }
  return t >= REWIND ? lerp(b, 0.3, smooth(REWIND, REWIND + 0.55, t)) : b;
}

/** The camera at rest between its ways: [from, until, where it looks, how wide, how high it stands]. */
export const VIEWS = [
  { to: 1.75, look: [-0.35, 3.5, 0], wide: 9.4, up: 1.6 },
  { from: 2.15, to: 3.45, look: [-0.2, 3.4, 0], wide: 11.6, up: 2.2 },
  { from: 3.85, to: 5.2, look: [3.4, 3.1, 0], wide: 13.4, up: 2.4 },
  { from: 5.75, to: 8.05, look: [-4.4, 3.1, 0], wide: 15, up: 2.4 },
  { from: 8.45, to: 9.85, look: [-1.6, 4.4, -1], wide: 18.2, up: 3 },
  { from: 10.3, to: 11.5, look: [1.6, 7, -2], wide: 20.5, up: 1.5 },
  { from: 11.9, to: 13.5, look: [-1.2, 7.4, -2], wide: 19.5, up: 1.5 },
  { from: 14.1, to: 15.5, look: [0, -9.5, 0], wide: 49, up: 4 },
  { from: 16.2, to: 16.9, look: [-0.1, 2.5, 0], wide: 10.4, up: 1.4 },
  { from: 17.4, to: REWIND, look: [-0.5, 2.5, 0], wide: 8.6, up: 1.3 },
  { from: SECONDS, to: SECONDS + 1, look: [-0.35, 3.5, 0], wide: 9.4, up: 1.6 },
];
export function camera(t) {
  let i = VIEWS.findLastIndex((v) => t >= (v.from ?? 0));
  if (i < 0) i = 0;
  const [a, b] = [VIEWS[i], VIEWS[Math.min(VIEWS.length - 1, i + 1)]];
  const k = b === a ? 0 : smooth(a.to, b.from, t);
  // Widths are mixed by their size, so that a long way out does not start with a jump.
  // While everything comes back, we look from a little further away.
  const step =
    t > REWIND ? 1 + 0.75 * Math.sin((Math.PI * (t - REWIND)) / (SECONDS - REWIND)) ** 2 : 1;
  const wide = Math.exp(lerp(Math.log(a.wide), Math.log(b.wide), k));
  const part = Math.abs(b.wide - a.wide) > 6 ? (wide - a.wide) / (b.wide - a.wide) : k;
  return {
    look: a.look.map((x, j) => lerp(x, b.look[j], part)),
    wide: wide * step,
    up: lerp(a.up, b.up, part),
  };
}
/** 0 day, 1 night. */
export const night = (t) =>
  t >= REWIND ? 1 - smooth(REWIND + 0.05, REWIND + 0.6, t) : 1 - left('sun', t);
