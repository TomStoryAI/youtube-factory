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
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * wide + 0.012 * (hash(i, z) - 0.5);
      // In bent rows: straight ones look like zips from the side.
      const bend = 0.045 * Math.sin(x * 10 + 1) + 0.022 * (hash(i, n) - 0.5);
      list.push({ x, z: z + bend, under: true });
    }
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
    size: m.hero ? 1.06 : m.under ? 0.9 + 0.1 * hash(i, 5) : 0.9 + 0.18 * hash(i, 5),
  }));
})();

/** When each scene begins. */
export const T = { door: 0, cow: 1.9, road: 3.7, fork: 6.2, stall: 11.0, pat: 17.55, again: 19.2 };
export const SECONDS = 21.2;
/** The opening: they run, one eye opens, everybody freezes. It is still open at the cut. */
export const PEEK = 0.28;
export const FREEZE = 0.44;
/** From here on the one in front lies on his back: the first result, before the second second is over. */
export const LIES = 0.98;
export const SPEED = 2.6;
/** The cow chews, sees who is coming, and the flower falls out of her mouth. Seconds from her first picture. */
export const AMAZED = { sees: 0.62, gapes: 0.82, drops: 1.0, lands: 1.45 };
/** The fork: they run to the right, where FAR AWAY points. One tap on the first one, and they bump to a stop. Her tail knocks twice on the board with the fish; then everybody turns to the left. */
export const FORK = {
  up: 7.0,
  tap: 7.6,
  raise: 7.95,
  knock: [8.5, 8.84],
  heads: 9.3,
  turn: 9.6,
  off: 10.05,
};
/** The stall: they stand, both eyes open, the tail fetches a fish. Her mouth opens, in it goes, full cheeks, one gulp, out come the bones; after the wink the tail throws them away. */
export const STALL = {
  stop: 11.7,
  awake: 12.0,
  up: 12.65,
  dip: 13.3,
  take: 13.9,
  open: 14.42,
  mouth: 14.7,
  shut: 14.94,
  gulp: 15.52,
  gone: 15.95,
  wink: 16.5,
  toss: 17.15,
};
export const PAT = { shut: 17.65, tap: [17.95, 18.3], point: 18.65 };
/** Where things stand, in units. */
export const DOOR = 0;
export const COW = { x: 4.9, z: 17.3 };
export const ROAD = { from: 46, to: 59 };
export const TAXI = { x: 4.6, z: 52.6 };
export const GUARD = { x: 3.65, z: 52.9, y: 0.85 };
export const POST = { x: 0.1, z: 79.9 };
/** The board with the fish: its middle beside the post, its front, and where the tail knocks. In the measure of the post. */
export const BOARD = { x: -0.18, y: 1.33, front: 0.215, knock: [-0.7, 1.26] };
export const CRATE = { x: [-1.72, -1.04], z: [-0.15, 0.75], top: 0.42 };
export const COUNTER = -2.3;

/** Speed in units a second and the direction they run in, for every moment; the way is the sum. */
const START = {
  cow: [0, 17.9],
  road: [0, 51.1],
  fork: [-1.2, 80.07],
  // With the count of their steps, so that what comes before can change and the tune from here on does not.
  stall: [0, 109.1, 38.829519],
};
/** Out of the door they gather way, so that the last run ends as fast as the first one begins. */
const dash = (t) => lerp(1.5, SPEED, smooth(T.again, T.again + 1.5, t));
START.again = [
  0,
  -Array.from({ length: 2000 }, (_, i) => dash(lerp(T.again, SECONDS, (i + 0.5) / 2000))).reduce(
    (a, b) => a + (b * (SECONDS - T.again)) / 2000,
    0,
  ),
];
const speed = (t) => {
  if (t < T.cow) {
    return t < FREEZE ? SPEED : 1.55 * Math.exp(-(t - FREEZE) * 22);
  }
  if (t < T.road) return 1.5;
  if (t < T.fork) return 1.35;
  if (t < T.stall)
    return (
      1.05 * (1 - smooth(FORK.tap - 0.03, FORK.tap + 0.1, t)) +
      1.9 * smooth(FORK.off, FORK.off + 0.4, t)
    );
  if (t < T.pat) return 2 * (1 - smooth(T.stall + 0.2, STALL.stop, t));
  return t < T.again ? 0 : dash(t);
};
const turned = (t) =>
  t < T.fork || t >= T.stall
    ? 0
    : 1.15 -
      0.55 * smooth(FORK.tap - 0.45, FORK.tap + 0.02, t) -
      2.1 * smooth(FORK.turn, FORK.turn + 0.92, t);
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
      if (START[name] && Math.abs(t - at) < 0.5 / FINE) [x, z, n] = [...START[name], n].slice(0, 3);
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

/** The tail, in the measure of her lying body: from the root to the tip. Only the front half moves, but for the one that trails behind her. */
const ROOT = [
  [0.12, 0.09, -0.4],
  [-0.3, 0.09, -0.4],
  [-0.52, 0.09, -0.12],
];
export const TAIL = {
  rest: [...ROOT, [-0.5, 0.085, 0.2], [-0.435, 0.082, 0.315], [-0.34, 0.08, 0.4]],
  up: [...ROOT, [-0.64, 0.24, 0.16], [-0.76, 0.56, 0.3], [-0.72, 0.9, 0.42]],
  over: [...ROOT, [-0.63, 0.22, 0.28], [-0.56, 0.48, 0.74], [-0.335, 0.37, 1.18]],
  // The run-up for the one big tap.
  high: [...ROOT, [-0.68, 0.27, 0.12], [-0.83, 0.57, 0.26], [-0.92, 0.88, 0.44]],
  tap: [...ROOT, [-0.63, 0.2, 0.28], [-0.55, 0.42, 0.74], [-0.335, 0.095, 1.28]],
  // Behind her back, up to the board with the fish: before the knock, and at the wood.
  ready: [...ROOT, [-0.68, 0.3, -0.12], [-0.68, 0.86, -0.48], [-0.38, 1.215, -0.81]],
  knock: [...ROOT, [-0.68, 0.3, -0.12], [-0.62, 0.9, -0.58], [-0.24, 1.27, -0.975]],
  left: [...ROOT, [-0.64, 0.24, 0.14], [-0.82, 0.5, 0.26], [-1.28, 0.6, 0.34]],
  dip: [...ROOT, [-0.66, 0.3, 0.12], [-0.92, 0.72, 0.2], [-1.34, 0.56, 0.3]],
  lift: [...ROOT, [-0.66, 0.3, 0.14], [-0.84, 0.78, 0.36], [-1.08, 1.02, 0.56]],
  mouth: [...ROOT, [-0.65, 0.26, 0.26], [-0.88, 0.42, 0.7], [-0.4, 0.425, 1.09]],
  deep: [...ROOT, [-0.65, 0.26, 0.26], [-0.72, 0.4, 0.78], [-0.155, 0.4, 0.855]],
  // Out of the way, so that the full cheeks are seen.
  away: [...ROOT, [-0.65, 0.26, 0.26], [-0.98, 0.42, 0.5], [-1.0, 0.5, 0.88]],
  fling: [...ROOT, [-0.64, 0.26, 0.16], [-0.9, 0.72, 0.3], [-1.2, 0.95, 0.42]],
  side: [...ROOT, [-0.68, 0.28, 0.24], [-0.94, 0.56, 0.6], [-0.74, 0.62, 1.06]],
  show: [...ROOT, [-0.64, 0.26, 0.16], [-0.94, 0.78, 0.4], [-0.68, 1.04, 0.66]],
  ahead: [...ROOT, [-0.63, 0.22, 0.28], [-0.66, 0.52, 0.62], [-0.52, 0.62, 1.2]],
  // Low round her bottom while she turns, so close that the post has room; then behind her while she runs.
  low: [...ROOT, [-0.6, 0.16, -0.36], [-0.48, 0.22, -0.6], [-0.2, 0.24, -0.72]],
  trail: [
    [0.12, 0.09, -0.4],
    [-0.08, 0.13, -0.56],
    [-0.26, 0.2, -0.74],
    [-0.36, 0.25, -0.93],
    [-0.38, 0.35, -1.13],
    [-0.34, 0.5, -1.28],
  ],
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
      [T.cow + 0.1, 'up', 0.4],
    ]);
    // She waves.
    const k = smooth(T.cow + 0.45, T.cow + 0.6, t) * Math.sin((t - T.cow - 0.45) * 12);
    return p.map(([x, y, z], i) => [x + k * [0, 0, 0, 0.01, 0.07, 0.2][i], y, z]);
  }
  if (t < T.fork) return TAIL.rest;
  if (t < T.stall)
    return path(t, [
      [0, 'rest'],
      [FORK.up, 'high', 0.4],
      [FORK.tap - 0.18, 'tap', 0.2],
      // Back out to the side, never over her face.
      [FORK.tap + 0.07, 'left', 0.26],
      [FORK.raise, 'ready', 0.4],
      ...FORK.knock.flatMap((at) => [
        [at - 0.1, 'knock', 0.1],
        [at + 0.03, 'ready', 0.13],
      ]),
      [FORK.turn, 'low', 0.32],
      [FORK.off + 0.15, 'trail', 0.4],
    ]);
  if (t < T.pat) {
    const p = path(t, [
      [0, 'rest'],
      [STALL.up, 'up', 0.4],
      [STALL.dip, 'dip', 0.55],
      [STALL.take, 'lift', 0.35],
      [STALL.take + 0.32, 'mouth', 0.4],
      [STALL.mouth, 'deep', 0.26],
      [STALL.shut + 0.02, 'away', 0.18],
      [STALL.gone - 0.26, 'deep', 0.2],
      [STALL.gone, 'mouth', 0.2],
      [STALL.gone + 0.17, 'side', 0.2],
      [STALL.gone + 0.3, 'show', 0.3],
      [STALL.toss, 'fling', 0.14],
    ]);
    const k = 0.03 * smooth(STALL.wink - 0.15, STALL.wink + 0.05, t);
    const s = k * Math.sin((t - STALL.up) * 11);
    return p.map(([x, y, z], i) => [x + s * [0, 0, 0, 0.1, 0.5, 1.4][i], y, z]);
  }
  return path(t, [
    [0, 'up'],
    [T.pat, 'over', 0.3],
    [PAT.tap[0] - 0.12, 'tap', 0.13],
    [PAT.tap[0] + 0.05, 'over', 0.14],
    [PAT.tap[1] - 0.14, 'tap', 0.14],
    [PAT.tap[1] + 0.05, 'over', 0.14],
    [PAT.point, 'ahead', 0.28],
  ]);
}
/** How far each eye is shut: [her right one, her left one]. */
function lids(t) {
  // Half open first; when he lies there, she looks closer.
  const gap = 0.7 * smooth(PEEK, PEEK + 0.14, t) + 0.2 * smooth(LIES + 0.2, LIES + 0.34, t);
  if (t < T.cow) return [1, 1 - gap];
  if (t < T.stall || t >= T.again) return [1, 1];
  const open = smooth(STALL.awake, STALL.awake + 0.16, t);
  const enjoy =
    0.4 *
    smooth(STALL.shut, STALL.shut + 0.12, t) *
    (1 - smooth(STALL.gone - 0.08, STALL.gone + 0.07, t));
  // They open once and stay open: no blinking while she looks at us.
  const wide = 1 - 0.95 * open + enjoy;
  const wink =
    smooth(STALL.wink, STALL.wink + 0.12, t) * (1 - smooth(STALL.wink + 0.4, STALL.wink + 0.52, t));
  const end = smooth(PAT.shut, PAT.shut + 0.25, t);
  return [lerp(clamp(wide), 1, end), lerp(clamp(Math.max(wide, wink)), 1, end)];
}
/** 1 while nobody dares to breathe. */
function fright(t) {
  if (t < T.cow) return smooth(PEEK + 0.06, FREEZE, t);
  if (t < T.fork) return 0.15;
  if (t < T.stall)
    return 0.2 + 0.6 * smooth(FORK.tap, FORK.tap + 0.1, t) * (1 - smooth(FORK.turn, FORK.off, t));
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
  if (t < T.cow) return [her, smooth(PEEK + 0.06, FREEZE, t)];
  if (t < T.road) return [[3.5, 3, 1.5], smooth(T.cow + 0.35, T.cow + 0.6, t)];
  if (t < T.fork) return [[0.9, 0.5, 3], 0.4];
  if (t < T.stall)
    return [
      // From the board to where it points.
      mix(tip, [-3, 0.25, 0.9], smooth(FORK.heads, FORK.heads + 0.2, t)),
      smooth(FORK.tap - 0.02, FORK.tap + 0.12, t) * (1 - smooth(FORK.off + 0.2, FORK.off + 0.6, t)),
    ];
  if (t < STALL.dip) return [her, smooth(STALL.awake, STALL.awake + 0.15, t)];
  if (t < T.again) return [tip, smooth(STALL.dip, STALL.dip + 0.2, t)];
  return [her, 0];
}
/** The fish hangs on the tip of her tail. turn: 0 hangs down, 1 nose to her mouth; bare: only the bones are left. Measure of her body. */
function fish(t, tip) {
  if (t < T.stall || t >= T.pat) return null;
  // It lies in the crate from the first picture on, and the crate stands while they still run.
  if (t < STALL.take) {
    const [x, y, z] = tail(STALL.take).at(-1);
    return { at: [x, y - 0.045, z + way(STALL.take)[1] - way(t)[1]], turn: 0, spin: 0 };
  }
  const turn =
    smooth(STALL.take + 0.26, STALL.take + 0.7, t) *
    (1 - smooth(STALL.gone + 0.2, STALL.gone + 0.5, t));
  // The tail lets go, and the bones fly out of the picture.
  const u = Math.max(0, t - STALL.toss - 0.07);
  return {
    at: [tip[0] - 3.4 * u, tip[1] - 0.045 * (1 - turn) + 2.4 * u - 4 * u * u, tip[2]],
    turn,
    spin: 14 * u,
    bare: t > STALL.gulp,
    // Nobody sees it while it is in her mouth.
    inside: t > STALL.shut && t < STALL.gone,
  };
}

/** Her mouth and her cheeks at the stall. */
function bite(t) {
  const wide = (from, to) => smooth(from, from + 0.14, t) * (1 - smooth(to, to + 0.11, t));
  return {
    gape: Math.max(wide(STALL.open, STALL.shut), 0.75 * wide(STALL.gone - 0.13, STALL.gone + 0.2)),
    puff:
      smooth(STALL.shut - 0.02, STALL.shut + 0.14, t) *
      (1 - smooth(STALL.gulp, STALL.gulp + 0.12, t)),
    gulp: Math.exp(-(((t - STALL.gulp - 0.08) / 0.07) ** 2)),
  };
}

/** The opening shot; the last scene is the same one a little earlier, so the film has no seam. */
const nose = (t, z) => ({
  from: [-0.42 + 0.04 * t, 0.46, z + 3.3 - 0.24 * t],
  look: [0, 0.56, z + 0.3],
  focus: [0, 0.3, z + 0.72],
  open: 0.009,
  fov: 38,
  reach: 4.5,
  middle: [0, 0.3, z - 0.2],
});
function shot(t, z) {
  if (t < T.cow) return nose(t, z);
  if (t >= T.again) return nose(t - SECONDS, z);
  if (t < T.road) {
    const k = (t - T.cow) / (T.road - T.cow);
    return {
      // It stands, and they carry her past it, from one side to the other.
      from: [-3.3, 0.85, 22],
      look: [0.9, 1.75, 19.0 + 0.35 * k],
      focus: [0.1, 0.6, z + 0.3],
      open: 0.014,
      fov: 54,
      reach: 7,
      middle: [2, 1, 19.2],
    };
  }
  if (t < T.fork) {
    const k = (t - T.road) / (T.fork - T.road);
    return {
      // From so high that there is road to be seen between her and the hamster.
      from: [-4.6, 2.7, 54.6],
      look: [1.5, 0.95, 52.3 + 0.3 * k],
      focus: [0, 0.6, 52.3],
      open: 0.012,
      fov: 50,
      reach: 8,
      middle: [2, 1, 52],
    };
  }
  if (t < T.stall) {
    // Close, and nearly still: they come into the picture from the left and leave it there.
    const k = smooth(T.fork, FORK.tap, t);
    return {
      from: [0.04, 0.86, POST.z + 5.05 - 0.2 * k],
      look: [0.03, 0.84, POST.z + 0.1],
      focus: [0, 0.6, POST.z + 0.9],
      open: 0.007,
      fov: 42,
      reach: 5,
      middle: [0, 0.6, POST.z + 0.9],
    };
  }
  if (t < T.pat) {
    const back =
      smooth(STALL.up + 0.1, STALL.up + 0.95, t) *
      (1 - 0.6 * smooth(STALL.take + 0.2, STALL.take + 0.8, t));
    // While the tail is at the crate the picture is wider, so that both her ears stay inside.
    const wide =
      smooth(STALL.up + 0.1, STALL.up + 0.95, t) *
      (1 - smooth(STALL.take + 0.2, STALL.take + 0.8, t));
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
    open: 0.009,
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
  // The one in front trips, and that wakes her. He cannot stop either: he slides on, over his nose, and plays dead.
  const slip = t < T.cow ? smooth(FREEZE, FREEZE + 0.16, t) : 0;
  const flat =
    t < T.cow
      ? smooth(LIES - 0.26, LIES, t) +
        (t > LIES ? 0.05 * Math.sin((t - LIES) * 26) * Math.exp(-(t - LIES) * 9) : 0)
      : 0;
  const forked = t >= FORK.tap && t < FORK.turn ? t - FORK.tap : null;
  const teeter =
    t < T.cow
      ? 0.3 * smooth(0.02, 0.13, t) * (1 - smooth(0.16, 0.32, t)) +
        0.5 * smooth(FREEZE + 0.02, FREEZE + 0.18, t) * (1 - smooth(LIES - 0.2, LIES, t))
      : // The tap makes him nod.
        forked === null
        ? 0
        : 0.16 * smooth(0, 0.05, forked) * (1 - smooth(0.1, 0.3, forked));
  const halt = t >= FREEZE && t < T.cow ? t - FREEZE : forked;
  const jolt = halt === null ? 0 : Math.sin(halt * 24) * Math.exp(-halt * 7);
  const patted =
    t > T.fork
      ? [FORK.tap, ...PAT.tap].reduce(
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
    hero: { slip, teeter, flat, patted },
    jolt,
    // Since the tap: who runs behind bumps into who stands in front.
    forked,
    // The mice turn halfway to see the board, and then to where it points, before the whole troop turns.
    heads:
      t > T.fork && t < T.stall
        ? (0.5 * smooth(FORK.raise, FORK.knock[0] - 0.1, t) +
            0.5 * smooth(FORK.heads, FORK.heads + 0.22, t)) *
          (1 - smooth(FORK.turn + 0.2, FORK.turn + 0.7, t))
        : 0,
    wobble: FORK.knock.reduce((a, at) => {
      const u = t - at;
      return u > 0 && t < T.stall ? a + 0.085 * Math.sin(u * 25) * Math.exp(-u * 5) : a;
    }, 0),
    sweat:
      t < T.cow
        ? smooth(FREEZE, FREEZE + 0.1, t)
        : t > T.stall && t < T.pat
          ? smooth(STALL.awake + 0.1, STALL.awake + 0.25, t) *
            (1 - smooth(STALL.gone, STALL.gone + 0.3, t))
          : 0,
    head: [
      // On the crossing towards the camera: from behind, her far ear is only a spike.
      t >= T.road && t < T.fork ? -0.5 : -0.1,
      0.02 +
        // Slowly she bends over the one who plays dead.
        (t < T.cow ? 0.12 * smooth(LIES + 0.15, T.cow + 0.1, t) : 0) +
        0.07 *
          smooth(STALL.awake, STALL.awake + 0.25, t) *
          (1 - smooth(PAT.shut, PAT.shut + 0.3, t)),
      0.1 -
        0.1 *
          smooth(STALL.awake, STALL.awake + 0.25, t) *
          (1 - smooth(PAT.shut, PAT.shut + 0.3, t)),
    ],
    ...bite(t),
    shot: shot(t, z),
  };
}
/** Where a mouse runs, in the measure of the troop: nearly always its own place. */
export function spot(m, s) {
  let [x, z] = [m.x, m.z + (m.hero ? 0.13 * s.hero.slip : 0)];
  if (!(s.t >= T.fork && s.t < T.stall)) return [x, z];
  if (s.forked !== null && !m.under && !m.hero) {
    const u = s.forked - 0.07 * (1.06 - m.z);
    z += 0.045 * smooth(0, 0.07, u) * (1 - smooth(0.12, 0.4, u));
  }
  // They flow round the post like water.
  const [c, k] = [Math.cos(s.turn), Math.sin(s.turn)];
  const [dx, dz] = [POST.x - s.x, POST.z - s.z];
  const [px, pz] = [dx * c - dz * k, dx * k + dz * c];
  const far = Math.hypot(x - px, z - pz);
  const [room, wide] = [0.2, 0.44];
  if (far >= wide) return [x, z];
  const on = (room + far * (1 - room / wide)) / Math.max(far, 1e-6);
  return [px + (x - px) * on, pz + (z - pz) * on];
}
/** Where a mouse is in the scene, without the trembling. */
export function place(m, s) {
  const [x, z] = spot(m, s);
  return [
    s.x + x * Math.cos(s.turn) + z * Math.sin(s.turn),
    s.z - x * Math.sin(s.turn) + z * Math.cos(s.turn),
  ];
}
