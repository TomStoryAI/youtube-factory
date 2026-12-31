/** When what happens in film 040, and how big everybody is. No drawing. */
export const SECONDS = 22;
/** Her height, and how many units a metre of the town is. */
export const TALL = 18;
export const SCALE = 0.18;
/** The roof on which the little bed stands, and the bed on it. */
export const ROOF = { x: 0, y: 7.4, z: 15 };
export const BED = [0, ROOF.y, ROOF.z - 1.4];
export const TOWER = { wide: 11, high: 27, low: 0.6 };
/** Where she sits or lies. */
export const PLACES = { home: [0, 0, 0], stadium: [-44, 0.12, -6], tower: [40, 0, -8] };
export const TIMES = {
  bump: 0.72,
  hop1: 2.5,
  land1: 3.55,
  asleep1: 5.0,
  light: 5.9,
  hop2: 7.2,
  land2: 8.35,
  sink: 9.2,
  bottom: 11.6,
  hop3: 12.7,
  land3: 13.75,
  aside: 14.9,
  nose: 15.6,
  touch: 16.4,
  dark: 16.5,
  climb: 18.3,
  top: 19.1,
  asleep2: 19.9,
  close: 20.75,
};
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => {
  const k = clamp((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};
/** How far the house under her has sunk: it groans, gives way, and she rides down like in a lift. */
export const roofTop = (t) => {
  const k = smooth(TIMES.sink, TIMES.bottom, t);
  return TOWER.high + (TOWER.low - TOWER.high) * k;
};
const HOPS = [
  { t0: TIMES.hop1, t1: TIMES.land1, a: 'home', b: 'stadium', high: 17 },
  { t0: TIMES.hop2, t1: TIMES.land2, a: 'stadium', b: 'tower', high: 26 },
  { t0: TIMES.hop3, t1: TIMES.land3, a: 'tower', b: 'home', high: 17 },
];
const spot = (id, t) =>
  id === 'tower' ? [PLACES.tower[0], roofTop(t), PLACES.tower[2]] : PLACES[id];
/** Where she is, how flat a landing makes her, and how long she gets in the air. */
export function her(t) {
  let where = 'home';
  for (const { t0, t1, a, b, high } of HOPS) {
    if (t >= t1) {
      where = b;
      continue;
    }
    if (t < t0) break;
    const u = (t - t0) / (t1 - t0);
    const [p, q] = [spot(a, t0), spot(b, t1)];
    return {
      at: p.map((x, i) => x + (q[i] - x) * u + (i === 1 ? 4 * high * u * (1 - u) : 0)),
      flat: -0.35 * Math.sin(Math.PI * u) ** 0.7,
      air: u,
      way: Math.sign(q[0] - p[0]),
      where: b,
    };
  }
  let flat = 0;
  for (const { t0, t1 } of HOPS) {
    if (t < t0) flat += 0.8 * smooth(t0 - 0.3, t0 - 0.06, t);
    const d = t - t1;
    if (d >= 0 && d < 2) flat += Math.exp(-d * 4.5) * Math.cos(d * 15);
  }
  if (t > TIMES.bottom) {
    const d = t - TIMES.bottom;
    flat += 0.6 * Math.exp(-d * 5) * Math.sin(d * 16);
  }
  return { at: [...spot(where, t)], flat: clamp(flat, -0.8, 1), air: 0, way: 0, where };
}
/** 0 she sits, 1 she lies. */
export const lies = (t) =>
  smooth(TIMES.land1 + 0.35, TIMES.land1 + 0.75, t) *
    (1 - smooth(TIMES.hop2 - 0.5, TIMES.hop2 - 0.1, t)) +
  smooth(TIMES.land3 + 0.3, TIMES.land3 + 0.7, t) * (t < TIMES.close + 0.2 ? 1 : 0);
/** The first second: 1 when her head has fallen on the house, then she jerks it up again. */
export const nods = (t) => {
  if (t <= 0 || t > 3) return 0;
  const u = clamp(t / TIMES.bump);
  return t < TIMES.bump ? u ** 2.2 : 1 - smooth(TIMES.bump + 0.08, TIMES.bump + 0.36, t);
};
/** How high that throws the little bed. */
export const bounce = (t) => {
  const u = (t - TIMES.bump) / 0.4;
  return u > 0 && u < 1 ? 0.34 * 4 * u * (1 - u) : 0;
};
/** Lids: 0 wide open, 1 shut. In the first picture they fall and are torn open again. */
export function lids(t) {
  const { bump, light, asleep1, sink, bottom, land3, nose, touch, close } = TIMES;
  if (t < bump + 0.06) return 0.52 + 0.46 * smooth(0, 0.5, t);
  if (t < asleep1 - 0.7)
    return (
      0.98 - 0.9 * smooth(bump + 0.06, bump + 0.16, t) + 0.44 * smooth(bump + 0.5, bump + 1, t)
    );
  if (t < light + 0.12) return 0.52 + 0.48 * smooth(asleep1 - 0.7, asleep1, t);
  if (t < sink)
    return (
      1 - 0.9 * smooth(light + 0.12, light + 0.22, t) + 0.4 * smooth(light + 0.8, light + 1.3, t)
    );
  if (t < bottom) return 0.5 + 0.5 * smooth(sink + 0.4, sink + 1.6, t);
  if (t < nose)
    return (
      1 - 0.65 * smooth(bottom + 0.05, bottom + 0.15, t) + 0.17 * smooth(land3, land3 + 0.5, t)
    );
  if (t < close + 0.2) return 0.52 + 0.48 * smooth(touch - 0.2, touch + 0.15, t);
  return 0.52;
}
/** The kitten: asleep, wakes, steps aside, looks, climbs and curls up on her head. */
export const kid = (t) => ({
  wakes:
    smooth(TIMES.land3 + 0.02, TIMES.land3 + 0.2, t) *
    (1 - smooth(TIMES.top + 0.25, TIMES.asleep2, t)),
  aside: clamp((t - TIMES.aside) / 0.45),
  climb: clamp((t - TIMES.climb) / (TIMES.top - TIMES.climb)),
  home: t < TIMES.aside || t > TIMES.close + 0.2,
});
/** 1 while the town is awake, 0 when every window is dark; then it is evening again. */
export const lamps = (t) =>
  1 - smooth(TIMES.dark, TIMES.dark + 1.3, t) * (t < TIMES.close + 0.2 ? 1 : 0);
/** 0 a pink evening, 1 night. */
export const dusk = (t) =>
  t > TIMES.close + 0.2
    ? 0
    : 0.35 * smooth(3, 5.5, t) + 0.3 * smooth(8, 12, t) + 0.35 * smooth(15, 17.5, t);
