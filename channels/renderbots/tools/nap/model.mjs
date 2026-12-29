/** Seventeen sleeping cats, each 1.5 times as big as the one before, and then one of a hundred metres. Metres and seconds, no drawing. */
import { bisect, chain, GROW, smooth } from '../domino/chain.mjs';

export { GROW, smooth };
export const COUNT = 17;
export const height = (i) => 0.03 * GROW ** (i - 1);
/** The one that is awake and tries to stay up. */
export const AWAKE = 7;

/** A sitting cat seen from the front, as circles [x, y, radius]; its height without ears is 1, its middle is x = 0. */
export const SHAPE = [
  [0.13, 0.12, 0.11],
  [-0.13, 0.12, 0.11],
  [0.08, 0.22, 0.16],
  [-0.08, 0.22, 0.16],
  [0, 0.42, 0.2],
  [0.07, 0.77, 0.245],
  [-0.07, 0.77, 0.245],
  [0.19, 1.01, 0.05],
  [-0.19, 1.01, 0.05],
];
/** She tips over the outer edge of her thigh; that point stands at `foot`. */
export const EDGE = 0.23;
const AIR = 0.45;
/** The chain looks the same at every size. */
export const FRONT = (AIR + 2 * EDGE * GROW) / (GROW - 1);
export const foot = (i) => FRONT * height(i);

/** A circle of the shape after its cat has tipped by `a`; the edge is the origin. */
const tipped = ([x, y, r], a) => {
  const [px, py] = [x - EDGE, y];
  return [px * Math.cos(a) + py * Math.sin(a), py * Math.cos(a) - px * Math.sin(a), r];
};
/** Least air between two sets of circles, the second one bigger and `away` to the right. */
const air = (one, other, away, size) => {
  let least = Infinity;
  for (const [x, y, r] of one)
    for (const [X, Y, R] of other)
      least = Math.min(least, Math.hypot(X * size + away - x, Y * size - y) - r - R * size);
  return least;
};
const round = (a) => SHAPE.map((c) => tipped(c, a));
export const low = (a) => Math.min(...round(a).map(([, y, r]) => y - r));
/** Room between a tipping cat and the next one, in the first one's height. */
export const room = (a, next) => {
  if (a > 1.2 && low(a) < 0) return -1;
  // Past the next one's middle she would come out on the other side.
  return air(round(a), round(next), FRONT * (GROW - 1), GROW);
};
export const TOUCH = bisect(0, 1.5, (a) => room(a, 0) >= 0);

/** The giant: her height, where her middle is, and which way she looks (she falls that way). */
export const GIANT = { tall: 100, x: foot(COUNT) + 36, z: -4, turn: -0.3 };
// She stands turned and a little further back, so there is 2 m more room than her outline from the front says.
const giant = SHAPE.map(([x, y, r]) => [x, y, r]);
export const END = bisect(
  0,
  1.5,
  (a) =>
    air(round(a), giant, (GIANT.x + 2 - foot(COUNT)) / height(COUNT), GIANT.tall / height(COUNT)) >=
    0,
);

/**
 * Every bump plays the next note of Brahms' lullaby: [semitones above the keynote, beats]. The keynote itself is missing at the
 * end; only the giant brings it.
 */
export const SONG = [
  [4, 0.5],
  [4, 0.5],
  [7, 1.5],
  [4, 0.5],
  [4, 1],
  [7, 2],
  [4, 0.5],
  [7, 0.5],
  [12, 1],
  [11, 1.5],
  [9, 0.5],
  [9, 1],
  [7, 1],
  [2, 0.5],
  [4, 0.5],
  [5, 1],
  [2, 1],
];
/** Big cats need longer: the beat slows down. */
const beat = (i) => 0.62 + 0.26 * ((i - 1) / (COUNT - 1));
/** Cat i falls as long as the note before it sounds. */
const gapAfter = (i) => (i === 1 ? 0.3 : SONG[i - 2][1] * beat(i));
/** hits[i]: cat i is pushed (or nods off); hits[COUNT + 1]: the last one bumps into the giant. Note n sounds at hits[n + 1]. */
export const hits = [0, 0.02];
for (let i = 1; i <= COUNT; i++) hits.push(hits[i] + gapAfter(i));
export const BUMP = hits[COUNT + 1];
/** Nothing happens. Her eyes open, look, shut. Then she nods off for good. */
export const PEEK = BUMP + 0.85;
export const NOD = PEEK + 1.75;
/** Her fur is everywhere. */
export const FUR = NOD + 3.6;
export const SECONDS = FUR + 3.2;

export const { angles, focus } = chain({
  count: COUNT,
  hits,
  stubborn: AWAKE,
  room,
  touch: TOUCH,
  end: END,
});

/** How far the giant has tipped forward: a nod, a sway back, and down. */
export function giantAngle(t) {
  const u = t - NOD;
  const sway = 0.12 * smooth(0, 0.45, u) - 0.2 * smooth(0.45, 1, u) + 0.08 * smooth(1, 1.4, u);
  const fall = Math.max(0, u - 0.95) / (FUR + 0.15 - NOD - 0.95);
  return sway + 1.45 * Math.min(1, 0.05 * fall + 0.95 * fall ** 2.1);
}
/** The giant's eyelids while she looks who that was: 1 shut, 0 open. */
export const peek = (t) => 1 - 0.5 * smooth(PEEK, PEEK + 0.22, t) * (1 - smooth(NOD - 0.5, NOD, t));
