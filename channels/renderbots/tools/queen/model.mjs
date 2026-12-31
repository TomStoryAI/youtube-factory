/** The queen against everybody: she jumps from head to head, and whoever she lands on is a pancake. Units: she is about two high. */
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => {
  const k = clamp((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};
export const lerp = (a, b, k) => a + (b - a) * k;

export const SECONDS = 22;
/** Height of the turned foot every piece stands on. */
export const FOOT = 0.42;
/** at: x and z on the board; high: height of the animal; jump: she leaves for it; land: she is on its head; flat: it is a pancake. */
const piece = (id, at, high, jump, land, flat) => ({ id, at, high, jump, land, flat });
export const PIECES = [
  piece('dog', [1.6, 0.2], 1.9, 1.55, 2.1, 0.32),
  piece('cow', [-1.95, -2.1], 2.6, 3.1, 3.65, 0.34),
  piece('shark', [2.5, -4.4], 3.5, 4.55, 5.1, 0.36),
  piece('elephant', [-2.85, -7.2], 4.3, 5.9, 6.5, 0.4),
  piece('rex', [3.1, -10.6], 6.2, 7.25, 7.9, 0.46),
  piece('giant', [-0.6, -17.0], 9.4, 9.1, 10.15, 1.15),
];
export const HOME = [-0.75, 2.1];
/** The one she forgot: he walks past everybody to the last row and gets a crown. */
export const PAWN = { show: 12.1, run: 12.75, there: 15.55, crown: 15.95, off: 19.0, gone: 20.2 };
export const BACK = { jump: 16.35, land: 17.4 };
/** From here on they stand up again, one after the other. */
export const RISE = 19.5;
export const THIN = 0.13;

const spring = (u, soft = 9) => (u <= 0 ? 0 : 1 - Math.exp(-u * soft) * Math.cos(u * 15));
/** How high a piece still is, 1 to THIN. */
export function tall(i, t) {
  const p = PIECES[i];
  const from = RISE + 0.26 * i;
  if (t >= from) return lerp(THIN, 1, spring(t - from, 6));
  if (t < p.land) return 1;
  const u = (t - p.land) / p.flat;
  // The big one lets his air out slowly; the others go at once and quiver a little.
  if (i === PIECES.length - 1) return lerp(1, THIN, smooth(0, 1, u) ** 0.8);
  return (
    lerp(1, THIN, u < 1 ? 1 - (1 - u) ** 2.2 : 1) +
    0.03 * Math.exp(-Math.max(0, u - 1) * 5) * Math.sin(Math.max(0, u - 1) * 14)
  );
}
const top = (i, t, tops) => FOOT + tops[i] * tall(i, t);
/** Where she is; tops: height of the place on each head where she lands. */
export function queen(t, tops = PIECES.map((p) => p.high)) {
  const hop = (from, to, a, b, arc) => {
    const u = clamp((t - a) / (b - a));
    return {
      at: [
        lerp(from[0], to[0], u),
        lerp(from[1], to[1], u) + arc * 4 * u * (1 - u),
        lerp(from[2], to[2], u),
      ],
      air: u,
    };
  };
  const on = (i, when) => [PIECES[i].at[0], top(i, when, tops), PIECES[i].at[1]];
  const home = [HOME[0], 0, HOME[1]];
  if (t >= BACK.land || t < PIECES[0].jump) return { at: home, air: -1, on: -1 };
  if (t >= BACK.jump) return { ...hop(on(5, BACK.jump), home, BACK.jump, BACK.land, 3.2), on: -1 };
  const i = PIECES.findLastIndex((p) => t >= p.jump);
  if (t >= PIECES[i].land) return { at: on(i, t), air: -1, on: i };
  const p = PIECES[i];
  const from = i ? on(i - 1, p.jump) : home;
  const to = on(i, p.land);
  return {
    ...hop(from, to, p.jump, p.land, 0.9 + 0.12 * p.high + 0.25 * Math.max(0, to[1] - from[1])),
    on: -1,
  };
}
/** Pieces that still stand. */
export const stand = (t) => PIECES.filter((p) => t < p.land).length;
/** The pawn on his way: out from behind, between the pancakes, to the row where she began. */
const WAY = [
  [0.35, -12.9],
  [0.45, -9.8],
  [0.45, -6.9],
  [-0.05, -4.0],
  [-0.25, -0.6],
  [0.95, 2.35],
];
export function pawn(t) {
  const { show, run, there, off, gone } = PAWN;
  if (t < show || t > gone) return { at: [9, 0, 2], run: 0, seen: false, yaw: 0, stride: 0 };
  if (t > off) {
    const u = (t - off) / (gone - off);
    return {
      at: [0.95 + 5.5 * u * u, 0, 2.35 + 0.8 * u],
      run: smooth(0, 0.15, u),
      seen: true,
      yaw: (Math.PI / 2) * smooth(0, 0.12, u),
      stride: u * 9,
    };
  }
  const u = clamp((t - run) / (there - run));
  const k = (u < 0.08 ? (u * u) / 0.16 : u > 0.9 ? 0.91 - (1 - u) ** 2 / 0.2 : u - 0.04) / 0.91;
  const s = clamp(k) * (WAY.length - 1);
  const i = Math.min(WAY.length - 2, Math.floor(s));
  const at = (j) => WAY[clamp(j, 0, WAY.length - 1)];
  const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
  const f = s - i;
  const curve = (n) =>
    0.5 *
    (2 * b[n] +
      (c[n] - a[n]) * f +
      (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * f * f +
      (3 * b[n] - a[n] - 3 * c[n] + d[n]) * f ** 3);
  const slope = (n) =>
    c[n] -
    a[n] +
    2 * (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * f +
    3 * (3 * b[n] - a[n] - 3 * c[n] + d[n]) * f * f;
  const going = u > 0 && u < 1 ? smooth(0, 0.05, u) * (1 - smooth(0.93, 1, u)) : 0;
  return {
    at: [curve(0), 0, curve(1)],
    run: going,
    seen: true,
    yaw: Math.atan2(slope(0), slope(1)) * going,
    stride: k * 17,
  };
}
