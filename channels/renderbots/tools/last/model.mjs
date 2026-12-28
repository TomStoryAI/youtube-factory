/** Five balls roll towards midnight, the last one in wins. Times, paths and the cat's paw. No drawing. */
export const SECONDS = 16.5;
/** The board: length, half width, slope, height and place of its lower end. */
export const L = 3;
export const HALF = 1.24;
export const SLOPE = 0.1;
export const END = [0, 0.12, 0.6];
export const R = 0.125;
export const MIDNIGHT = 13;
export const THUMP = 8.2;
const GO = 0.1;

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => {
  const k = clamp((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};
export const lerp = (a, b, k) => a + (b - a) * k;

export const BALLS = [
  { id: 'green', x: -0.8, color: '#3dff6e', land: 15.95 },
  { id: 'red', x: -0.39, color: '#ff3b4e', land: 15.8 },
  { id: 'gold', x: 0, color: '#ffc21f', land: 16.1 },
  { id: 'blue', x: 0.36, color: '#2f9bff', land: 15.85 },
  { id: 'purple', x: 0.84, color: '#b45cff', land: 16 },
];
export const by = Object.fromEntries(BALLS.map((b) => [b.id, b]));

export const PEGS = [0, 1, 2, 3, 4].map((k) => ({ s: 0.62 + 0.44 * k, side: k % 2 ? 1 : -1 }));
export const HONEY = { s: 0.95, x: -0.82, long: 0.52, wide: 0.24 };
export const BOWL = { s: 1.12, x: 0.86, r: 0.33 };
export const TUNNEL = { from: 1.72, to: 2.02 };
export const HILL = { s: 1.62, half: 0.46, high: 0.2 };
/** Inside of the bowl over the board. */
export const dish = (r) => 0.025 + 0.15 * (r / BOWL.r) ** 2;
export const hill = (s) => {
  const k = (s - HILL.s) / HILL.half;
  return Math.abs(k) < 1 ? HILL.high * Math.cos((k * Math.PI) / 2) ** 2 : 0;
};
export const wedge = (s) => dish(0.27) * smooth(0.35, BOWL.s - 0.27, s);

/** Blue has too little swing for its hill. It rests in the hollow until the cat hits the board. */
const STEP = 1 / 480;
function overTheHill(kick) {
  const way = [];
  let [s, u] = [0, 0];
  for (let t = 0; t < 12; t += STEP) {
    if (t >= GO && s < L) {
      const push = 2.6 * (SLOPE - (hill(s + 0.001) - hill(s - 0.001)) / 0.002);
      u += (push - (t < THUMP ? 0.32 : 0.12) * u) * STEP;
      if (Math.abs(t - THUMP) < STEP / 2) u += kick;
      s += u * STEP;
    }
    way.push(Math.min(s, L));
  }
  return way;
}
/** The smallest kick that carries it over: it nearly stops on the top. */
let [low, high] = [0, 3];
for (let i = 0; i < 26; i++) {
  const kick = (low + high) / 2;
  if (overTheHill(kick).at(-1) >= L) high = kick;
  else low = kick;
}
export const blue = overTheHill(high + 0.012);

/** Gold lies on felt: it gets slower and slower and stops a hair before the edge. */
const STOP = L - 0.09;
const PULL = [12.62, 12.86];
function gold(t) {
  const u = clamp((t - GO) / 7.1);
  const run = STOP * (1 - (1 - u) ** 2.3) * smooth(0, 0.09, u);
  const hop = 0.066 * smooth(THUMP, THUMP + 0.3, t);
  const sway =
    t > THUMP + 0.3 ? 0.009 * Math.sin((t - THUMP) * 7) * Math.exp(-(t - THUMP) * 0.45) : 0;
  return run + hop + sway + 0.17 * smooth(...PULL, t);
}

const RED = [GO, 3.1];
const spiral = { from: 1.45, to: 6.1 };
/** When each one drops over the edge. */
const over = (test, from) => {
  let t = from;
  while (test(t) < L && t < SECONDS) t += STEP;
  return t;
};
by.red.in = RED[1];
by.purple.in = 7.15;
by.blue.in = over((t) => blue[Math.round(t / STEP)] ?? L, THUMP);
by.gold.in = over(gold, 12);
/** Green is never in: it becomes the firework. */
export const LAUNCH = 14.15;
export const BURST = 14.8;

const bounce = (d) => (d < 0.16 ? 0.9 * d * (0.16 - d) * 4 : 0);
/** Place of a ball on the board: x, height of its middle, way from the start, and how far it has turned. */
export function ball(id, t) {
  const b = by[id];
  const drop = 0.38;
  if (t > b.land - drop) {
    // The five for the next round.
    const d = t - b.land;
    const h = d < 0 ? R + 34 * d * d - 0 * d : R + bounce(d);
    return { x: b.x, h, s: 0, turn: 0, on: true };
  }
  let [x, h, s, turn, on] = [b.x, R, 0, undefined, true];
  if (id === 'red') {
    s = L * clamp((t - RED[0]) / (RED[1] - RED[0])) ** 1.55;
    const at = (s - PEGS[0].s) / 0.44;
    if (at > -1 && at < PEGS.length) {
      const fade = clamp(at + 1) * clamp(PEGS.length - at);
      x += 0.072 * Math.cos(at * Math.PI) * smooth(0, 1, fade);
    }
  } else if (id === 'green') {
    const meet = 1.15;
    const begin = HONEY.s - HONEY.long + 0.06;
    const d = t - meet;
    if (d < 0) s = begin * clamp((t - GO) / (meet - GO)) ** 1.7;
    else s = begin + 0.33 * (1 - Math.exp(-d * 2)) + 0.013 * d;
    h -= 0.03 * smooth(0, 0.5, d);
    if (t > LAUNCH - 0.45 && t < LAUNCH)
      x += 0.012 * Math.sin(t * 150) * smooth(LAUNCH - 0.45, LAUNCH, t);
    if (t > LAUNCH) h += 6.6 * ((t - LAUNCH) / (BURST - LAUNCH)) ** 2.2;
    on = t < BURST;
  } else if (id === 'blue') {
    s = blue[clamp(Math.round(t / STEP), 0, blue.length - 1)];
    h += hill(s);
  } else if (id === 'gold') {
    s = gold(t);
  } else if (t < spiral.from) {
    s = (BOWL.s - 0.27) * clamp((t - GO) / (spiral.from - GO)) ** 1.6;
    h += wedge(s);
    x = lerp(b.x, BOWL.x, smooth(0.2, 0.8, s));
  } else if (t < spiral.to + 0.16) {
    const u = clamp((t - spiral.from) / (spiral.to - spiral.from));
    const r = lerp(0.27, 0.035, u ** 1.4) * (1 - smooth(0.98, 1, u) * 0.6);
    const a = Math.PI + 5.6 * (t - spiral.from) + 1.5 * (t - spiral.from) ** 2;
    x = BOWL.x + Math.sin(a) * r;
    s = BOWL.s + Math.cos(a) * r;
    h += dish(r) - 2.6 * Math.max(0, t - spiral.to) - 0.03 * u;
    turn = -a * 1.6;
  } else {
    const out = 6.5;
    s = TUNNEL.from + 0.1 + (L - TUNNEL.from - 0.1) * clamp((t - out) / (b.in - out)) ** 1.5;
    on = t > out - 0.05;
  }
  if (b.in && t >= b.in) {
    // Over the edge, into the slot, gone.
    const d = t - b.in;
    s = L + 0.75 * d + 0.03;
    h = R - 5.2 * d * d;
    on = d < 0.24;
  }
  // Rocks a little when the cat hits the board.
  const d = t - THUMP;
  if (d > 0 && d < 0.5 && !b.in !== t > 0 && (!b.in || t < b.in))
    h += { gold: 0.35, blue: 0.75, green: 0.1 }[id] * 4 * d * Math.max(0, 0.3 - d);
  return { x, h, s, turn: turn ?? s / R, on };
}

export const left = (t) => BALLS.filter((b) => !b.in || t < b.in).length;
export const POPS = BALLS.filter((b) => b.in).sort((a, b) => a.in - b.in);

/** The starting bar: up, gone, up again for the next round. */
export const bar = (t) => 1 - smooth(GO - 0.08, GO + 0.1, t) + smooth(15.3, 15.6, t);

/** Way of the paw over the board: time, x, height, way from the start, pressing. */
const REST = [1.06, 0.2, L + 0.16, 0];
const WAY = [
  [0, ...REST],
  [7.45, ...REST],
  [7.95, 0.18, 1, L - 0.35, 0.2],
  [THUMP, 0.18, 0.1, L - 0.3, 1],
  [8.55, 0.18, 0.1, L - 0.3, 1],
  [9.1, ...REST],
  [10.85, ...REST],
  [11.3, 0, 0.62, L - 0.22, 0.3],
  [11.6, 0, 0.56, L - 0.24, 0.3],
  [11.9, ...REST],
  [12.4, ...REST],
  [12.6, 0, 0.34, L - 0.2, 1],
  [12.86, 0, 0.36, L - 0.02, 1],
  [13.35, ...REST],
  [SECONDS, ...REST],
];
export function paw(t) {
  const n = Math.max(
    1,
    WAY.findIndex((w) => w[0] >= t),
  );
  const [a, b] = [WAY[n - 1], WAY[n]];
  const u = clamp((t - a[0]) / (b[0] - a[0]));
  // The blow falls, everything else is a cat in no hurry.
  const k = b[0] === THUMP ? u ** 2.4 : u * u * (3 - 2 * u);
  const [x, h, s, press] = [1, 2, 3, 4].map((i) => lerp(a[i], b[i], k));
  return { x, h, s, press };
}

/** 23:59:47 at the start, midnight when the cat has pulled gold in, wound back at the end. */
export function clock(t) {
  const back = smooth(15.75, 16.35, t);
  const seconds = t < MIDNIGHT ? MIDNIGHT - t : MIDNIGHT * back;
  if (t >= MIDNIGHT && t < 15.75) return '2027';
  const n = Math.max(0, Math.ceil(seconds - 1e-6));
  return n ? `23:59:${60 - n}` : '00:00:00';
}
