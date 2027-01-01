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
export const STONE = { long: 1.36, wide: 1.9, thick: 0.36 };
export const PITCH = 1.5;
export const COUNT = 8;
export const SPEED = 3.9;
/** So long before the ball would fall, the next stone is there. */
export const JUST = 0.075;
const G = 12;

// ---- The path: straight, seven steps down, and at the end three long hops.
const STEP = 0.34;
export const STAIRS = [13, 19];
/** From here on only one stone is left, and the ball has to hop. */
export const LAST = 24;
export const END = 27;
const wayOf = (n) => (n > LAST ? 2.1 : PITCH);
const PLACES = new Map();
for (let n = -60; n <= 0; n++) PLACES.set(n, { x: n * PITCH, y: 0, z: 0, yaw: 0 });
for (let n = 1; n <= END; n++) {
  const p = PLACES.get(n - 1);
  const y = p.y - (n >= STAIRS[0] && n <= STAIRS[1] ? STEP : 0);
  PLACES.set(n, { x: p.x + wayOf(n), y, z: 0, yaw: 0 });
}
export const placeOf = (n) => PLACES.get(n);
/** Two stones come almost too late: the ball already hangs over the edge, and nearly stands still there.
 * hang: where between n - 1 and n it is slowest, spare: how long after that the stone is there, low: how deep it comes in under the ball. */
const LATES = [
  { n: 1, hang: 0.733, long: 1.2, deep: 0.95, spare: 0.2, low: 0.2 },
  { n: 8, hang: 0.655, long: 1.3, deep: 0.94, spare: 0.25, low: 0.19 },
];
/** The film begins while the ball already hangs over the first edge: this is when it is slowest. */
const OPENS = 0.2;
/** Where the ball would be at 0 without these moments. */
const START = LATES[0].hang * PITCH - SPEED * (OPENS - (LATES[0].deep * LATES[0].long) / 4);
let lost = 0;
for (const l of LATES) {
  l.at = ((l.n - 1 + l.hang) * PITCH - START) / SPEED + lost + (l.deep * l.long) / 4;
  lost += (l.deep * l.long) / 2;
}
const lateOf = (n) => LATES.find((l) => l.n === n);
export const FIRST = LATES[0].n;
export const LATE = LATES[1].n;
/** When the ball is slowest. */
export const BRINK = LATES[1].at;
/** The time that the ball would have needed without these moments. */
const even = (t) =>
  LATES.reduce((p, { at, long, deep }) => {
    const d = clamp(t - at + long / 2, 0, long);
    return p - deep * (d / 2 - (long * Math.sin((2 * Math.PI * d) / long)) / (4 * Math.PI));
  }, t);
const when = (p) => {
  let [a, b] = [p, p + lost];
  for (let i = 0; i < 40; i++) {
    const m = (a + b) / 2;
    if (even(m) < p) a = m;
    else b = m;
  }
  return b;
};
/** When the ball is exactly between n - 1 and n, and when stone n has to be there. */
export const cross = (n) => when(((n - 0.5) * PITCH - START) / SPEED);

// ---- The film.
export const HOP = 0.5;
const H0 = when((LAST * PITCH - START) / SPEED);
/** The film ends while the ball rolls over place 0 of its own beginning. */
export const SECONDS = 20.4;
const HOLD = (2 * PITCH + START) / SPEED;
const SILENCE = 1.05;
export const T = {
  hint: 0, // her tail lays one of them; set below
  brink: BRINK,
  stairs: cross(STAIRS[0]),
  fewer: cross(16),
  hops: H0,
  wait: H0 + 3 * HOP, // the ball lies on the last stone, and no other comes
  tip: H0 + 3 * HOP + SILENCE,
  fall: H0 + 3 * HOP + SILENCE + 0.48,
  land: H0 + 3 * HOP + SILENCE + 1.93,
  lays: 0, // her tail begins to lay a path; set below
  nose: 0, // the ball begins to roll over her forehead; set below
  boop: 0, // it touches her nose; set below
  save: SECONDS - HOLD, // it is on the path again
  cut: SECONDS - 0.25, // a stone flies past the camera, and behind it is the first picture
};
/** Two come quickly, and then her tail has time for a single one, the first in a wide gap. */
const QUICK = { 5: 1.64, 6: 1.81 };
/** Two stones that wait on the far side of the gap from the beginning. */
export const WAITING = [9, 10];
const SPARE = { 7: 0.03, 11: 0.04, 12: 0.06 };
export const due = (n) =>
  WAITING.includes(n)
    ? -99
    : lateOf(n)
      ? lateOf(n).at + lateOf(n).spare
      : QUICK[n]
        ? QUICK[n]
        : n <= LAST
          ? cross(n) - (SPARE[n] ?? JUST)
          : H0 + (n - LAST) * HOP - 0.05;

// ---- The stones. Which one serves place n: the one that lay at place `from(n)`. Some are left behind, so they get fewer and fewer.
const FROM = {
  7: 2,
  8: -1,
  11: 1,
  12: 3,
  13: 4,
  14: 5,
  15: 8,
  16: 10,
  17: 11,
  18: 13,
  19: 14,
  20: 16,
  21: 18,
  22: 19,
  23: 21,
  24: 22,
  25: 24,
  26: 25,
  27: 26,
};
const from = (n) => FROM[n] ?? n - COUNT;
const idOf = (n) =>
  n in FROM
    ? idOf(FROM[n])
    : WAITING.includes(n)
      ? COUNT + WAITING.indexOf(n)
      : ((n % COUNT) + COUNT) % COUNT;
const LISTS = Array.from({ length: COUNT + WAITING.length }, () => []);
for (let n = -40; n <= END; n++) LISTS[idOf(n)].push(n);
/** This one is laid by her tail, and one sees it. */
export const SHOWN = 7;
/** The stone that breaks away behind the ball, and when. */
const LOST = 0;
export const BREAKS = 0.5;
const flightOf = (n) => {
  const c = n - from(n);
  if (n === SHOWN) return 1;
  return n > LAST ? 0.43 : [0, 0, 0.3, 0.43, 0.56, 0.64, 0.7, 0.74, 0.74][Math.min(c, 8)];
};
/** In front of whom it flies: place n gets its stone from the side, or from below when there is no time for that. */
const below = (n) => n >= 20;

/** Where a stone is on its way to place n, u from 0 to 1. */
export function flight(n, u) {
  const [a, b] = [placeOf(from(n)), placeOf(n)];
  if (below(n)) {
    const near = n > LAST;
    const k = near ? smooth(0.1, 0.86, u) : smooth(0.2, 0.8, u);
    const deep = near ? 0.5 : 1.0;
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
  if (n === SHOWN) {
    // Beside and below the path, so that one sees all of the stone and who carries it.
    const q = arc(a, b, 1, u, 2.5, 0);
    const k = smooth(0.14, 0.78, u);
    return {
      ...q,
      y: lerp(a.y, b.y, k) - 1.5 * smooth(0.1, 0.34, u) * (1 - smooth(0.66, 0.98, u)),
      bank: 0,
      u,
    };
  }
  const side = !lateOf(n) && ((from(n) % 2) + 2) % 2 ? 1 : -1;
  const q = { ...arc(a, b, side, u), u };
  if (n !== LATE) return q;
  // The big one comes out of the depth between the two stones, and her tail pushes it.
  const k = smooth(0.46, 0.76, u);
  const up = -1.9 * (1 - smooth(0.72, 1, u));
  return {
    ...q,
    x: lerp(q.x, b.x, k),
    y: lerp(q.y, b.y + up, k),
    z: lerp(q.z, b.z, smooth(0.46, 0.84, u)),
    bank: q.bank * (1 - k),
  };
}
/** The way of a stone from a to b: out to the side, up, forward, and in from below. */
function arc(a, b, side, u, wide = 3.3, tall = 0.95) {
  const out = side * wide * smooth(0, 0.22, u) * (1 - smooth(0.76, 1, u));
  const k = smooth(0.14, 0.78, u);
  const yaw = lerp(a.yaw, b.yaw, k);
  const up =
    tall * Math.sin(Math.PI * clamp(u / 0.66)) ** 1.4 -
    0.62 * Math.sin(Math.PI * clamp((u - 0.6) / 0.4));
  return {
    x: lerp(a.x, b.x, k) + out * Math.sin(yaw),
    y: lerp(a.y, b.y, k) + up,
    z: lerp(a.z, b.z, k) + out * Math.cos(yaw),
    yaw,
    bank: -side * 0.42 * Math.sin(Math.PI * clamp(u / 0.8)),
    pitch: 0,
  };
}
/** Where the ball is along the path, in places. */
const along = (t) => (t < H0 ? (START + SPEED * even(t)) / PITCH : LAST + (t - H0) / HOP);
/** A stone gives way a little when it arrives, and under the ball: somebody below it has to carry that. */
function gives(n, t) {
  const d = Math.max(0, t - due(n));
  const on = Math.exp(-((((along(t) - n) * PITCH) / 0.8) ** 2));
  // The late one comes in under the hanging ball and lifts it again.
  const late = lateOf(n);
  const low = late ? -late.low * (1 - smooth(0, 0.34, d)) : 0;
  return low - 0.05 * on - 0.07 * Math.sin(d * 16) * Math.exp(-d * 7);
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
      const d = Math.max(
        0,
        t - (n === LOST ? BREAKS : Math.max(cross(n + 1) + 0.25, due(n + 1) + 0.12)),
      );
      q.y -= (n === LOST ? 9 : 2.2) * d * d;
      if (n === LOST) {
        // It slides out to the side: in the first shot one sees it fall.
        q.z += 2.1 * d;
        q.bank = 1.9 * d;
      } else {
        q.pitch = 0.25 * d * d;
        q.bank = (id % 2 ? 0.2 : -0.2) * d * d;
      }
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
/** So far above her skin the ball rolls: she sinks through the fur and lies on it softly. */
export const DEEP = -0.03;
/** Lowest way of the ball's middle over her back, her head and her nose, in her own measure; measured on her skin, every 0.02. */
const OVER = [
  0.6016, 0.6206, 0.6365, 0.6502, 0.662, 0.6721, 0.6807, 0.6885, 0.695, 0.7005, 0.7049, 0.7087,
  0.7116, 0.714, 0.7156, 0.7169, 0.7176, 0.7181, 0.7181, 0.7181, 0.7176, 0.7169, 0.7156, 0.714,
  0.7116, 0.7087, 0.7049, 0.7005, 0.7112, 0.7234, 0.7335, 0.7421, 0.7491, 0.7546, 0.759, 0.7619,
  0.7635, 0.764, 0.763, 0.7609, 0.7575, 0.7527, 0.7466, 0.739, 0.7296, 0.7187, 0.7057, 0.6906,
  0.6725, 0.6511, 0.6251, 0.5916, 0.5436, 0.4944,
];
export const over = (z) => {
  const s = clamp((z + 0.36) / 0.02, 0, OVER.length - 1.001);
  const i = Math.floor(s);
  return lerp(OVER[i], OVER[i + 1], s - i) + DEEP / GIANT;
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
/** Her nose in her own measure: its middle, and in units how thick it is, seen from the side. */
export const NOSE = { at: [0.7207, 0.4181], r: 0.293 };
/** Here the ball lies on her face and touches the top of the nose. */
const LEAVE = (() => {
  let [a, b] = [0.66, 0.7];
  for (let i = 0; i < 30; i++) {
    const m = (a + b) / 2;
    const d = Math.hypot(m - NOSE.at[0], over(m) - NOSE.at[1]) * GIANT - R - NOSE.r;
    if (d > 0.002) a = m;
    else b = m;
  }
  return a;
})();
/** The nose throws it up again, for a round hop over it. */
const V = [2.65, 5.1];
/** So long it lies on the nose, which gives way and comes back. */
const PRESS = 0.13;
/** The height of the path that catches her under the nose. */
const CATCH = (2.7 + R) / GIANT;
/** So long the hop takes, and how strongly it is pulled down so that it then lies on the path. */
const LONG = 1.030305623068;
const PULL = (2 * (V[1] * LONG + (over(LEAVE) - CATCH) * GIANT)) / LONG ** 2;
const OFFNOSE = T.save - LONG;
T.boop = OFFNOSE - PRESS;
/** So long it rolls over her forehead, faster and faster. */
const DOWN = 1.3;
const FASTER = 1.5;
T.nose = T.boop - DOWN;
/** The way over her forehead, in equal steps of z: how long it is up to there. */
const FACE = (() => {
  const list = [0];
  const step = (LEAVE - REST) / 200;
  for (let i = 1; i <= 200; i++) {
    const z = REST + i * step;
    list.push(list[i - 1] + Math.hypot(step, over(z) - over(z - step)) * GIANT);
  }
  return list;
})();
const faceAt = (k) => {
  const s = k * FACE.at(-1);
  let i = 0;
  while (i < 199 && FACE[i + 1] < s) i++;
  return REST + ((i + (s - FACE[i]) / (FACE[i + 1] - FACE[i])) / 200) * (LEAVE - REST);
};
/** How fast it comes onto the nose. */
const COMES = (() => {
  const d = 0.004;
  const v = (FASTER * FACE.at(-1)) / DOWN;
  const way = [d, over(LEAVE) - over(LEAVE - d)];
  return way.map((x) => (v * x) / Math.hypot(...way));
})();
/** How far ball and nose give way together, [forward, up]. */
const press = (u) => COMES.map((v, i) => PRESS * (v * u * (1 - u) ** 2 - V[i] * u * u * (1 - u)));
/** What the nose does: it gives way, and when the ball is off it twitches. [forward, up, to the side, how much bigger], and the whiskers. */
export function twitch(t) {
  const d = t - OFFNOSE;
  if (d < 0)
    return { nose: [...(t < T.boop ? [0, 0] : press((t - T.boop) / PRESS)), 0, 0], hairs: 0 };
  const on = smooth(0, 0.14, d) * (1 - smooth(0.42, 0.72, d));
  return {
    nose: [0, on * (0.07 + 0.06 * Math.sin(d * 27)), 0.24 * on * Math.sin(d * 27), 0.2 * on],
    hairs: on * (0.05 + 0.06 * Math.sin(d * 27)),
  };
}
/** The path in front of her nose is the path of the beginning: this far away from it. */
const AWAY = [
  HOME[0] + LEAVE * GIANT + V[0] * LONG + 2 * PITCH + 0.24,
  HOME[1] + CATCH * GIANT - R,
  HOME[2],
];
/** The first stone gives way when she comes down on it. */
const caught = (t) => -0.14 * Math.sin(Math.PI * clamp((t - T.save) / 0.26));

export function ball(t) {
  if (t < T.wait) {
    const q = rolling(t);
    if (t < H0) {
      let y = q.at[1] + q.gave + R;
      // On the steps it also rolls over the edges of two stones.
      const n = Math.floor(along(t) + 0.5);
      const on = (m) => {
        const p = placeOf(m);
        const out = Math.max(0, Math.hypot(q.at[0] - p.x, q.at[2] - p.z) - STONE.long / 2);
        return out < R && t >= due(m) ? p.y + gives(m, t) + Math.sqrt(R * R - out * out) : -99;
      };
      const s = along(t);
      const late = lateOf(Math.ceil(s));
      if (late) y = Math.max(on(late.n - 1), on(late.n));
      if (n >= STAIRS[0]) y = Math.max(y, on(n - 1), on(n));
      return { at: [q.at[0], y, q.at[2]], yaw: q.yaw };
    }
    const d = (t - H0) % HOP;
    // Uneven stones under a hop are taken along at its two ends.
    const gave = lerp(gives(Math.floor(along(t)), t), 0, smooth(0, 0.1, d));
    const g = (8 * 0.36) / HOP ** 2;
    return { at: [q.at[0], LASTING.y + R + gave + (g * d * (HOP - d)) / 2, q.at[2]], yaw: q.yaw };
  }
  if (t < T.fall) {
    const d = t - T.wait;
    const long = T.tip - T.wait;
    // It rolls on, slower and slower, comes back a little, and then it goes over the edge.
    const x =
      d < 0.45
        ? 0.48 * Math.sin((d / 0.45) * (Math.PI / 2))
        : keys(d, [
            [0.45, 0.48],
            [0.74, 0.22],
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
  if (t < T.boop) {
    const z =
      t < T.nose
        ? REST - (REST - 0.3) * Math.exp(-(d - 1.06) * 5) * Math.cos((d - 1.06) * 4)
        : faceAt(clamp((t - T.nose) / DOWN) ** FASTER);
    return { at: onGiant(z, over(z), t), yaw: 0 };
  }
  if (t < OFFNOSE) {
    const [x, y] = press((t - T.boop) / PRESS);
    const at = onGiant(LEAVE, over(LEAVE), t);
    return { at: [at[0] + x, at[1] + y, at[2]], yaw: 0 };
  }
  if (t < T.save) {
    const e = t - OFFNOSE;
    return {
      at: [
        HOME[0] + LEAVE * GIANT + V[0] * e,
        HOME[1] + over(LEAVE) * GIANT + V[1] * e - (PULL * e * e) / 2 + sinks(t),
        HOME[2],
      ],
      yaw: 0,
    };
  }
  // From here on everything is as it was before the first picture.
  const first = ball(t - SECONDS).at;
  const fast = -0.24 * Math.exp(-5 * (t - T.save));
  return {
    at: [AWAY[0] + first[0] + fast, AWAY[1] + first[1] + caught(t), AWAY[2] + first[2]],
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
/** In the air it turns so much more that it comes to the end exactly as it begins. */
const MORE = (() => {
  const d = (rolled(T.cut - SECONDS) - rolled(T.cut)) / R / (2 * Math.PI);
  return (d - Math.round(d)) * 2 * Math.PI;
})();
export const rollOf = (t) => rolled(t) / R + MORE * smooth(T.fall, T.land, t);

// ---- The tail of the giant.
/** Stones that hover beside her cheek, the nearest first, and the places where she lays them: [id, place]. */
const LAID = [
  [6, -2],
  [7, -1],
  [0, 0],
];
/** Two beats of the beginning for every stone: slow enough to follow each of them. */
const BEAT = (2 * PITCH) / SPEED;
const FLY = 0.56;
T.lays = T.land + 1.05;
const laidAt = (i) => T.lays + FLY + i * BEAT;
/** When the three are there. */
export const LAYS = [0, 1, 2].map(laidAt);
/** The fourth one she throws past the camera. */
export const THROW = T.cut - 0.87;
const inFront = (n) => ({ x: AWAY[0] + n * PITCH, y: AWAY[1], z: AWAY[2], yaw: 0 });
/** A second row beside the path. */
const beside = (i) => ({
  x: inFront(-2).x - 0.2 + 1.6 * i,
  y: AWAY[1] - 0.3,
  z: HOME[2] + 3.1,
  yaw: 0,
});
/** The stones at the end, and who of them she has on the tip of her tail. */
export function finale(t) {
  if (t < T.land) return [];
  const list = LAID.map(([id, n], i) => {
    const u = clamp((t - laidAt(i) + FLY) / FLY);
    const [a, b] = [beside(i), inFront(n)];
    const d = Math.max(0, t - laidAt(i));
    const q = arc(a, b, 1, u, 0, 1.5);
    // It passes the stone before it with more air, and then slides up to it.
    q.x += 0.4 * smooth(0.2, 0.46, u) * (1 - smooth(0.74, 0.98, u));
    const waits = 0.1 * Math.sin(t * 2.2 + i) * (1 - smooth(0, 0.3, u));
    q.y += waits + gives(n, t - SECONDS) * smooth(0.85, 1, u);
    if (d > 0) q.y -= 0.07 * Math.sin(d * 16) * Math.exp(-d * 7);
    if (i < 2) q.y += caught(t) * (i ? 0.75 : 1);
    return { id, n, place: u >= 1, flying: u > 0 && u < 1, ...q, u };
  });
  if (t < THROW)
    list.push({
      ...{ id: 1, n: 1, place: false, flying: false, bank: 0, pitch: 0, u: 0 },
      ...fourth(t),
    });
  return list;
}
const fourth = (t) => {
  const q = beside(-1);
  return { ...q, y: q.y + 0.1 * Math.sin(t * 2.2 + 3) };
};
/** Its way to the camera, as the camera sees it: [seconds before the cut, right, up (1 is the edge of the picture), how far away]. */
const TOSS = [
  [-0.87, -0.51, -0.38, 14],
  [-0.62, -0.74, -0.34, 8.8],
  [-0.46, -0.8, -0.38, 5],
  [-0.25, -0.66, -0.34, 3.2],
  // It never stops: on its way through the picture it hides the cut.
  [-0.06, -0.95, -0.02, 1.2],
  [0, 0, 0.02, 1.13],
  [0.05, 1.3, 0.1, 1.13],
  [0.1, 3.2, 0.3, 1.15],
  [0.15, 5.4, 0.5, 1.15],
  [0.2, 7.6, 0.7, 1.15],
];
const toss = (d) => {
  const i = clamp(TOSS.findIndex(([at]) => at > d) - 1, 0, TOSS.length - 2);
  const at = (j) => TOSS[clamp(j, 0, TOSS.length - 1)];
  const [a, b] = [at(i), at(i + 1)];
  const k = clamp((d - a[0]) / (b[0] - a[0]));
  // Through every point without a corner.
  const fast = (j, f) =>
    j <= 0 || j >= TOSS.length - 2
      ? 0
      : (at(j + 1)[f] - at(j - 1)[f]) / (at(j + 1)[0] - at(j - 1)[0]);
  return [1, 2, 3].map((f) => {
    const long = b[0] - a[0];
    return (
      a[f] * (1 + 2 * k) * (1 - k) ** 2 +
      b[f] * k * k * (3 - 2 * k) +
      long * (fast(i, f) * k * (1 - k) ** 2 - fast(i + 1, f) * k * k * (1 - k))
    );
  });
};
/** The stone that flies past the camera: where it is, and how far it is turned to it. It covers the whole picture at the cut. */
export function thrown(time) {
  const d = time - T.cut;
  if (time < THROW || d > 0.14) return null;
  const c = shot(d >= 0 ? time - SECONDS : time);
  const unit = (p) => p.map((x) => x / Math.hypot(...p));
  const f = unit(c.look.map((x, i) => x - c.from[i]));
  const r = unit([-f[2], 0, f[0]]);
  const up = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
  const [x, y, far] = toss(d);
  const high = far * Math.tan((c.fov * Math.PI) / 360);
  const [right, above] = [(x * high * 9) / 16, y * high];
  const at = c.from.map((p, i) => p + far * f[i] + right * r[i] + above * up[i]);
  const q = fourth(time);
  return {
    at: mix([q.x, q.y, q.z], at, smooth(0, 0.25, time - THROW)),
    turn: smooth(-0.42, -0.08, d),
    f,
    up,
  };
}
/** At the end the stone lies on top of the tail: so far below it is the middle. The fur gives way a little. */
const CARRIES = 0.6;
/** So long she has the fourth stone on the tip of her tail. */
const TOSSED = 0.58;
/** Where the tip of her tail is: under the stone that she moves, and quickly back to the next. */
function tip(t) {
  const low = STONE.thick + CARRIES;
  const under = (i, x) => {
    const w = i === 3 && thrown(x);
    if (w) {
      // Below it, also when it is already turned to the camera.
      const down = mix([0, -1, 0], w.f, w.turn);
      return w.at.map((c, j) => c + (low * down[j]) / Math.hypot(...down));
    }
    const q = finale(x)[i];
    return [q.x, q.y - low, q.z];
  };
  const HELD = 0.9 * FLY;
  const go = (i) => (i === 3 ? THROW : laidAt(i) - FLY);
  const back = (from, to, a, b) => {
    // It leaves as fast as the stone that it has laid.
    const p = from(a);
    const before = from(a - 0.01);
    const end = to(b);
    const k = clamp((t - a) / (b - a));
    return p.map((c, i) => {
      const fast = ((c - before[i]) / 0.01) * (b - a) * 0.7;
      const h = c + (end[i] - c) * k * k * (3 - 2 * k) + fast * k * (1 - k) ** 2;
      return h - (i === 1 ? 1.6 * (k * (1 - k)) ** 1.2 : 0);
    });
  };
  for (let i = 0; i < 4; i++) {
    const hold = go(i) + (i === 3 ? TOSSED : HELD);
    if (t > hold) continue;
    if (i === 0 || t >= go(i)) return under(i, t);
    const from = go(i - 1) + HELD;
    return back(
      (x) => under(i - 1, x),
      (x) => under(i, x),
      from,
      Math.min(go(i), from + 0.6),
    );
  }
  // And down again after the throw.
  const [q, before] = [0, 0.01].map((x) => under(3, THROW + TOSSED - x));
  const d = t - THROW - TOSSED;
  const slower = (1 - Math.exp(-d * 16)) / 16;
  return q.map((c, i) => c + ((c - before[i]) / 0.01) * slower - (i === 1 ? 9 * d * d : 0));
}
export const TAIL = { thick: 0.58, gap: -0.07 };
/** Points of the tail from its root to its tip, or null. */
export function tail(t) {
  if (t > T.land) {
    const g = (a, b, d) => [HOME[0] + a * GIANT, HOME[1] + b * GIANT, HOME[2] + d * GIANT];
    const foot = HOME[1] + TAIL.thick + 0.25;
    // The tip is quick, and the rest of the tail follows it.
    const [a, c, d] = [0, 0.03, 0.09].map((x) => tip(Math.max(T.land + 0.001, t - x)));
    const knee = [c[0] - 0.9, lerp(foot, c[1], 0.45), c[2] + 2.2];
    // No sharp bend near the tip: there the tail would fold.
    const near = mix(a, knee, 0.45);
    near[1] = lerp(a[1], near[1], 0.6);
    return [
      g(-0.3, 0.09, 0.3),
      g(0, 0.07, 0.62),
      g(0.3, 0.07, 0.74),
      [lerp(HOME[0] + 0.6 * GIANT, d[0], 0.3), foot, lerp(HOME[2] + 0.62 * GIANT, d[2] + 3, 0.4)],
      knee,
      near,
      a,
    ];
  }
  const low = STONE.thick + TAIL.gap;
  // Three times, early, late and at the last stone: her tail does what it does at the end.
  const one = HINTS.find(({ n, comes, goes }) => t > due(n) + comes && t < due(n) + goes);
  if (!one) return null;
  const { n, comes, there, stays, goes } = one;
  const d = t - due(n);
  const u = clamp(1 + d / flightOf(n));
  const q = flight(n, u);
  const k = smooth(comes, there, d) * (1 - smooth(stays, goes, d));
  const y = lerp(-9 + q.y, q.y - low + gives(n, t) * smooth(0.85, 1, u), k);
  const z = q.z - 1.5 * (1 - k);
  return [0, 1, 2, 3, 4, 5, 6].map((i) => {
    const e = (6 - i) / 6;
    return [q.x - 9 * e * e - 2.2 * Math.sin(7 * e) * (1 - e), y - 30 * e ** 1.15, z - 9 * e * e];
  });
}
/** When one sees her tail under stone n, in seconds after the stone is there: it comes up, is under it, lets go, is gone. */
export const HINTS = [
  { n: SHOWN, comes: -1.3, there: -1, stays: 0.02, goes: 0.45 },
  { n: LATE, comes: -0.38, there: -0.16, stays: 0.1, goes: 0.55 },
  { n: END, comes: -0.5, there: -0.2, stays: 0.06, goes: 0.5 },
];

T.hint = due(SHOWN) - flightOf(SHOWN);

// ---- The camera. Places are seen from the ball's lowest point, in the direction of the path, or from the giant.
const SHOTS = {
  open: {
    from: [4.0, 2.45, 1.15],
    look: [0.35, 0.5, 0.2],
    fov: 54,
    open: 0.01,
    yaw: 1.22,
    reach: 9,
  },
  row: {
    from: [-2.5, 4, 12.6],
    look: [2.6, -0.5, 0],
    fov: 54,
    open: 0.006,
    yaw: -0.1,
    reach: 11,
  },
  // On the way to the side, so that the ball stays in the picture.
  turn: {
    from: [2.6, 3, 7],
    look: [0.7, 0.3, 0],
    fov: 54,
    open: 0.008,
    yaw: 0.6,
    reach: 10,
  },
  brink: {
    from: [2.6, 1.0, 4.8],
    look: [0.28, 0.3, 0],
    fov: 54,
    open: 0.01,
    yaw: 0.5,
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
    from: [0.3, 0.98, 0.6],
    look: [0.06, 0.72, 0],
    fov: 56,
    open: 0.01,
    yaw: 0.85,
    reach: 14,
  },
  // A look up: there she comes, over the forehead.
  nose: {
    giant: true,
    from: [1.5, 0.76, 0.3],
    look: [0.8, 0.375, 0.06],
    fov: 59,
    open: 0.02,
    yaw: 1.3,
    reach: 15,
  },
  face: {
    giant: true,
    from: [1.5, 0.72, 0.3],
    look: [0.82, 0.275, 0.065],
    fov: 50,
    open: 0.02,
    yaw: 1.3,
    reach: 15,
  },
};
/** [when it is there, how long the way took, shot] */
const CUTS = [
  [-1, 0, 'open'],
  [1.5, 0.5, 'turn'],
  [1.9, 0.75, 'row'],
  [BRINK - 0.22, 0.62, 'brink'],
  [T.stairs + 0.5, 0.9, 'steps'],
  [T.fewer + 1.3, 1.0, 'few'],
  [T.hops + 0.35, 0.9, 'hops'],
  [T.wait + 0.3, 0.85, 'wait'],
  [T.fall + 0.35, 0.75, 'fall'],
  [T.land + 0.25, 0.9, 'land'],
  [T.lays + 0.1, 0.85, 'face'],
  [LAYS[2] + 0.42, 0.75, 'nose'],
  [T.cut - 0.06, 0.95, 'open'],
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
    if (x > T.save) {
      const p = rolling(x - SECONDS).at;
      return [p[0] + AWAY[0], p[1] + AWAY[1], p[2] + AWAY[2], 0];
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

/** How she sleeps: when the ball hangs over the edge she stretches a paw and turns over, and later back again. */
const dreams = (t) => ({
  tips: LATES.reduce((s, { n, at, low }) => {
    const there = due(n);
    return s + 5 * low * smooth(at - 0.3, there, t) * (1 - smooth(there + 0.02, there + 0.5, t));
  }, 0),
  paw: smooth(BRINK - 0.3, BRINK + 0.15, t) * (1 - smooth(BRINK + 0.75, BRINK + 1.3, t)),
  turn: smooth(BRINK - 0.05, BRINK + 0.75, t) * (1 - smooth(T.fall + 0.2, T.land - 0.2, t)),
});
export function state(time) {
  // Behind the stone lies the first picture, a moment before it begins.
  const t = time >= T.cut ? time - SECONDS : time;
  const late = t > T.land;
  const end = finale(t);
  const all = stones(t).map((q) => ({
    ...q,
    hidden: Boolean(q.gone) || late,
    ...end.find((p) => p.id === q.id),
  }));
  for (const q of all) if (end.some((p) => p.id === q.id)) q.hidden = false;
  return {
    t,
    ball: ball(t),
    roll: rollOf(t),
    lean: 0.9 * (course(t + 0.15) - course(t - 0.15)),
    dreams: dreams(t),
    stones: all,
    tail: tail(t),
    giant: t > T.fall - 0.1,
    veil: smooth(T.tip, T.fall, t),
    thick: 1 - smooth(T.fall + 0.2, T.fall + 0.5, t),
    bare: 1 - smooth(T.land, T.land + 0.4, t),
    sinks: sinks(t),
    twitch: twitch(t),
    shot: shot(t),
    thrown: thrown(time),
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
