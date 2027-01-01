/**
 * A hundred mice carry a sleeping cat out of the house, and she steers them with the tip of her tail.
 * One unit is her height when she sits, 25 centimetres. They come along +z, x is to her left, y is up. No drawing here.
 */
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => {
  const k = clamp((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};
export const lerp = (a, b, k) => a + (b - a) * k;
const mix = (a, b, k) => a.map((x, i) => (Array.isArray(x) ? mix(x, b[i], k) : lerp(x, b[i], k)));
export const hash = (a, b = 0) => {
  const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
export const METRE = 0.25;
/** A mouse: everything of it is drawn in units of M. Its back is at BACK. */
export const M = 0.112;
export const BACK = 0.8;
/** The underside of the cat rests on their backs (the fur gives way a little). */
export const CARRIED = BACK * M + 0.003;
/** Outline of the cat from above while she lies, with her tail. */
export const over = (x, z, more = 0) => (x / (0.56 + more)) ** 2 + (z / (0.44 + more)) ** 2 < 1;

/** The one who is always a little late. */
export const HERO = { x: -0.3, z: 1.06 };
/** Everybody: { x, z, under: has the cat on its back, flat: ears down }. */
export const MICE = (() => {
  const list = [];
  // Those who carry her, shoulder to shoulder.
  for (const [z, n, wide] of [
    [0.475, 7, 0.105],
    [0.285, 10, 0.105],
    [0.095, 11, 0.104],
    [-0.095, 11, 0.104],
    [-0.285, 10, 0.105],
    [-0.475, 8, 0.108],
  ])
    for (let i = 0; i < n; i++)
      list.push({ x: (i - (n - 1) / 2) * wide, z: z + 0.014 * (hash(i, n) - 0.5), under: true });
  // Lookouts: in front, on both sides, and the rest behind her.
  const scout = (x, z, more) =>
    list.push({
      x: x + 0.03 * (hash(list.length, 1) - 0.5),
      z: z + 0.07 * (hash(list.length, 2) - 0.5),
      under: false,
      ...more,
    });
  for (const x of [-0.42, -0.18, 0.03, 0.24, 0.45]) scout(x, 0.82);
  scout(HERO.x, HERO.z, { ...HERO, hero: true });
  for (const x of [-0.05, 0.17, 0.38]) scout(x, 1.06);
  for (const k of [-1, 1])
    for (let i = 0; i < 5; i++) {
      scout(k * 0.7, 0.46 - i * 0.24);
      scout(k * 0.87, 0.34 - i * 0.24);
    }
  for (let row = 0; list.length < 100; row++)
    for (let i = 0; i < 7 && list.length < 100; i++)
      list.push({
        x: (i - 3) * 0.15 + 0.06 * (hash(row, i) - 0.5) + (row % 2 ? 0.06 : 0),
        z: -0.75 - row * 0.24 - 0.08 * hash(i, row + 9),
        under: false,
      });
  return list.map((m, i) => ({
    ...m,
    i,
    flat: m.under && over(m.x, m.z + 0.5 * M, 0.06),
    step: hash(i, 3),
    size: m.hero ? 1.06 : m.under ? 1 : 0.9 + 0.18 * hash(i, 5),
  }));
})();

/** When each scene begins. */
export const T = { door: 0, cow: 2.5, road: 5.1, fork: 7.8, stall: 12.3, pat: 17.9, again: 19.6 };
export const SECONDS = 21.6;
/** The opening: they run, one eye opens, everybody freezes, it shuts, they go on tiptoe. */
export const PEEK = 0.62;
export const FREEZE = 0.78;
export const SHUT = 1.42;
export const GO = 1.6;
export const SPEED = 2.3;
/** The fork: her tail comes up, taps twice, points; then everybody turns. */
export const FORK = {
  veer: 8.7,
  up: 9.4,
  tap: [10.0, 10.32],
  stop: 10.05,
  point: 10.6,
  turn: 11.05,
  off: 11.2,
};
/** The stall: they stand, both eyes open, the tail fetches a fish, she eats it. */
export const STALL = {
  stop: 13.0,
  awake: 13.3,
  dip: 14.7,
  take: 15.35,
  mouth: 16.18,
  slurp: 16.36,
  gone: 16.76,
  wink: 17.25,
};
export const PAT = { shut: 18.0, tap: [18.3, 18.65], point: 19.0 };
/** Where things stand, in units. */
export const DOOR = 0;
export const COW = { x: 4.9, z: 17.3 };
export const ROAD = { from: 46, to: 59 };
export const TAXI = { x: 4.6, z: 52.6 };
export const GUARD = { x: 1.75, z: 52.7, y: 0.85 };
export const POST = { x: 0.1, z: 79.9 };
export const CRATE = { x: [-1.72, -1.04], z: [-0.15, 0.75], top: 0.42 };
export const COUNTER = -2.3;

/** Speed in units a second and the direction they run in, for every moment; the way is the sum. */
const START = {
  cow: [0, 18.1],
  road: [0, 50.9],
  fork: [-0.3, 81.5],
  stall: [0, 109.1],
  again: [0, SPEED * (T.again - SECONDS)],
};
const speed = (t) => {
  if (t < T.cow) {
    if (t < FREEZE) return SPEED;
    if (t < GO) return 1.55 * Math.exp(-(t - FREEZE) * 22);
    return 0.8 * smooth(GO, GO + 0.2, t);
  }
  if (t < T.road) return 0.95;
  if (t < T.fork) return 1;
  if (t < T.stall)
    return (
      1.45 * (1 - smooth(FORK.stop - 0.1, FORK.stop + 0.15, t)) +
      2.1 * smooth(FORK.off, FORK.off + 0.5, t)
    );
  if (t < T.pat) return 2 * (1 - smooth(T.stall + 0.2, STALL.stop, t));
  return t < T.again ? 0 : SPEED;
};
const turned = (t) =>
  t < T.fork || t >= T.stall
    ? 0
    : 0.42 * smooth(FORK.veer, FORK.veer + 0.5, t) - 1.07 * smooth(FORK.turn, FORK.turn + 0.55, t);
/** Steps a second: small ones on tiptoe, long ones when they run. */
const patter = (t) => {
  const s = speed(t);
  return s < 0.02 ? 0 : 1.6 + 2.1 * s;
};
const FINE = 480;
const TABLE = (() => {
  const rows = [];
  let [x, z, n] = [0, DOOR, 0];
  const begins = Object.entries(T).slice(1);
  for (let i = 0; i <= SECONDS * FINE + 1; i++) {
    const t = i / FINE;
    for (const [name, at] of begins)
      if (START[name] && Math.abs(t - at) < 0.5 / FINE) [x, z] = START[name];
    rows.push([x, z, n]);
    const mid = t + 0.5 / FINE;
    x += (speed(mid) * Math.sin(turned(mid))) / FINE;
    z += (speed(mid) * Math.cos(turned(mid))) / FINE;
    n += patter(mid) / FINE;
  }
  return rows;
})();
/** [x, z, steps] of the whole troop. The steps of the last run end where the first ones begin. */
export function way(t) {
  const i = clamp(Math.floor(t * FINE + 1e-6), 0, TABLE.length - 2);
  const k = clamp(t * FINE - i);
  const scene = (u) => Object.values(T).filter((at) => at <= u + 1e-6).length;
  const [a, b] = [TABLE[i], scene((i + 1) / FINE) === scene(t) ? TABLE[i + 1] : TABLE[i]];
  const [x, z, n] = mix(a, b, k);
  return [x, z, t >= T.again ? n - TABLE.at(-2)[2] : n];
}

/** The tail, in the measure of her lying body: from the root to the tip. Only the front half moves. */
const ROOT = [
  [0.12, 0.09, -0.4],
  [-0.3, 0.09, -0.4],
  [-0.52, 0.09, -0.12],
];
export const TAIL = {
  rest: [...ROOT, [-0.5, 0.085, 0.2], [-0.435, 0.082, 0.315], [-0.34, 0.08, 0.4]],
  up: [...ROOT, [-0.64, 0.24, 0.16], [-0.76, 0.56, 0.3], [-0.72, 0.9, 0.42]],
  over: [...ROOT, [-0.63, 0.22, 0.28], [-0.56, 0.48, 0.74], [-0.335, 0.37, 1.18]],
  tap: [...ROOT, [-0.63, 0.2, 0.28], [-0.55, 0.42, 0.74], [-0.335, 0.095, 1.28]],
  left: [...ROOT, [-0.64, 0.24, 0.14], [-0.82, 0.5, 0.26], [-1.28, 0.6, 0.34]],
  dip: [...ROOT, [-0.66, 0.3, 0.12], [-0.92, 0.72, 0.2], [-1.34, 0.56, 0.3]],
  lift: [...ROOT, [-0.66, 0.3, 0.14], [-0.84, 0.78, 0.36], [-1.08, 1.02, 0.56]],
  mouth: [...ROOT, [-0.65, 0.26, 0.26], [-0.9, 0.44, 0.58], [-0.57, 0.4, 1.06]],
  deep: [...ROOT, [-0.65, 0.26, 0.26], [-0.64, 0.38, 0.74], [-0.12, 0.36, 0.95]],
  side: [...ROOT, [-0.68, 0.28, 0.24], [-0.94, 0.56, 0.6], [-0.74, 0.62, 1.06]],
  show: [...ROOT, [-0.64, 0.26, 0.16], [-0.94, 0.78, 0.4], [-0.68, 1.04, 0.66]],
  ahead: [...ROOT, [-0.63, 0.22, 0.28], [-0.66, 0.52, 0.62], [-0.52, 0.62, 1.2]],
};
const path = (t, keys) => {
  let now = TAIL[keys[0][1]];
  for (const [from, name, long] of keys.slice(1))
    now = mix(now, TAIL[name], smooth(from, from + long, t));
  return now;
};
function tail(t) {
  if (t < T.cow || t >= T.again) return TAIL.rest;
  if (t < T.road) {
    const p = path(t, [
      [0, 'rest'],
      [3.1, 'up', 0.45],
      [4.5, 'rest', 0.5],
    ]);
    // She waves.
    const k = smooth(3.4, 3.6, t) * (1 - smooth(4.3, 4.5, t)) * Math.sin((t - 3.5) * 13);
    return p.map(([x, y, z], i) => [x + k * [0, 0, 0, 0.01, 0.07, 0.2][i], y, z]);
  }
  if (t < T.fork) return TAIL.rest;
  if (t < T.stall)
    return path(t, [
      [0, 'rest'],
      [FORK.up, 'over', 0.5],
      [FORK.tap[0] - 0.1, 'tap', 0.12],
      [FORK.tap[0] + 0.06, 'over', 0.12],
      [FORK.tap[1] - 0.12, 'tap', 0.12],
      [FORK.tap[1] + 0.05, 'over', 0.15],
      [FORK.point - 0.05, 'left', 0.3],
      [11.75, 'up', 0.4],
    ]);
  if (t < T.pat) {
    const p = path(t, [
      [0, 'rest'],
      [13.55, 'up', 0.4],
      [STALL.dip, 'dip', 0.55],
      [STALL.take, 'lift', 0.35],
      [STALL.take + 0.3, 'mouth', 0.36],
      [STALL.mouth, 'deep', 0.2],
      [STALL.gone - 0.06, 'mouth', 0.16],
      [STALL.gone + 0.06, 'side', 0.2],
      [STALL.gone + 0.2, 'show', 0.3],
    ]);
    const k =
      0.1 * smooth(13.9, 14, t) * (1 - smooth(14.5, STALL.dip, t)) + 0.03 * smooth(17.1, 17.3, t);
    const s = k * Math.sin((t - 13.9) * 11);
    return p.map(([x, y, z], i) => [x + s * [0, 0, 0, 0.1, 0.5, 1.4][i], y, z]);
  }
  return path(t, [
    [0, 'up'],
    [17.9, 'over', 0.3],
    [PAT.tap[0] - 0.12, 'tap', 0.13],
    [PAT.tap[0] + 0.05, 'over', 0.14],
    [PAT.tap[1] - 0.14, 'tap', 0.14],
    [PAT.tap[1] + 0.05, 'over', 0.14],
    [PAT.point, 'ahead', 0.28],
  ]);
}
/** How far each eye is shut: [her right one, her left one]. */
function lids(t) {
  const peek = 1 - 0.62 * smooth(PEEK, PEEK + 0.14, t) * (1 - smooth(SHUT, SHUT + 0.16, t));
  if (t < T.cow) return [1, peek];
  if (t < T.stall || t >= T.again) return [1, 1];
  const open = smooth(STALL.awake, STALL.awake + 0.16, t);
  const enjoy =
    0.5 *
    smooth(STALL.slurp, STALL.slurp + 0.2, t) *
    (1 - smooth(STALL.gone, STALL.gone + 0.15, t));
  const blink = (at) => smooth(at, at + 0.09, t) * (1 - smooth(at + 0.14, at + 0.24, t));
  const wide = 1 - 0.95 * open + enjoy + 0.9 * blink(14.15);
  const wink =
    smooth(STALL.wink, STALL.wink + 0.12, t) * (1 - smooth(STALL.wink + 0.4, STALL.wink + 0.52, t));
  const end = smooth(PAT.shut, PAT.shut + 0.25, t);
  return [lerp(clamp(wide), 1, end), lerp(clamp(Math.max(wide, wink)), 1, end)];
}
/** 1 while nobody dares to breathe. */
function fright(t) {
  if (t < T.cow) return smooth(PEEK + 0.06, FREEZE, t) * (1 - 0.35 * smooth(GO, GO + 0.3, t));
  if (t < T.fork) return 0.15;
  if (t < T.stall)
    return (
      0.2 + 0.6 * smooth(FORK.tap[0], FORK.tap[0] + 0.1, t) * (1 - smooth(FORK.turn, FORK.off, t))
    );
  if (t < T.pat)
    return (
      0.15 +
      0.85 *
        smooth(STALL.awake, STALL.awake + 0.15, t) *
        (1 - 0.5 * smooth(STALL.gone, STALL.gone + 0.4, t))
    );
  return t < T.again ? 0.45 - 0.3 * smooth(PAT.tap[0], PAT.tap[1], t) : 0;
}
/** What the mice look at, in the measure of the troop: null is straight ahead. k: how much. */
function gaze(t, tip) {
  const her = [0, 0.75, 0.6];
  if (t < T.cow)
    return [her, smooth(PEEK + 0.06, FREEZE, t) * (1 - 0.6 * smooth(GO + 0.1, GO + 0.4, t))];
  if (t < T.road) return [[3.5, 3, 1.5], smooth(3.0, 3.3, t)];
  if (t < T.fork) return [[0.9, 0.5, 3], 0.4];
  if (t < T.stall)
    return [
      tip,
      smooth(FORK.tap[0] - 0.1, FORK.tap[0] + 0.1, t) * (1 - smooth(FORK.off, FORK.off + 0.3, t)),
    ];
  if (t < STALL.dip) return [her, smooth(STALL.awake, STALL.awake + 0.15, t)];
  if (t < T.again) return [tip, smooth(STALL.dip, STALL.dip + 0.2, t)];
  return [her, 0];
}
/** The fish hangs on the tip of her tail. turn: 0 hangs down, 1 nose to her mouth; bare: only the bones are left. Measure of her body. */
function fish(t, tip) {
  if (t < STALL.take || t >= T.pat) return null;
  const turn =
    smooth(STALL.take + 0.26, STALL.take + 0.64, t) *
    (1 - smooth(STALL.gone + 0.12, STALL.gone + 0.42, t));
  return {
    at: [tip[0], tip[1] - 0.045 * (1 - turn), tip[2] - 0.035 * turn],
    turn,
    bare: t > STALL.gone - 0.2,
    in:
      smooth(STALL.mouth, STALL.mouth + 0.2, t) *
      (1 - smooth(STALL.gone - 0.06, STALL.gone + 0.1, t)),
  };
}

/** The opening shot; the last scene is the same one a little earlier, so the film has no seam. */
const nose = (t, z) => ({
  from: [-0.42 + 0.04 * t, 0.46, z + 3.3 - 0.24 * t],
  look: [0, 0.56, z + 0.3],
  focus: [0, 0.3, z + 0.52],
  open: 0.016,
  fov: 38,
  reach: 4.5,
  middle: [0, 0.3, z - 0.2],
});
function shot(t, x, z) {
  if (t < T.cow) return nose(t, z);
  if (t >= T.again) return nose(t - SECONDS, z);
  if (t < T.road) {
    const k = (t - T.cow) / (T.road - T.cow);
    return {
      from: [-2.35 + 0.2 * k, 0.8, z + 3.9 - 0.25 * k],
      look: [0.55, 1.5, z - 0.25],
      focus: [0.1, 0.6, z + 0.3],
      open: 0.014,
      fov: 50,
      reach: 7,
      middle: [2, 1, z],
    };
  }
  if (t < T.fork) {
    const k = (t - T.road) / (T.fork - T.road);
    return {
      from: [-3.3, 1.1, 54.5 + 0.8 * k],
      look: [1.2, 1.15, 51.45 + 1.65 * k],
      focus: [0, 0.6, 52.3],
      open: 0.012,
      fov: 50,
      reach: 8,
      middle: [2, 1, 52],
    };
  }
  if (t < T.stall) {
    const k = smooth(T.fork, FORK.up + 0.4, t);
    const end = smooth(FORK.turn, T.stall, t);
    return {
      from: [0.3 * x - 0.1, 0.95, 88.3 + 1.65 * k],
      look: [
        0.75 * x + 0.2 - 0.28 * k - 0.14 * smooth(FORK.tap[1], FORK.point + 0.1, t) - 0.1 * end,
        0.95 - 0.06 * k,
        84.8,
      ],
      focus: [0, 0.5, z + 0.5],
      open: 0.014,
      fov: 36,
      reach: 5,
      middle: [0, 0.6, 84.5],
    };
  }
  if (t < T.pat) {
    const back = smooth(14.25, 15.0, t) * (1 - 0.6 * smooth(15.6, 16.4, t));
    // While the tail is at the crate the picture is wider, so that both her ears stay inside.
    const wide = smooth(14.25, 15.0, t) * (1 - smooth(15.6, 16.4, t));
    const close = smooth(STALL.stop, STALL.awake + 0.25, t);
    return {
      from: [
        lerp(-0.1, -0.15, back),
        0.62 + 0.16 * back,
        110 + lerp(lerp(4.1, 3.15, close), 4.2, back) + 0.7 * wide,
      ],
      look: [lerp(0, -0.55, back) + 0.13 * wide, lerp(lerp(0.8, 0.62, close), 0.72, back), 110.2],
      focus: [0, 0.45, z + 0.62],
      open: 0.014,
      fov: 37 + 2 * wide,
      reach: 5,
      middle: [-0.3, 0.6, 110],
    };
  }
  const k = smooth(T.pat, T.again, t);
  return {
    from: [-0.62 + 0.08 * k, 0.5, 113.15 - 0.15 * k],
    look: [-0.16, 0.42, 110.6],
    focus: [-0.25, 0.3, 111],
    open: 0.016,
    fov: 36,
    reach: 4.5,
    middle: [-0.2, 0.3, 110.4],
  };
}

/** Everything about one moment. Places are in units of the scene, those of the tail in the measure of her body. */
export function state(time) {
  const t = clamp(time, 0, SECONDS - 1e-5);
  const [x, z, steps] = way(t);
  const s = speed(t);
  const run = smooth(0.02, 0.7, s);
  const line = tail(t);
  const tip = line.at(-1).map((a, i) => a * 0.92 + (i === 1 ? CARRIED : 0));
  const [target, how] = gaze(t, tip);
  // The one in front cannot stop: he slides on, tips over his nose and back again.
  const slip =
    t < T.cow ? smooth(FREEZE, FREEZE + 0.16, t) * (1 - smooth(GO + 0.1, GO + 0.7, t)) : 0;
  const teeter = slip
    ? 0.5 *
      smooth(FREEZE + 0.04, FREEZE + 0.2, t) *
      (1 - smooth(1.28, 1.5, t)) *
      (1 + 0.28 * Math.sin((t - FREEZE) * 17))
    : 0;
  const jolt =
    t >= FREEZE && t < T.cow ? Math.sin((t - FREEZE) * 24) * Math.exp(-(t - FREEZE) * 7) : 0;
  const patted =
    t > T.fork
      ? [...FORK.tap, ...PAT.tap].reduce(
          (a, at) => Math.max(a, 1 - smooth(0.04, 0.16, Math.abs(t - at))),
          0,
        )
      : 0;
  return {
    t,
    x,
    z,
    turn: turned(t),
    steps,
    run,
    speed: s,
    fear: fright(t),
    look: target,
    see: how,
    lids: lids(t),
    tail: line,
    tip,
    fish: fish(t, line.at(-1)),
    hero: { slip, teeter, patted },
    jolt,
    sweat:
      t < T.cow
        ? smooth(FREEZE, FREEZE + 0.1, t) * (1 - smooth(GO + 0.2, GO + 0.5, t))
        : t > T.stall && t < T.pat
          ? smooth(STALL.awake + 0.1, STALL.awake + 0.25, t) *
            (1 - smooth(STALL.gone, STALL.gone + 0.3, t))
          : 0,
    head: [
      -0.1,
      0.02 +
        0.07 *
          smooth(STALL.awake, STALL.awake + 0.25, t) *
          (1 - smooth(PAT.shut, PAT.shut + 0.3, t)),
      0.1 -
        0.1 *
          smooth(STALL.awake, STALL.awake + 0.25, t) *
          (1 - smooth(PAT.shut, PAT.shut + 0.3, t)),
    ],
    chew: smooth(STALL.gone, STALL.gone + 0.05, t) * (1 - smooth(17.6, 17.8, t)),
    shot: shot(t, x, z),
  };
}
/** Where a mouse is in the scene, without the trembling. */
export function place(m, s) {
  const on = m.hero ? 0.13 * s.hero.slip : 0;
  const [x, z] = [m.x, m.z + on];
  return [
    s.x + x * Math.cos(s.turn) + z * Math.sin(s.turn),
    s.z - x * Math.sin(s.turn) + z * Math.cos(s.turn),
  ];
}
