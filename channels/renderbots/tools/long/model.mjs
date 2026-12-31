/**
 * How long is this cat? Her body starts on a wooden deck, runs through the garden and the town, over the clouds and around the
 * Earth, and ends right behind her own head. Metres. Her chest is x = 0, her back runs along +x; her other end comes back from -x.
 * The body gets thicker with the way, and the camera steps back with it: so it always looks the same, and only the world shrinks.
 */
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => {
  const k = clamp((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};
export const lerp = (a, b, k) => a + (b - a) * k;

export const SECONDS = 21.6;
export const EARTH = 40_075_000;
/** Half as thick as a tenth of the way, counted from 2 m before her chest. */
export const START = 2;
export const SLOPE = 0.1;
export const thick = (way) => SLOPE * (Math.max(0, way) + START);
/** Where her other end lies: this far to the left of her chest. */
export const GAP = 1.12;

/** go: the camera starts; up: into the clouds; space: above them; down: back through them; home: at her tail; */
export const TIMES = { go: 0.25, up: 10.2, space: 10.9, down: 15.5, land: 16.1, home: 20.3 };
const [FAR, BACK] = [3300, 2600];
/** Metres the camera has gone along her, on the ground. */
export function way(t) {
  const { go, up, land, home } = TIMES;
  const far = Math.log((FAR + START) / START);
  if (t < land) {
    // An even growth, with a soft start: the first metre belongs to her face.
    const u = clamp((t - go) / (up + 0.7 - go));
    const k = u < 0.12 ? (u * u) / 0.24 : u - 0.06;
    return START * Math.exp((far * k) / 0.94) - START;
  }
  const u = clamp((t - land) / (home - land));
  const k = u > 0.85 ? 0.925 - (1 - u) ** 2 / 0.3 + 0.0 : u;
  return START * Math.exp(Math.log((BACK + START) / START) * (1 - Math.min(1, k / 0.925))) - START;
}
/** How far round the Earth we are in space, 0 to 1. */
export const round = (t) => smooth(TIMES.space - 0.5, TIMES.down - 0.25, t);
/** What the counter shows: how long she is up to here, in metres. */
export function length(t) {
  if (t < TIMES.space) return 0.4 + way(t);
  // In space it counts how far round the Earth she is.
  const k = clamp((t - TIMES.space) / (TIMES.land - 0.35 - TIMES.space));
  return lerp(0.4 + way(TIMES.space), EARTH, 0.6 * smooth(0, 1, k) + 0.4 * k);
}
export function label(t) {
  const m = length(t);
  if (m < 10) return `${m.toFixed(1)} m`;
  if (m < 1000) return `${Math.round(m)} m`;
  const km = m / 1000;
  return `${km < 10 ? km.toFixed(1) : Math.round(km).toLocaleString('en-US')} km`;
}
/** When her tail touches her nose. */
export const BOOP = 20.7;
/** Times at which something passes the middle of the picture: metres → seconds. */
export function when(x) {
  let t = 0;
  while (t < TIMES.up + 0.6 && way(t) < x) t += 1 / 240;
  return t;
}
