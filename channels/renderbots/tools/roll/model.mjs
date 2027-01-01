/**
 * Film 043: a kitten sleeps in a glass ball that rolls over an abyss. The path has only eight stones, and the last one always flies to the
 * front, until none comes. One unit is the kitten's height when she sits. Everything that moves comes out of `state(t)`; nothing is drawn here.
 */
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => {
  const k = clamp((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};
const lerp = (a, b, k) => a + (b - a) * k;
const mix = (a, b, k) => a.map((x, i) => lerp(x, b[i], k));
/** A value through points [time, value]; it rests in every point. */
export const keys = (t, list) => {
  let i = 0;
  while (i < list.length - 2 && t > list[i + 1][0]) i++;
  const [[a, x], [b, y]] = [list[i], list[i + 1]];
  return lerp(x, y, smooth(a, b, t));
};
/** The ball, and how high above its lowest point she lies on her cushion. */
export const R = 0.98;
export const LIE = 0.27;
/** A stone: along the path, across it, thick; PITCH from one to the next. */
export const STONE = { long: 1.42, wide: 1.9, thick: 0.36 };
export const PITCH = 1.5;
export const COUNT = 8;
export const SPEED = 3.5;
/** So long before the ball would fall, the next stone is there. */
export const JUST = 0.075;
const START = PITCH / 2 - 0.62;
const G = 12;

// ---- The path: straight, a bend to the left and back, seven steps down, and at the end three long hops.
const STEP = 0.34;
export const STAIRS = [17, 23];
/** From here on only one stone is left, and the ball has to hop. */
export const LAST = 28;
export const END = 31;
const turnOf = (n) => (n >= 11 && n <= 13 ? 0.17 : n >= 14 && n <= 16 ? -0.17 : 0);
const wayOf = (n) => (n > LAST ? 2.4 : n >= 11 && n <= 17 ? 1.63 : PITCH);
const PLACES = new Map();
for (let n = -60; n <= 0; n++) PLACES.set(n, { x: n * PITCH, y: 0, z: 0, yaw: 0 });
for (let n = 1; n <= END; n++) {
  const p = PLACES.get(n - 1);
  const yaw = p.yaw + turnOf(n);
  const a = (p.yaw + yaw) / 2;
  const y = p.y - (n >= STAIRS[0] && n <= STAIRS[1] ? STEP : 0);
  PLACES.set(n, { x: p.x + wayOf(n) * Math.cos(a), y, z: p.z - wayOf(n) * Math.sin(a), yaw });
}
export const placeOf = (n) => PLACES.get(n);
/** When the ball is exactly between n - 1 and n, and when stone n has to be there. */
const cross = (n) => ((n - 0.5) * PITCH - START) / SPEED;

// ---- The film.
export const HOP = 0.62;
const H0 = (LAST * PITCH - START) / SPEED;
export const T = {
  hint: 3.1, // a tail tip behind a stone
  bend: 4.45,
  stairs: cross(STAIRS[0]),
  fewer: cross(20),
  hops: H0,
  wait: H0 + 3 * HOP, // the ball lies on the last stone, and no other comes
  tip: H0 + 3 * HOP + 1.42,
  fall: H0 + 3 * HOP + 1.9,
  land: H0 + 3 * HOP + 3.35,
  rest: H0 + 3 * HOP + 4.7,
  toss: 19.1,
  nose: 19.95,
  save: 0, // the stone is there again; set below
  cloud: 21.95,
};
export const SECONDS = 22.45;
export const due = (n) => (n <= LAST ? cross(n) - JUST : H0 + (n - LAST) * HOP - 0.05);

// ---- The stones. Which one serves place n: the one that lay at place `from(n)`. Some are left behind, so they get fewer and fewer.
const FROM = {
  19: 12,
  20: 14,
  21: 15,
  22: 17,
  23: 18,
  24: 20,
  25: 22,
  26: 23,
  27: 25,
  28: 26,
  29: 28,
  30: 29,
  31: 30,
};
const from = (n) => FROM[n] ?? n - COUNT;
const idOf = (n) => (n in FROM ? idOf(FROM[n]) : ((n % COUNT) + COUNT) % COUNT);
const LISTS = Array.from({ length: COUNT }, () => []);
for (let n = -40; n <= END; n++) LISTS[idOf(n)].push(n);
const flightOf = (n) => {
  const c = n - from(n);
  return n > LAST ? 0.53 : [0, 0, 0.33, 0.47, 0.62, 0.7, 0.76, 0.78, 0.78][c];
};
/** In front of whom it flies: place n gets its stone from the side, or from below when there is no time for that. */
const below = (n) => n >= 24;

/** Where a stone is on its way to place n, u from 0 to 1. */
export function flight(n, u) {
  const [a, b] = [placeOf(from(n)), placeOf(n)];
  if (below(n)) {
    const near = n > LAST;
    const k = near ? smooth(0.1, 0.86, u) : smooth(0.2, 0.8, u);
    const deep = near ? 0.75 : 1.0;
    const dip = smooth(0, 0.26, u) * (1 - smooth(0.7, near ? 0.94 : 1, u));
    return {
      x: lerp(a.x, b.x, k),
      y: lerp(a.y, b.y, smooth(0, 0.3, u)) - deep * dip,
      z: lerp(a.z, b.z, k),
      yaw: b.yaw,
      bank: 0,
      pitch: -0.1 * Math.sin(2 * Math.PI * u) * smooth(0.15, 0.4, u) * (1 - smooth(0.7, 0.9, u)),
      u,
    };
  }
  const side = ((from(n) % 2) + 2) % 2 ? 1 : -1;
  const out = side * 3.3 * smooth(0, 0.22, u) * (1 - smooth(0.76, 1, u));
  const k = smooth(0.14, 0.78, u);
  const yaw = lerp(a.yaw, b.yaw, k);
  const up =
    0.95 * Math.sin(Math.PI * clamp(u / 0.66)) ** 1.4 -
    0.62 * Math.sin(Math.PI * clamp((u - 0.6) / 0.4));
  return {
    x: lerp(a.x, b.x, k) + out * Math.sin(yaw),
    y: lerp(a.y, b.y, k) + up,
    z: lerp(a.z, b.z, k) + out * Math.cos(yaw),
    yaw,
    bank: -side * 0.42 * Math.sin(Math.PI * clamp(u / 0.8)),
    pitch: 0,
    u,
  };
}
/** Where the ball is along the path, in places. */
const along = (t) => (t < H0 ? (START + SPEED * t) / PITCH : LAST + (t - H0) / HOP);
/** A stone gives way a little when it arrives, and under the ball: somebody below it has to carry that. */
function gives(n, t) {
  const d = Math.max(0, t - due(n));
  const on = Math.exp(-((((along(t) - n) * PITCH) / 0.8) ** 2));
  return -0.05 * on - 0.07 * Math.sin(d * 16) * Math.exp(-d * 7);
}
const unused = (n) => !LISTS[idOf(n)].includes(n) || LISTS[idOf(n)].at(-1) === n;
/** All stones at a moment. */
export function stones(t) {
  return LISTS.map((list, id) => {
    let i = list.length - 1;
    while (i > 0 && due(list[i]) > t) i--;
    const n = list[i];
    const next = list[i + 1];
    if (next !== undefined) {
      const go = due(next) - flightOf(next);
      if (t > go) {
        const u = (t - go) / flightOf(next);
        const q = { id, n, flying: true, to: next, ...flight(next, u) };
        // It leaves and arrives exactly where a resting stone would be.
        q.y += gives(n, t) * (1 - smooth(0, 0.2, u)) + gives(next, t) * smooth(0.85, 1, u);
        return q;
      }
    }
    const p = placeOf(n);
    const q = {
      id,
      n,
      flying: false,
      x: p.x,
      y: p.y + gives(n, t),
      z: p.z,
      yaw: p.yaw,
      bank: 0,
      pitch: 0,
      u: 1,
    };
    // Nobody fetches it any more: it sinks into the clouds.
    if (unused(n) && n < END) {
      const d = Math.max(0, t - cross(n + 1) - 0.25);
      q.y -= 2.2 * d * d;
      q.pitch = 0.25 * d * d;
      q.bank = (id % 2 ? 0.2 : -0.2) * d * d;
      q.gone = d > 3;
      q.sinks = d > 0;
    }
    return q;
  });
}

// ---- The ball.
/** Its lowest point on the path, without the small movements of the stones. */
function rolling(t) {
  const s = along(t);
  const n = Math.floor(s + 0.5);
  const [a, b, c, d] = [-1, 0, 1, 2].map((i) => placeOf(Math.min(END, Math.floor(s) + i)));
  const k = s - Math.floor(s);
  // A smooth line through the middles of the stones.
  const on = (f) => {
    const [p, q, r, e] = [a[f], b[f], c[f], d[f]];
    return (
      0.5 *
      (2 * q + (r - p) * k + (2 * p - 5 * q + 4 * r - e) * k * k + (3 * q - p - 3 * r + e) * k ** 3)
    );
  };
  const tau = t - cross(n);
  const p = placeOf(n);
  const high = placeOf(n - 1).y - p.y;
  let up = 0;
  if (high > 0) {
    const fall = Math.sqrt((2 * high) / G);
    const back = 0.25 * G * fall;
    const d = tau - fall;
    up = d < 0 ? high - (G * tau * tau) / 2 : Math.max(0, back * d - (G * d * d) / 2);
  }
  const gave = lerp(gives(n - 1, t), gives(n, t), smooth(0, 0.08, tau));
  return {
    at: [on('x'), p.y + up, on('z')],
    yaw: on('yaw'),
    gave: high > 0 ? Math.max(gave, gives(n, t)) : gave,
  };
}
const LASTING = placeOf(END);
const EDGE = LASTING.x + STONE.long / 2;
const G2 = 14;
const ROLL = { a: 0.9, v: 3.0 };
const OFF = [EDGE + R * Math.sin(ROLL.a), LASTING.y + R * Math.cos(ROLL.a)];
const falling = (d) => [
  OFF[0] + ROLL.v * Math.cos(ROLL.a) * d,
  OFF[1] - ROLL.v * Math.sin(ROLL.a) * d - (G2 * d * d) / 2,
];

// ---- The giant. GIANT is her height when she sits; she lies with her face along the path.
export const GIANT = 16;
/** Lowest way of the ball's middle over her back, her head and her nose, in her own measure; measured on her skin, every 0.02. */
const OVER = [
  0.6153, 0.6345, 0.6501, 0.6631, 0.674, 0.6833, 0.6924, 0.7001, 0.7065, 0.7117, 0.716, 0.7194,
  0.7222, 0.7248, 0.7267, 0.728, 0.7288, 0.7291, 0.7292, 0.7291, 0.7288, 0.728, 0.7267, 0.7248,
  0.7222, 0.7194, 0.716, 0.7117, 0.7244, 0.7355, 0.7448, 0.7538, 0.7608, 0.7661, 0.7697, 0.7725,
  0.7745, 0.775, 0.7739, 0.7712, 0.7684, 0.7642, 0.7582, 0.7504, 0.7411, 0.7313, 0.7192, 0.7044,
  0.6863, 0.6663, 0.6437, 0.614, 0.5702, 0.5133,
];
export const over = (z) => {
  const s = clamp((z + 0.36) / 0.02, 0, OVER.length - 1.001);
  const i = Math.floor(s);
  return lerp(OVER[i], OVER[i + 1], s - i);
};
const TOUCH = -0.08;
const LAND = falling(T.land - T.fall);
/** Where she lies: the middle of her belly on the rock. */
export const HOME = [LAND[0] - TOUCH * GIANT, LAND[1] - over(TOUCH) * GIANT, LASTING.z];
/** She breathes, and gives way softly when something falls on her. */
export const sinks = (t) => {
  const d = t - T.land;
  return d <= 0 ? 0 : -0.45 * Math.sin(d * 5) * Math.exp(-d * 2.6);
};
const onGiant = (z, y, t) => [HOME[0] + z * GIANT, HOME[1] + y * GIANT + sinks(t), HOME[2]];
/** Her bounces over the back: [from, to, start, end]. */
const BOUNCES = [
  [TOUCH, 0.17, 0, 0.72],
  [0.17, 0.3, 0.72, 1.06],
];
const REST = 0.385;
const LEAVE = 0.62;
const V = [4.7, -5.2];
/** The height of the stone that catches her under the nose. */
const CATCH = 0.34;
const LONG = (() => {
  const h = (over(LEAVE) - CATCH) * GIANT;
  return (V[1] + Math.sqrt(V[1] ** 2 + 2 * G2 * h)) / G2;
})();
const OFFNOSE = T.nose + 0.62;
T.save = OFFNOSE + LONG;
const UNDER = [LEAVE + (V[0] * LONG) / GIANT, CATCH - R / GIANT, 0];
/** The tail lifts stone and ball up into the clouds. */
const lifted = (t) =>
  13 * clamp((t - T.save - 0.12) / 1.1) ** 2 - 0.35 * Math.sin(Math.PI * clamp((t - T.save) / 0.3));

export function ball(t) {
  if (t < T.wait) {
    const q = rolling(t);
    if (t < H0) {
      let y = q.at[1] + q.gave + R;
      // On the steps it also rolls over the edges of two stones.
      const n = Math.floor(along(t) + 0.5);
      if (n >= STAIRS[0])
        for (const m of [n - 1, n]) {
          const out = Math.max(0, Math.abs(q.at[0] - placeOf(m).x) - STONE.long / 2);
          if (out < R) y = Math.max(y, placeOf(m).y + gives(m, t) + Math.sqrt(R * R - out * out));
        }
      return { at: [q.at[0], y, q.at[2]], yaw: q.yaw };
    }
    const d = (t - H0) % HOP;
    // Uneven stones under a hop are taken along at its two ends.
    const gave = lerp(gives(Math.floor(along(t)), t), 0, smooth(0, 0.1, d));
    const g = (8 * 0.72) / HOP ** 2;
    return { at: [q.at[0], LASTING.y + R + gave + (g * d * (HOP - d)) / 2, q.at[2]], yaw: q.yaw };
  }
  if (t < T.fall) {
    const d = t - T.wait;
    const long = T.tip - T.wait;
    // It rolls on, slower and slower, comes back a little, and then it goes over the edge.
    const x =
      d < 0.62
        ? 0.5 * Math.sin((d / 0.62) * (Math.PI / 2)) * 1
        : keys(d, [
            [0.62, 0.5],
            [0.98, 0.2],
            [long, 0.71],
          ]);
    const gave = gives(END, t) * (1 - smooth(long - 0.1, long + 0.1, d));
    const a = ROLL.a * clamp((t - T.tip) / (T.fall - T.tip)) ** 1.75;
    return {
      at: [LASTING.x + x + R * Math.sin(a), LASTING.y + R * Math.cos(a) + gave, LASTING.z],
      yaw: 0,
    };
  }
  if (t < T.land) {
    const [x, y] = falling(t - T.fall);
    return { at: [x, y, LASTING.z], yaw: 0 };
  }
  const d = t - T.land;
  for (const [a, b, s, e] of BOUNCES)
    if (d < e) {
      const k = (d - s) / (e - s);
      const z = lerp(a, b, k);
      return {
        at: onGiant(z, lerp(over(a), over(b), k) + (G2 * (d - s) * (e - d)) / 2 / GIANT, t),
        yaw: 0,
      };
    }
  if (t < OFFNOSE) {
    const z =
      t < T.nose
        ? REST - (REST - 0.3) * Math.exp(-(d - 1.06) * 5) * Math.cos((d - 1.06) * 4)
        : REST + (LEAVE - REST) * clamp((t - T.nose) / 0.62) ** 2;
    return { at: onGiant(z, over(z), t), yaw: 0 };
  }
  if (t < T.save) {
    const e = t - OFFNOSE;
    return {
      at: [
        HOME[0] + LEAVE * GIANT + V[0] * e,
        HOME[1] + over(LEAVE) * GIANT + V[1] * e - (G2 * e * e) / 2 + sinks(t),
        HOME[2],
      ],
      yaw: 0,
    };
  }
  return {
    at: [
      HOME[0] + UNDER[0] * GIANT + 0.25 * smooth(T.save, T.save + 0.8, t),
      HOME[1] + UNDER[1] * GIANT + R + lifted(t),
      HOME[2],
    ],
    yaw: 0,
  };
}
/** How far the ball has rolled: its way along the path. */
const WAY = (() => {
  const list = [0];
  let [s, a] = [0, ball(-1).at];
  for (let i = 1; i <= (SECONDS + 1) * 120; i++) {
    const b = ball(-1 + i / 120).at;
    s += (b[0] >= a[0] ? 1 : -1) * Math.hypot(b[0] - a[0], b[2] - a[2]);
    list.push(s);
    a = b;
  }
  return list;
})();
const rolled = (t) => {
  const s = clamp((t + 1) * 120, 0, WAY.length - 1.001);
  return lerp(WAY[Math.floor(s)], WAY[Math.floor(s) + 1], s % 1);
};

// ---- The tail of the giant.
/** The stone that she carries on the tip of her tail at the end. */
export function carried(t) {
  if (t < T.land + 0.5) return null;
  const k = smooth(T.nose + 0.05, T.save - 0.12, t);
  const high = [0.84, 0.64, 0.29];
  const at = mix(high, UNDER, k);
  // It comes up beside her face, and hops on the tip, as all of them have done before.
  const rise = 7 * (1 - smooth(T.land + 0.7, T.land + 1.6, t));
  const d = clamp((t - T.toss) / 0.56);
  const hop = 1.5 * 4 * d * (1 - d);
  const wink = -0.3 * Math.sin(Math.PI * clamp((t - T.toss + 0.22) / 0.22));
  const up = (t > T.save ? lifted(t) : 0) - rise;
  const p = [HOME[0] + at[0] * GIANT, HOME[1] + at[1] * GIANT + up + wink, HOME[2] + at[2] * GIANT];
  return {
    id: 3,
    x: p[0],
    y: p[1] + hop,
    z: p[2],
    yaw: 0.9 * Math.sin(Math.PI * d) * 0.3,
    bank: 0,
    pitch: 0,
    tip: p,
  };
}
export const TAIL = { thick: 0.85, gap: -0.07 };
/** Points of the tail from its root to its tip, or null. */
export function tail(t) {
  const c = carried(t);
  const low = STONE.thick + TAIL.gap;
  if (c) {
    const [x, y, z] = c.tip;
    const g = (a, b, d) => [HOME[0] + a * GIANT, HOME[1] + b * GIANT, HOME[2] + d * GIANT];
    const top = y - low;
    const foot = HOME[1] + 1.1;
    return [
      g(-0.3, 0.09, 0.3),
      g(0, 0.07, 0.62),
      g(0.45, 0.07, 0.72),
      [
        lerp(HOME[0] + 0.86 * GIANT, x + 1, 0.5),
        foot + 0.1,
        lerp(HOME[2] + 0.58 * GIANT, z + 2, 0.45),
      ],
      [x + 0.9, lerp(foot, top, 0.42), z + 0.5],
      [x + 0.25, lerp(foot, top, 0.76), z + 0.1],
      [x, top, z],
    ];
  }
  // Only once, early, and half hidden: who is it that carries the stones?
  const n = 10;
  const u = (t - due(n) + flightOf(n)) / flightOf(n);
  if (u < 0 || u > 1.25) return null;
  const q = flight(n, clamp(u));
  const k = smooth(0.06, 0.26, u) * (1 - smooth(0.5, 0.82, u));
  const x = q.x - 0.4 * (1 - k);
  const z = Math.min(q.z, -2.6) - 0.6 * (1 - k);
  const y = lerp(-12, q.y - low - 0.1, k);
  return [0, 1, 2, 3, 4, 5, 6].map((i) => {
    const d = (6 - i) / 6;
    return [x - 4 * d * d + 1.6 * Math.sin(d * 7) * d, y - 34 * d, z - 8 * d];
  });
}

// ---- The camera. Places are seen from the ball's lowest point, in the direction of the path, or from the giant.
const SHOTS = {
  open: {
    from: [4.0, 2.45, 1.15],
    look: [0.35, 0.5, 0.02],
    fov: 54,
    open: 0.01,
    yaw: 1.22,
    reach: 9,
  },
  row: {
    from: [4.3, 5.4, 6.6],
    look: [-1.3, 0.1, -0.5],
    fov: 54,
    open: 0.006,
    yaw: 0.6,
    reach: 11,
  },
  bend: {
    from: [-3.9, 3.5, 2.7],
    look: [1.15, 0.25, -0.1],
    fov: 56,
    open: 0.008,
    yaw: -0.7,
    reach: 9,
  },
  steps: {
    from: [4.7, 1.75, 2.9],
    look: [0.05, 0.75, 0],
    fov: 56,
    open: 0.008,
    yaw: 0.95,
    reach: 9,
  },
  few: { from: [4.9, 3.9, 2.0], look: [-0.9, 0.2, 0], fov: 54, open: 0.008, yaw: 1.1, reach: 9 },
  hops: { from: [2.0, 1.9, 6.6], look: [0.35, 0.35, 0], fov: 54, open: 0.008, yaw: 0.25, reach: 9 },
  wait: { from: [3.3, 3.1, 2.75], look: [0.45, 0.2, 0], fov: 54, open: 0.01, yaw: 0.85, reach: 9 },
  fall: { from: [3.0, 3.5, 3.9], look: [0.1, -0.2, 0], fov: 56, open: 0.008, yaw: 0.75, reach: 11 },
  land: {
    giant: true,
    from: [0.52, 0.98, 0.42],
    look: [0.06, 0.7, 0],
    fov: 56,
    open: 0.01,
    yaw: 0.85,
    reach: 14,
  },
  face: {
    giant: true,
    from: [2.06, 0.78, 0.17],
    look: [0.36, 0.53, 0.075],
    fov: 50,
    open: 0.02,
    yaw: 1.5,
    reach: 19,
  },
  save: {
    from: [5.0, 2.3, 1.9],
    look: [0.0, 0.75, 0.02],
    fov: 54,
    open: 0.01,
    yaw: 1.2,
    reach: 12,
  },
};
/** [when it is there, how long the way took, shot] */
const CUTS = [
  [-1, 0, 'open'],
  [2.95, 0.95, 'row'],
  [5.5, 1.0, 'bend'],
  [T.stairs + 0.65, 1.0, 'steps'],
  [T.fewer + 1.5, 1.1, 'few'],
  [T.hops + 0.35, 0.9, 'hops'],
  [T.wait + 0.3, 0.85, 'wait'],
  [T.fall + 0.35, 0.75, 'fall'],
  [T.land + 0.38, 0.95, 'land'],
  [T.land + 1.4, 0.95, 'face'],
  [T.save + 0.02, 0.75, 'save'],
];
const ease = (k) => k * k * k * (k * (k * 6 - 15) + 10);
const mean = (t, wide, f) => {
  const list = Array.from({ length: 9 }, (_, i) => f(t + ((i - 4) / 4) * wide));
  return list[0].map((_, i) => list.reduce((s, p) => s + p[i], 0) / 9);
};
/** What the camera follows: the ball without its small jumps. */
const calm = (t) =>
  mean(t, 0.26, (x) => {
    if (x < H0) {
      const q = rolling(x);
      return [...q.at, q.yaw];
    }
    const q = ball(x);
    // While the ball waits the camera stays with the stone: one sees how near the edge is.
    if (x > T.wait && x < T.tip)
      q.at[0] = lerp(
        LASTING.x + 0.42,
        q.at[0],
        1 - smooth(T.wait, T.wait + 0.3, x) * (1 - smooth(T.tip - 0.3, T.tip, x)),
      );
    return [q.at[0], x < T.wait ? LASTING.y + 0.3 : q.at[1] - R, q.at[2], q.yaw];
  });
const course = (t) => mean(t, 0.6, (x) => [ball(x).yaw])[0];
export function shot(t) {
  const a = calm(t);
  const yaw = course(t);
  const see = (s) => {
    const put = ([x, y, z]) =>
      s.giant
        ? [HOME[0] + x * GIANT, HOME[1] + y * GIANT, HOME[2] + z * GIANT]
        : [
            a[0] + x * Math.cos(yaw) + z * Math.sin(yaw),
            a[1] + y,
            a[2] - x * Math.sin(yaw) + z * Math.cos(yaw),
          ];
    return { ...s, from: put(s.from), look: put(s.look) };
  };
  let c = see(SHOTS[CUTS[0][2]]);
  for (const [at, way, name] of CUTS.slice(1)) {
    const k = clamp((t - at + way) / way);
    if (k <= 0) continue;
    const [s, e] = [see(SHOTS[name]), ease(k)];
    c = {
      from: mix(c.from, s.from, e),
      look: mix(c.look, s.look, e),
      ...Object.fromEntries(['fov', 'open', 'yaw', 'reach'].map((f) => [f, lerp(c[f], s[f], e)])),
    };
  }
  return c;
}

/** White all over the picture while the film goes back to its beginning. */
export const white = (t) =>
  smooth(T.cloud - 0.42, T.cloud - 0.06, t) * (1 - smooth(T.cloud + 0.02, T.cloud + 0.42, t));
export function state(time) {
  // Behind the cloud lies the first picture, a moment before it begins.
  const t = time >= T.cloud ? time - SECONDS : time;
  const b = ball(t);
  const late = t > T.land;
  const all = stones(t).map((q) => ({ ...q, hidden: Boolean(q.gone) || late }));
  return {
    t,
    ball: b,
    roll: rolled(t) / R,
    lean: 0.9 * (course(t + 0.15) - course(t - 0.15)),
    stones: all,
    carried: carried(t),
    tail: tail(t),
    giant: t > T.fall - 0.1,
    veil: smooth(T.tip, T.fall, t),
    sinks: sinks(t),
    shot: shot(t),
    white: white(time),
  };
}
/** The ball as seen from a stone: middle of the ball in the stone's own directions. */
export function inStone(s, p) {
  let [x, y, z] = [p[0] - s.x, p[1] - s.y, p[2] - s.z];
  [x, z] = [x * Math.cos(s.yaw) - z * Math.sin(s.yaw), x * Math.sin(s.yaw) + z * Math.cos(s.yaw)];
  [y, z] = [
    y * Math.cos(s.bank) + z * Math.sin(s.bank),
    -y * Math.sin(s.bank) + z * Math.cos(s.bank),
  ];
  return [
    x * Math.cos(s.pitch) + y * Math.sin(s.pitch),
    -x * Math.sin(s.pitch) + y * Math.cos(s.pitch),
    z,
  ];
}
/** Air between a stone with all its tilt and a round thing. */
export function air(stone, p, r = R) {
  const c = inStone(stone, p);
  const q = [
    clamp(c[0], -STONE.long / 2, STONE.long / 2),
    clamp(c[1], -STONE.thick, 0),
    clamp(c[2], -STONE.wide / 2, STONE.wide / 2),
  ];
  return Math.hypot(c[0] - q[0], c[1] - q[1], c[2] - q[2]) - r;
}
