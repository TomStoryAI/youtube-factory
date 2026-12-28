/** The cat, the table and what falls off it: times, paths and money. No drawing. y = 0 is the table top. */
export const SECONDS = 18.5;
/** Table: half width, front edge, back edge, height. */
export const TABLE = { half: 1.28, front: 0.8, back: -2.4, tall: 1.15 };
export const FLOOR = -TABLE.tall;
/** A whole small table with its kitten is this big on the table of the giant one. */
export const TINY = 0.24;
export const SPOT = [0.42, 0, -0.05];
const FOOT = [0, FLOOR, (TABLE.front + TABLE.back) / 2];

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => {
  const k = clamp((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};
export const lerp = (a, b, k) => a + (b - a) * k;

/**
 * land: it stands on the table; push: the paw starts; fall: it leaves the edge; crash: it meets the floor.
 * tall and deep are its size, spin how far it turns in the air, low how high its middle is when it hits.
 */
export const ITEMS = [
  {
    id: 'glass',
    land: -0.75,
    push: 0.04,
    fall: 1.12,
    crash: 1.5,
    cost: 4,
    tall: 0.72,
    deep: 0.23,
    spin: 1.9,
    low: 0.25,
    z: 0.6,
  },
  {
    id: 'phone',
    land: 1.95,
    push: 2.2,
    fall: 2.62,
    crash: 3,
    cost: 999,
    tall: 0.98,
    deep: 0.05,
    spin: 0.25,
    low: 0.48,
  },
  {
    id: 'screen',
    land: 3.4,
    push: 3.7,
    fall: 4.12,
    crash: 4.5,
    cost: 2500,
    tall: 0.88,
    deep: 0.16,
    spin: 0.2,
    low: 0.43,
  },
  {
    id: 'car',
    land: 5,
    push: 5.25,
    fall: 5.62,
    crash: 6,
    cost: 250_000,
    tall: 0.36,
    deep: 0.62,
    spin: 1.35,
    low: 0.55,
  },
  {
    id: 'house',
    land: 6.4,
    push: 6.48,
    fall: 6.63,
    crash: 7,
    cost: 450_000,
    tall: 1.05,
    deep: 0.42,
    spin: 0.9,
    low: 0.45,
  },
  {
    id: 'rocket',
    land: 7.34,
    push: 7.46,
    fall: 7.64,
    crash: 8.5,
    cost: 67_000_000,
    tall: 1.3,
    deep: 0.14,
    spin: 0.8,
    low: 0.5,
  },
  {
    id: 'tower',
    land: 8.85,
    push: 9.4,
    fall: 9.62,
    crash: 10,
    cost: 300_000_000,
    tall: 1.2,
    deep: 0.2,
    spin: 1.2,
    low: 0.35,
  },
  {
    id: 'earth',
    land: 11.4,
    push: 12.5,
    fall: 13.12,
    crash: 13.5,
    cost: 5e15,
    tall: 1,
    deep: 0.5,
    spin: 0,
    low: 0.5,
    ball: true,
  },
  {
    id: 'table',
    land: 13,
    push: 15.75,
    fall: 16.6,
    crash: 17,
    cost: 0,
    tall: 0.86,
    deep: 0.38,
    spin: 0.7,
    low: 0.3,
    z: SPOT[2],
    x: SPOT[0],
  },
];
for (const i of ITEMS) {
  i.x ??= 0.56;
  i.z ??= 0.3;
}
export const by = Object.fromEntries(ITEMS.map((i) => [i.id, i]));

/** The worlds around the table; each one starts when the last thing has broken. */
export const WORLDS = [
  { id: 'kitchen', from: 0 },
  { id: 'street', from: 4.68 },
  { id: 'suburb', from: 6.1 },
  { id: 'city', from: 7.08 },
  { id: 'space', from: 10.2 },
];
export const CHANGE = 0.42;
/** Size of a world at a moment: huge before its time, right, then gone to nothing. 0 = not there. */
export function worldSize(n, t) {
  const next = WORLDS[n + 1]?.from ?? 1e9;
  const { from } = WORLDS[n];
  if (n && t < from) return 0;
  if (t > next + CHANGE) return 0;
  // Behind the last one there is only space: nothing of it may be left.
  if (t > next) return (n === 3 ? 0.0006 : 0.03) ** smooth(next, next + CHANGE, t);
  return n ? 14 ** (1 - (1 - (1 - clamp((t - from) / CHANGE)) ** 3)) : 1;
}

/** From the one table to the giant one behind it. */
export const ZOOM = [13.95, 15.35];
const fixed = SPOT.map((p, i) => (p - TINY * FOOT[i]) / (1 - TINY));
/** Scale and shift of the small scene and of the giant one around it. */
export function levels(t) {
  const u = smooth(...ZOOM, t);
  const small = TINY ** u;
  const at = (s) => ({ scale: s, move: fixed.map((c) => c * (1 - s)) });
  return { small: at(small), giant: at(small / TINY), u };
}

/** Middle and turn of a thing, seen from its own table. */
export function motion(item, t) {
  const { land, push, fall, crash, tall, deep, x, z } = item;
  const edge = TABLE.front;
  const mid = tall / 2;
  const slow = item.id === 'earth';
  const drop = slow ? 0.75 : 0.2;
  if (t < land - drop) return { state: 'away', x, y: 9, z, rx: 0, squash: 0 };
  if (t < land) {
    const k = (land - t) / drop;
    return { state: 'comes', x, y: mid + (slow ? 2.4 * k * k : 3.2 * k), z, rx: 0, squash: 0 };
  }
  const d = t - land;
  const squash = slow ? 0 : Math.exp(-d * 13) * Math.cos(d * 34) * 0.12;
  // It slides over the edge until its middle has no table under it, and tips about the edge.
  const over = 0.05;
  const free = fall - Math.min(0.14, (fall - push) * 0.4);
  const slide = (s) => {
    const k = clamp((s - push) / (free - push));
    return lerp(z, edge + over, item.id === 'glass' ? k ** 0.8 * (0.75 + 0.25 * k) : k * k);
  };
  if (t < free) {
    const now = slide(t);
    return { state: 'stands', x, y: mid, z: now, rx: item.ball ? (now - z) / mid : 0, squash };
  }
  const tip = (s) => {
    const k = clamp((s - free) / (fall - free));
    const a = item.ball ? 0 : 0.5 * k * k;
    const fwd = over + (item.ball ? 0.3 * k : 0);
    return {
      y: item.ball
        ? Math.sqrt(Math.max(0, mid * mid - (0.3 * k) ** 2))
        : Math.cos(a) * mid - Math.sin(a) * over,
      z: edge + Math.sin(a) * mid + Math.cos(a) * fwd,
      rx: item.ball ? (edge + fwd - z) / mid : a,
    };
  };
  if (t < fall) return { state: 'stands', x, ...tip(t), squash: 0 };
  const from = tip(fall);
  const u = (t - fall) / (crash - fall);
  const ground = FLOOR + item.low;
  const away = lerp(1.35, 1.75, clamp(deep));
  if (t < crash)
    return {
      state: 'falls',
      x: x + (item.id === 'table' ? -1.02 * u : 0),
      y: from.y + (ground - from.y) * (0.35 * u + 0.65 * u * u),
      z: from.z + (away - from.z) * u,
      rx: from.rx + (item.ball ? 2.4 : item.spin) * u,
      squash: 0,
    };
  return {
    state: 'broken',
    x: x + (item.id === 'table' ? -1.02 : 0),
    y: ground,
    z: away,
    rx: from.rx + (item.ball ? 2.4 : item.spin),
    squash: 0,
  };
}

/** After its fall the planet hops and rolls like a marble, off the giant table too. */
export function marble(t) {
  const d = t - by.earth.crash;
  const m = motion(by.earth, by.earth.crash);
  let y = 0;
  for (const [a, b, h] of [
    [0, 0.42, 0.62],
    [0.42, 0.68, 0.2],
    [0.68, 0.82, 0.05],
  ])
    if (d > a && d < b) y = h * 4 * ((d - a) / (b - a)) * (1 - (d - a) / (b - a));
  // The edge of the giant table, seen from the small one.
  const brink = FOOT[2] + (TABLE.front - SPOT[2]) / TINY;
  const z = m.z + 0.34 * d + 0.2 * d * d;
  const past = Math.max(0, z - brink);
  return { x: m.x + 0.12 * d, y: m.y + y - 26 * past * past, z, rx: m.rx + (z - m.z) / 0.5, past };
}
/** Then it meets the kitchen floor and is gone. */
const below = FLOOR / TINY + FLOOR + 0.5;
let gone = by.earth.crash + 1;
while (marble(gone).y > below) gone += 1 / 240;
export const POP = gone;
export const HOPS = [0, 0.42, 0.68, 0.82].map((d) => by.earth.crash + d);

/** Where the paw is, and how hard it presses (0 to 1). `giant` is the cat behind the small table. */
const REST = [0.3, 0.8, -0.12];
/** Above the ears of the kitten. */
const HIGH = [0.42, 1.22, -0.1];
function grip(item, t) {
  const m = motion(item, clamp(t, item.land, item.fall - 0.03));
  const [y, z] = [item.tall / 2, item.ball ? -0.3 : -Math.min(0.2, item.deep * 0.7)];
  const top = item.ball ? 0.42 : item.id === 'car' ? 0.12 : y;
  const turn = item.ball ? 0 : m.rx;
  return [
    m.x - 0.05,
    m.y + Math.cos(turn) * top - Math.sin(turn) * z + 0.07,
    m.z + Math.sin(turn) * top + Math.cos(turn) * z,
  ];
}
export function paw(t, giant = false) {
  let at = giant ? HIGH : REST;
  let press = 0;
  const list = giant ? [by.table, { ...by.glass, ...later(by.glass) }] : ITEMS.slice(0, 8);
  for (const item of list) {
    const quick = Math.min(0.3, (item.push - item.land) * 0.8);
    const begin = item.id === 'earth' ? 11.95 : item.push - quick;
    const reach =
      item.id === 'earth' ? 12.3 : item.id === 'glass' ? item.push - 0.45 : item.push - 0.02;
    const k =
      smooth(Math.min(begin, reach - 0.12), reach, t) *
      (1 - smooth(item.fall + 0.03, item.fall + 0.27, t));
    if (k <= 0) continue;
    const to = grip(item, t);
    at = at.map((x, i) => lerp(x, to[i], k));
    at[1] += Math.sin(k * Math.PI) * 0.22;
    press = k;
  }
  return { at, press };
}
function later(item) {
  const next = {};
  for (const k of ['land', 'push', 'fall', 'crash']) next[k] = item[k] + SECONDS;
  return next;
}
export const nextGlass = { ...by.glass, ...later(by.glass) };

/** The damage so far. It races up to each new sum. */
export function money(t) {
  if (t >= by.table.crash + 0.45) return 0;
  let sum = 0;
  for (const { crash, cost } of ITEMS) {
    if (t < crash || !cost) continue;
    const k = clamp((t - crash) / 0.3);
    sum =
      k < 1
        ? Math.round(Math.exp(lerp(Math.log(sum + 1), Math.log(sum + cost + 1), k))) - 1
        : sum + cost;
  }
  return sum;
}
export const label = (n) => `$${n.toLocaleString('en-US')}`;
