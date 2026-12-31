/**
 * The cat through history. She sits still, the centuries change around her. In every one she pushes a cup off the edge,
 * and where it breaks the next age begins; the mug of today breaks in the stone age. Times and places, no drawing.
 * y = 0 is what she sits on; one unit is about the width of the cat. The camera looks along -z.
 */
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => {
  const k = clamp((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};
export const lerp = (a, b, k) => a + (b - a) * k;
export const hash = (a, b = 0) => {
  const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export const SECONDS = 20.5;
/** from: the age begins; touch: paw on the cup; edge: it tips; the crash is the cut. */
const age = (id, year, from, touch, edge, to) => ({ id, year, from, touch, edge, to });
// Every age is shorter than the one before: the joke is known, so it has to get faster.
export const AGES = [
  age('cave', '10,000 BC', 0, 0.3, 1.6, 2.1),
  age('egypt', '2,500 BC', 2.1, 2.5, 3.4, 3.9),
  age('rome', '100 AD', 3.9, 4.2, 4.9, 5.4),
  age('castle', '1400', 5.4, 5.68, 6.27, 6.77),
  age('moon', '1969', 6.77, 7.15, 7.85, 8.9),
  age('today', 'TODAY', 8.9, 9.5, 99, 13.3),
  age('inside', 'TODAY, ONLINE', 13.3, 99, 99, 16.75),
  age('back', 'TODAY', 16.75, 18.9, 20.0, SECONDS),
];
export const by = Object.fromEntries(AGES.map((x) => [x.id, x]));
export const now = (t) => AGES.findLast((x) => t >= x.from) ?? AGES[0];

/** What happens at the desk: he saves his mug, he asks, the machine asks somebody else. */
export const DESK = {
  grab: 10.05,
  saved: 10.65,
  type: 10.85,
  typed: 11.65,
  answer: 11.8,
  dive: 12.7,
};
/** Among the agents: they bow, the paper comes, the paw comes down on NO. */
export const HALL = { bow: 13.9, paper: 14.5, stamp: 15.65 };
export const BACK = { look: 17.15, give: 17.75, given: 18.5 };

/** Cup: middle of its foot. The edge is at EDGE; gravity as on a table that is 40 cm wide. */
export const CUP = [0.52, 0, 0.12];
export const EDGE = 1.0;
export const FLOOR = -1.35;
const G = 13;
const SLIDE = EDGE - 0.02 - CUP[0];
/** Place and turn of the cup, seconds after the beginning of the push. */
export function cup(x, t) {
  if (t < x.touch) return { p: [...CUP], turn: 0, fall: 0 };
  const u = clamp((t - x.touch) / (x.edge - x.touch));
  // Slowly, with a stop in the middle in which she looks at us.
  const k = 0.42 * smooth(0, 0.36, u) + 0.58 * smooth(0.62, 1, u) ** 1.3;
  const d = Math.max(0, t - x.edge);
  if (x.id === 'moon') {
    // A sixth of the weight: it leaves, and it takes its time.
    return {
      p: [CUP[0] + SLIDE * k + 0.62 * d, 0.55 * d + 0.12 * d * d, CUP[2] + 0.5 * d],
      turn: 2.1 * d,
      fall: d,
    };
  }
  return {
    p: [CUP[0] + SLIDE * k + 0.75 * d, -0.5 * G * d * d, CUP[2] + 0.35 * d],
    turn: 5.2 * d,
    fall: d,
  };
}
/** Where her paw is: beside the cup and with it as far as the edge, then back. */
export const PUSH = [0, 0.13, 0.02];
/** How far her paw stays from the middle of the cup, so that only her hair touches it; found with `render.mjs boss measure`. */
export const ROOM = {
  cave: 0.41,
  egypt: 0.36,
  rome: 0.29,
  castle: 0.29,
  moon: 0.372,
  today: 0.363,
  back: 0.372,
};
export const REST = [0.02, 0.07, 0.1];
export function paw(t) {
  const x = now(t);
  if (x.id === 'inside') {
    const lift = smooth(HALL.stamp - 0.75, HALL.stamp - 0.2, t);
    const hit = smooth(HALL.stamp - 0.1, HALL.stamp, t);
    const away = smooth(HALL.stamp + 0.55, HALL.stamp + 0.9, t);
    const up = [0.68, 0.98, 0.36];
    const on = [0.74, 0.245, 0.43];
    return {
      at: REST.map(
        (r, i) =>
          lerp(lerp(lerp(r, up[i], lift), on[i], hit), r, away) +
          (i === 1 ? 0.5 * Math.sin(Math.PI * away) : 0),
      ),
      press: hit * (1 - away),
    };
  }
  const start = Math.max(x.from, x.touch - 0.38);
  const reach = x.from === 0 ? smooth(-0.25, x.touch, t) : smooth(start, x.touch, t);
  const c = cup(x, Math.min(t, x.id === 'today' ? x.touch + 0.42 : x.edge));
  const by = c.p.map((p, i) => p + PUSH[i] - (i ? 0 : ROOM[x.id]));
  const off =
    x.id === 'today'
      ? smooth(DESK.grab - 0.12, DESK.grab + 0.18, t)
      : smooth(x.edge + 0.12, x.edge + 0.45, t);
  const high = 0.1 * Math.sin(Math.PI * reach) * (reach < 1 ? 1 : 0);
  return {
    at: REST.map((r, i) => lerp(lerp(r, by[i], reach), r, off) + (i === 1 ? high : 0)),
    press: 0.5 * reach * (1 - off),
  };
}
/** The mug of today: she pushes it, his hand takes it away, and later he puts it back himself. */
export const SAFE = [-0.93, 0, 0.42];
/** He carries it around her paws, not through them. */
const AROUND = 0.62;
export function mug(t) {
  if (t < by.back.from) {
    const c = cup(by.today, Math.min(t, by.today.touch + 0.42));
    const k = smooth(DESK.grab + 0.08, DESK.saved, t);
    return {
      p: c.p.map((p, i) => lerp(p, SAFE[i], k) + [0, 0.4, AROUND][i] * Math.sin(Math.PI * k)),
      turn: 0,
      held: t > DESK.grab - 0.02 && t < DESK.saved + 0.05,
    };
  }
  if (t < by.back.touch) {
    const k = smooth(BACK.give, BACK.given, t);
    return {
      p: SAFE.map((p, i) => lerp(p, CUP[i], k) + [0, 0.02, AROUND][i] * Math.sin(Math.PI * k)),
      turn: 0,
      held: t > BACK.give - 0.05 && t < BACK.given + 0.05,
    };
  }
  return { ...cup(by.back, t), held: false };
}
/** How deep everybody bows, 0 to 1: always in the same rhythm, 4500 years long. */
export function bow(t, late = 0) {
  const x = now(t);
  const d = t - late * 0.12 - (x.id === 'inside' ? HALL.bow - 0.5 : x.from);
  const beat = x.id === 'inside' ? 1.25 : 1.05;
  if (d < 0) return x.id === 'inside' ? 0 : 0.15;
  return 0.5 - 0.5 * Math.cos(clamp((d % beat) / beat) * Math.PI * 2);
}
export const typed = (t) => {
  const words = 'AM I THE BOSS?';
  return words.slice(
    0,
    Math.floor(clamp((t - DESK.type) / (DESK.typed - DESK.type)) * words.length + 1e-6),
  );
};
/** The man's arms: they go over the front edge of the desk, never through it. `k` is -1 left, 1 right. */
export const ARM = { r: 0.125, front: 1.2 };
export const shoulder = (k) => [-1.8 + k * 0.5, -0.62, 2.3];
export const elbow = (hand, k) => [
  lerp(shoulder(k)[0], hand[0], 0.5) + k * 0.16,
  0.2,
  ARM.front + 0.3,
];
/** The wrist, a little behind the hand and high enough for the sleeve. */
export const wrist = (hand) => [hand[0], Math.max(hand[1] - 0.1, ARM.r + 0.03), hand[2] + 0.2];
