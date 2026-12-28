/** The chain of the domino film, but it does not stop: domino 61 falls onto the Moon. Metres and seconds, no drawing. */
import { bisect, chain, foot, height } from '../domino/chain.mjs';

export { foot, GROW, height, smooth, THICK, WIDE } from '../domino/chain.mjs';

/** Middle of the Earth to the middle of the Moon: closest, on average, furthest. */
export const MOON = { near: 356_400e3, far: 384_400e3, most: 406_700e3, radius: 1737.4e3 };
export const EARTH = 6371e3;
/** How far from the start the top edge of a domino gets when it lies flat. */
export const reach = (i) => foot(i) + height(i);
export const COUNT = 61;
/** The one that nearly stays up. */
export const STUBBORN = 60;
const TAP = 0.6;
const gapAfter = (i) => {
  if (i < 8) return 0.21;
  if (i < 29) return 0.165;
  if (i < 37) return 0.29;
  if (i < 46) return 0.26;
  if (i < 55) return 0.3;
  return i < STUBBORN ? 0.42 : 2;
};
export const hits = [0, TAP];
for (let i = 1; i <= COUNT; i++) hits.push(hits[i] + (i === COUNT ? 2.5 : gapAfter(i)));
export const { angles, clearance, focus } = chain({ count: COUNT, hits, stubborn: STUBBORN });

/** The Moon lies on the line of the chain; from this angle on the last domino touches it. */
const ahead = (MOON.far - foot(COUNT)) / height(COUNT);
const ball = MOON.radius / height(COUNT);
export const PLACE = { ahead, ball };
/** Distance of the Moon's middle from the front face of the last domino, in heights of that domino. */
const face = (a) => ahead * Math.cos(a) - ball * Math.sin(a);
export const TOUCHES = bisect(0, Math.PI / 2, (a) => face(a) >= ball);
export const IMPACT = bisect(hits[COUNT], hits[COUNT + 1], (t) => angles(t)[COUNT] < TOUCHES);
/** Everything is under the last one: black. */
export const DARK = IMPACT - 0.02;
export const SECONDS = DARK + 2.3;

const group = (n) => n.toLocaleString('en-US');
export function label(i) {
  const h = height(i);
  if (h < 0.01) return `${+(h * 1000).toFixed(1)} mm`;
  if (h < 1) return `${+(h * 100).toFixed(h < 0.1 ? 1 : 0)} cm`;
  if (h < 1000) return `${+h.toFixed(h < 10 ? 1 : 0)} m`;
  const km = h / 1000;
  return `${group(+km.toFixed(km < 10 ? 1 : 0))} km`;
}
/** What the domino has just outgrown. Every height is a real one, in metres. */
export const MARKS = [
  [443, 'TALLER THAN THE EMPIRE STATE'],
  [8849, 'TALLER THAN MOUNT EVEREST'],
  [100e3, 'IN SPACE'],
  [408e3, 'ABOVE THE SPACE STATION'],
  [2 * MOON.radius, 'BIGGER THAN THE MOON'],
  [2 * EARTH, 'BIGGER THAN THE EARTH'],
].map(([metres, text]) => {
  let i = 1;
  while (height(i) <= metres) i++;
  return { i, metres, text };
});
