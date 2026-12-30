/** One camera without a cut: close for faces, wider while all of her is on our side, from the side when her behind is stuck here. */
import { lerp, smooth } from './model.mjs';
import { FILM } from './show.mjs';

const CLOSE = { from: [2.05, 1.05, 4.7], look: [0.13, 0.98, 0.3], focus: [0, 0.8, 0.5] };
const LEANT = { ...CLOSE, from: CLOSE.from.map((x, i) => lerp(x, CLOSE.look[i], 0.04)) };
const WIDE = { from: [3.3, 2.1, 9.9], look: [-0.14, 1.2, 0.6], focus: [0, 0.9, 1.6] };
const SIDE = { from: [5.7, 2.35, 6.0], look: [-0.02, 1.2, 0.14], focus: [0, 0.9, 0.3] };
const FACE = { from: [2.5, 1.2, 5.5], look: [0.15, 1.05, 0.3], focus: [0, 0.8, 0.5] };
const DOORWAY = { from: [2.0, 1.25, 6.4], look: [0.78, 1.12, 0], focus: [1.05, 0.95, -0.5] };
/** [when she arrives there, when she leaves] */
const STOPS = [
  [CLOSE, 0, 0],
  [LEANT, 2.2, 2.2],
  [WIDE, 4.0, 4.3],
  [SIDE, 5.4, 6.9],
  [FACE, 8.1, 10.3],
  [WIDE, 11.2, 12.5],
  [SIDE, 13.4, 15.9],
  [DOORWAY, 16.9, 18.9],
  [CLOSE, 20.3, FILM],
];
export function view(t) {
  const i = STOPS.findLastIndex(([, arrive]) => t >= arrive);
  const [a, , leave] = STOPS[i];
  const [b, arrive] = STOPS[i + 1] ?? [a, FILM + 1];
  const k = smooth(leave, arrive, t);
  const mix = (key) => a[key].map((x, j) => lerp(x, b[key][j], k));
  return { from: mix('from'), look: mix('look'), focus: mix('focus'), open: 0.04 };
}
