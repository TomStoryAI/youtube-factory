/** The chain: 29 dominoes, each 1.5 times as big as the one before. Metres and seconds, no drawing. */
import { bisect, chain, height } from './chain.mjs';

export { FRONT, foot, GROW, height, smooth, THICK, WIDE } from './chain.mjs';
export const COUNT = 29;

const TAP = 0.6;
/** The one that nearly stays up. */
export const STUBBORN = 27;
const gapAfter = (i) =>
  i < 8 ? 0.25 : i < 21 ? 0.5 : i < STUBBORN ? 0.75 : i === STUBBORN ? 2 : 1;
/** hits[i] is the moment domino i is pushed; hits[COUNT + 1] is when the last one lies flat. */
export const hits = [0, TAP];
for (let i = 1; i <= COUNT; i++) hits.push(hits[i] + (i === COUNT ? 2.6 : gapAfter(i)));
/** Everything is under the last one: black. */
export const DARK = hits[COUNT] + 2.4;
export const SECONDS = DARK + 2.15;

export const { angles, clearance, focus } = chain({ count: COUNT, hits, stubborn: STUBBORN });

/** The tower behind the last domino, in heights of that domino: its front edge, its thickness. */
export const TOWER = { front: 0.62, thick: 0.14, tall: 443 / height(COUNT) };
export function towerAngle(t) {
  const a = angles(t)[COUNT];
  const free = (b) => {
    const x = Math.sin(a) - TOWER.front;
    return -x * Math.cos(b) + Math.cos(a) * Math.sin(b) - TOWER.thick;
  };
  if (free(0) >= 0) return 0;
  return Math.PI / 2 - bisect(0, Math.PI / 2, (b) => free(Math.PI / 2 - b) >= 0);
}

export function label(i) {
  const h = height(i);
  if (h < 0.01) return `${+(h * 1000).toFixed(1)} mm`;
  if (h < 1) return `${+(h * 100).toFixed(h < 0.1 ? 1 : 0)} cm`;
  return `${+h.toFixed(h < 10 ? 1 : 0)} m`;
}
