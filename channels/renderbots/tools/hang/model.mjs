/**
 * Film 042: a giant cat hangs by the tail of a tiny kitten that sleeps on the moon. One unit is the giant's height when she sits
 * (a hundred metres). Everything that moves comes out of `state(t)`; nothing is drawn here.
 */
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => {
  const k = clamp((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};
/** How much lower she hangs than her paws, so that her arms have room round her head. */
export const DROP = 0.2;
/** Height of the sleeper (when it would sit). */
export const TINY = 0.09;

// ---- The moon, in heights of the sleeper: a sickle that lies like a boat. The middle of its inner side is the origin.
const R = 1.95;
export const FROM = Math.PI * 1.17;
export const TO = Math.PI * 1.83;
export const thick = (u) => 0.03 + 0.34 * Math.sin(Math.PI * clamp(u)) ** 1.1;
export const DEEP = 1.55;
/** Middle line of the sickle; u runs from horn to horn. */
export const line = (u) => {
  const a = FROM + (TO - FROM) * u;
  return [Math.cos(a) * R, Math.sin(a) * R + R - thick(0.5)];
};
/** A place on its inner side: [x, y, how it slopes]. */
export const inside = (u) => {
  const a = FROM + (TO - FROM) * u;
  const [x, y] = line(u);
  const r = thick(u);
  return [x - Math.cos(a) * r, y - Math.sin(a) * r, a - 1.5 * Math.PI];
};
/** Turns a point of the moon into the world; the moon turns about its inner middle. */
export const onMoon = (moon, [x, y, z = 0]) => [
  moon.x + TINY * (x * Math.cos(moon.tilt) - y * Math.sin(moon.tilt)),
  moon.y + TINY * (x * Math.sin(moon.tilt) + y * Math.cos(moon.tilt)),
  TINY * z,
];
/** From the front edge of the moon down to her paws, and how much of the tail is inside and below them. */
export const ROPE = 0.145;
export const END = 0.185;

// ---- What happens when.
export const SECONDS = 21.9;
export const T = {
  slip: 0.1,
  fly: 2.5, // the butterfly comes
  sits: 3.7, // and sits down on the horn of the moon: that is too much for it
  horn: 5.0, // the sleeper is nearly off the moon
  save: 7.4, // a big swing has rocked it back
  land: 10.2, // the thud makes the famous lady wobble
  tips: 11.15, // and now she leans over
  open: 11.3, // one paw lets go of the tail
  away: 11.42, // and comes down where nobody sees it
  held: 12.1, // and stops her
  rise: 12.45, // the tail slips out of the other paw
  seen: 13.25, // the giant sees it, and her paw comes too late
  drops: 14.2, // one of the two it must be
  catch: 15.0,
  off: 15.3,
  thump: 15.6,
  bird: 16.62, // a pigeon sits down on the end of the lady's base
  up: 16.76, // that is enough: up she swings
  over: 17.85, // and a little too far
  home: 18.0, // the free paw is back at the tail, and nobody saw that either
  crown: 18.45, // the pigeon has its old place again
  stands: 18.9,
};
/** Her paws are so high when she stands. */
export const STAND = 1.335 + DROP;
export const HIGH = 3.3 + DROP;

// ---- The Statue of Liberty: x and z of her middle, top of the star below her, half of her lowest block.
export const BASE = { x: 1.0, y: 0.062, z: 0.4, half: 0.115 };
/** How much bigger than one to one she is told, so that the two are a match. */
export const GRAND = 1.22;
/** So far she leans when a paw stops her, and so far when she lies. */
export const HELD = 0.36;
export const LIES = 1.625;

/** A value through points [time, value]; it rests in every point. */
export const keys = (t, list) => {
  let i = 0;
  while (i < list.length - 2 && t > list[i + 1][0]) i++;
  const [[a, x], [b, y]] = [list[i], list[i + 1]];
  return x + (y - x) * smooth(a, b, t);
};
/** Something that was knocked and comes to rest: 0 before, then a swing that dies away. */
const ring = (d, fast, slow) => (d <= 0 ? 0 : Math.sin(d * fast) * Math.exp(-d * slow));

/** So far the moon gets without her. */
const GAP = 0.72;
/** How far the moon has risen since she could let go. */
export const risen = (t) => {
  const u = clamp((t - T.rise) / (T.catch - T.rise));
  const w = clamp((t - T.catch - 0.1) / (SECONDS - T.catch - 0.1));
  // Slow while the tail slips through her paw, then quickly away; later with her, and at the height of the first picture it stands still.
  return (
    GAP * (0.88 * smooth(0.12, 0.75, u) + 0.12 * u) + (HIGH - STAND - GAP) * (w * w * (3 - 2 * w))
  );
};
/** How deep she goes before she jumps: 0 stands, 1 knees up to her belly. */
export const crouch = (t) =>
  0.28 * smooth(T.land, T.land + 0.14, t) * (1 - smooth(T.land + 0.14, T.land + 0.5, t)) +
  0.85 * smooth(T.drops, T.drops + 0.28, t) * (1 - smooth(T.drops + 0.3, T.catch - 0.16, t));
/** So much shorter that makes her legs. */
const shorter = (k) =>
  0.13 * (1 - Math.cos(1.1 * k)) +
  0.05 * Math.sin(1.1 * k) +
  0.125 * (1 - Math.cos(0.1 * k)) -
  0.04 * Math.sin(0.1 * k);
const jump = (t) => smooth(T.drops + 0.28, T.catch, t);
/** The height of her paws. */
export function paws(t) {
  if (t < T.land)
    return keys(t, [
      [0, HIGH],
      [T.slip, HIGH],
      [T.slip + 0.22, HIGH - 0.1],
      [T.sits, 3.02 + DROP],
      [T.horn, 2.74 + DROP],
      [T.save, 2.5 + DROP],
      [T.land, STAND],
    ]);
  return STAND + risen(t) * jump(t) - shorter(crouch(t));
}
/** Where the camera thinks her paws are: it goes up with the moon before she does, and stays below for a while to see what lies there. */
const eye = (t) =>
  t < T.land ? paws(t) : STAND + risen(t) * (0.2 + 0.8 * smooth(T.stands, SECONDS - 0.4, t));
/** How far the tail has run out between her paws. */
export const ran = (t) => (t < T.rise || t >= T.catch ? 0 : STAND + risen(t) - paws(t));

/** So much a pigeon tips her. */
const JOLT = 0.15;
/** How far the lady leans, to the giant if positive. */
export function lean(t) {
  const hit = clamp((t - T.drops) / (T.thump - T.drops));
  const rests = Math.max(0, t - T.thump);
  return (
    keys(t, [
      [T.land + 0.06, 0],
      [T.land + 0.24, -0.05],
      [T.land + 0.5, 0.075],
      [T.land + 0.74, -0.06],
      [T.tips, 0.1],
      [T.tips + 0.16, 0.1],
      // Her weight pushes the paw back a little before it holds.
      [T.held, HELD],
      [T.held + 0.16, HELD + 0.045],
      [T.held + 0.5, HELD],
      // The pigeon sits down, and the torch jumps up at once.
      [T.bird, HELD],
      [T.bird + 0.09, HELD - JOLT],
      [T.up, HELD - JOLT + 0.03],
      // Like a toy that always stands up again.
      [T.over, HELD - LIES - 0.17],
      [T.over + 0.4, HELD - LIES + 0.085],
      [T.over + 0.75, HELD - LIES - 0.035],
      [T.stands + 0.1, HELD - LIES],
    ]) +
    (LIES - HELD) * hit ** 2.8 -
    0.07 * Math.abs(Math.sin(rests * 9)) * Math.exp(-rests * 5)
  );
}
/** Where a paw stops her: her left side below the raised arm, in the measure of the stage. */
export const side = (a) => {
  const [x, y] = [BASE.half - 0.079, 0.55];
  const [c, s] = [Math.cos(a), Math.sin(a)];
  return [
    BASE.x + GRAND * (-BASE.half + x * c - y * s),
    GRAND * (BASE.y + x * s + y * c),
    BASE.z + 0.02,
  ];
};
/** How far she leans to the lady, with her hip: she reaches with all of herself and not with a long arm. */
const bow = (t) =>
  keys(t, [
    [T.open + 0.1, 0],
    [T.held, 0.2],
    [T.held + 0.16, 0.165],
    [T.held + 0.5, 0.2],
    [T.seen - 0.1, 0.2],
    [T.seen + 0.2, 0.15],
    [T.drops, 0.15],
    [T.drops + 0.28, 0],
  ]);
/** [when, what] to what there is at a moment; each pair is a rest, between two of them it changes softly. */
const between = (t, list) => {
  let i = 0;
  while (i < list.length - 2 && t > list[i + 1][0]) i++;
  const [[a, x], [b, y]] = [list[i], list[i + 1]];
  const k = smooth(a, b, t);
  return x === y ? { [x]: 1 } : { [x]: 1 - k, [y]: k };
};
/** What each arm does: shares of the poses in body.mjs, [left, right]. */
export const arms = (t) => [
  between(t, [
    [0, 'hold'],
    [T.seen + 0.2, 'hold'],
    [T.seen + 0.32, 'opens'],
    [T.seen + 0.8, 'reach'],
    [T.drops + 0.06, 'reach'],
    [T.drops + 0.3, 'empty'],
    [T.catch - 0.2, 'empty'],
    [T.catch, 'hold'],
  ]),
  // Short arm or long one: it changes only where the camera does not see her.
  t < T.away || t >= T.home
    ? { hold: 1 }
    : between(t, [
        [T.away, 'rest'],
        [T.held - 0.2, 'side'],
        [T.held, 'stop'],
        [T.drops, 'stop'],
        [T.drops + 0.28, 'swings'],
        [T.home, 'swings'],
      ]),
];
/**
 * How high the free arm is over her shoulder. It sinks with its weight, flies up over the torch when her jump slows down,
 * paddles once, and never hangs quite still.
 */
const angle = (t) =>
  keys(t, [
    [T.drops, 0.2],
    [T.drops + 0.38, -0.56],
    [T.catch - 0.04, 0.36],
    [T.catch + 0.14, 0.3],
    [T.catch + 0.72, -0.3],
    [T.catch + 1.25, 0.14],
    [T.catch + 1.9, -0.04],
    [T.home, 0.1],
  ]) +
  0.04 * Math.sin((t - T.catch) * 2.6) * smooth(T.catch + 0.8, T.catch + 1.6, t);
/** How far the toes of each paw are spread. */
const spread = (t) => [
  // Her hold gets weak, a little first; when the end is through, the paw is empty.
  0.16 * smooth(T.rise - 0.15, T.rise, t) * (1 - smooth(T.catch - 0.1, T.catch + 0.06, t)) +
    // It shuts on nothing, and only then it opens wide.
    0.84 *
      (0.3 * smooth(T.seen - 0.12, T.seen, t) * (1 - smooth(T.seen + 0.04, T.seen + 0.12, t)) +
        smooth(T.seen + 0.2, T.seen + 0.34, t)) *
      (1 - smooth(T.catch - 0.1, T.catch + 0.06, t)),
  smooth(T.open - 0.16, T.open + 0.02, t) * (1 - smooth(T.home - 0.05, T.home, t)) +
    0.3 * smooth(T.catch, T.catch + 0.14, t) * (1 - smooth(T.catch + 0.3, T.catch + 0.7, t)),
];

/** The big swing that saves the sleeper: to and fro under the moon. */
export function swing(t) {
  const calm = 0.05 * Math.sin((t / SECONDS) * Math.PI * 2 * 7 - 0.4);
  const d = t - T.horn;
  const big =
    d > 0
      ? -0.62 * Math.sin((d / 1.25) * Math.PI) * smooth(0, 0.35, d) * (1 - smooth(1.9, 3.4, d))
      : 0;
  const quiet = smooth(T.land - 1.2, T.land, t) * (1 - smooth(T.off, T.off + 1, t));
  return (
    calm * (1 - quiet) +
    0.05 * ring(t - T.slip, 5, 1.2) * (1 - smooth(3, 4, t)) +
    big +
    0.1 * ring(t - T.off, 4, 0.9) * (1 - smooth(SECONDS - 1.4, SECONDS, t))
  );
}
export const tilt = (t) =>
  keys(t, [
    [0, -0.05],
    [T.slip, -0.05],
    [T.slip + 0.2, -0.3],
    [T.slip + 0.9, -0.04],
    [T.sits, -0.05],
    [T.sits + 0.35, -0.16],
    [T.horn, -0.62],
    [T.horn + 0.7, -0.74],
    [T.horn + 1.5, -0.2],
    [T.save, 0.2],
    [T.save + 0.9, -0.1],
    [T.save + 1.7, 0.1],
    [T.land - 0.5, -0.06],
    [T.land + 0.3, 0],
    [T.rise + 0.5, 0.12],
    [T.catch, 0.05],
    [T.catch + 0.25, -0.16],
    [T.off + 1.2, 0.03],
    [SECONDS, -0.05],
  ]) +
  0.08 * ring(t - T.slip, 7, 2) * (1 - smooth(2, 3, t));
/** Where on the moon the sleeper lies: 0.5 is the middle. */
export const slide = (t) =>
  keys(t, [
    [0, 0.5],
    [T.slip, 0.5],
    [T.slip + 0.5, 0.55],
    [T.sits + 0.25, 0.55],
    [T.horn, 0.74],
    [T.horn + 0.75, 0.8],
    [T.horn + 1.7, 0.58],
    [T.save, 0.45],
    [T.save + 1, 0.5],
    [SECONDS, 0.5],
  ]);

/** The butterfly, in heights of the sleeper, seen from the right horn of the moon; null when it is not there. */
export function butterfly(t) {
  const [from, to] = [T.fly, T.horn + 1.3];
  if (t < from || t > to) return null;
  const near = smooth(from, T.sits, t);
  const gone = smooth(T.horn + 0.1, to, t);
  const a = 6 * (1 - near);
  const far = 3.4 * (1 - near) ** 1.1;
  const sits = smooth(T.sits - 0.1, T.sits, t) * (1 - smooth(T.horn + 0.1, T.horn + 0.25, t));
  return {
    at: [
      0.6 * Math.sin(a) * far + 2.2 * gone,
      0.5 * far * (0.6 + 0.4 * Math.cos(a)) + 4.5 * gone ** 1.5,
      0.5 * far * Math.cos(a * 0.5) ** 2,
    ],
    flap: sits > 0.5 ? 0.35 + 0.3 * Math.sin(t * 9) : 0.2 + 1.1 * Math.abs(Math.sin(t * 24)),
    sits,
  };
}

/** The moon, the tail over its edge and the paws that hold it. */
function hangs(t) {
  const [sl, ti, sw, out] = [slide(t), tilt(t), swing(t), ran(t)];
  const over = Math.min(0.83, sl + 0.02);
  const r = thick(over);
  const [lx, ly] = line(over);
  const still = { x: 0, y: 0, tilt: ti };
  const lip0 = onMoon(still, [lx, ly - 0.55 * r, DEEP * r * 0.95 + 0.07]);
  const grip = [0, paws(t), lip0[2]];
  const long = ROPE + out;
  const lip = [grip[0] - long * Math.sin(sw), grip[1] + long * Math.cos(sw), lip0[2]];
  const moon = { x: lip[0] - lip0[0], y: lip[1] - lip0[1], tilt: ti };
  return { moon, slide: sl, over, lip, grip, swing: sw, end: -END + out };
}

// ---- The ball of wool that lies beside the sleeper: the first thing that is lost.
/** Its radius in heights of the sleeper. */
export const WOOL = 0.46;
/** It rolls, it falls, it lands; later, when nobody looks, it lies on the moon again. */
export const LOST = { rolls: 0.14, falls: 0.38, lands: 1.5, back: 18.2, at: [0.3, 0, 0.95] };
/** Where its middle is in the world, how far it has turned, and how flat the landing makes it. */
function wool(t, moon) {
  const lies = (u, m) => {
    const [x, y, slope] = inside(u);
    return onMoon(m, [x - Math.sin(slope) * WOOL, y + Math.cos(slope) * WOOL]);
  };
  if (t < LOST.falls || t > LOST.back) {
    const k = t > LOST.back ? 0 : clamp((t - LOST.rolls) / (LOST.falls - LOST.rolls)) ** 1.7;
    return { at: lies(0.8 + 0.15 * k, moon), turn: -4 * k };
  }
  const k = clamp((t - LOST.falls) / (LOST.lands - LOST.falls));
  const from = lies(0.95, hangs(LOST.falls).moon);
  const r = WOOL * TINY;
  const d = Math.max(0, t - LOST.lands);
  const hop = 0.3 * Math.abs(Math.sin(d * 5.5)) * Math.exp(-d * 2.6);
  // The lady's fall makes it jump, and it rolls away.
  const e = Math.max(0, t - T.thump);
  const gone = 1 - Math.exp(-e * 0.9);
  return {
    at: [
      from[0] + (LOST.at[0] - from[0]) * k * k + 0.08 * (1 - Math.exp(-d * 2)) - 1.7 * gone,
      from[1] +
        (r - from[1]) * (0.1 * k + 0.9 * k * k) +
        hop +
        0.24 * Math.abs(Math.sin(e * 6)) * Math.exp(-e * 2.4),
      // Well in front of her face on its way.
      LOST.at[2] * k + 1.9 * k * (1 - k) + 0.25 * gone,
    ],
    turn: -4 - 9 * k - 4 * (1 - Math.exp(-d * 2)) + 24 * gone,
  };
}

// ---- The camera. Places are seen from her paws.
const SHOTS = {
  moon: { S: 0.2, from: [0.12, 0.34, 0.9], look: [0, -0.13, 0.06], open: 0.014, fov: 56 },
  falls: { S: 0.42, from: [0.2, -1.3, 2.9], look: [0.54, -2.92, 0.75], open: 0.006, fov: 40 },
  whole: { S: 0.6, from: [-0.75, 0.55, 2.7], look: [0.3, -0.9, 0.1], open: 0.006, fov: 55 },
  sits: { S: 0.16, from: [0.08, 0.27, 1.0], look: [0.01, -0.16, 0.07], open: 0.015, fov: 56 },
  horn: { S: 0.18, from: [-0.1, 0.2, 1.12], look: [0.02, -0.14, 0.05], open: 0.014, fov: 56 },
  swing: { S: 0.6, from: [0.2, -0.7, 2.95], look: [0.02, -0.55, 0], open: 0.005, fov: 56 },
  rock: { S: 0.25, from: [-0.16, 0.12, 1.2], look: [0, -0.2, 0.05], open: 0.012, fov: 54 },
  feet: { S: 0.6, from: [0.15, -0.45, 3.35], look: [0.44, -0.66, 0.2], open: 0.006, fov: 55 },
  tips: { S: 0.42, from: [0.79, -0.5, 2.5], look: [0.95, -0.78, 0.5], open: 0.007, fov: 44 },
  stops: { S: 0.5, from: [0.34, -0.62, 2.85], look: [0.42, -0.74, 0.2], open: 0.006, fov: 56 },
  slips: { S: 0.5, from: [0.15, -0.14, 2.85], look: [0.41, -0.25, 0.1], open: 0.006, fov: 56 },
  // From below, with the sky behind the end of the tail.
  gone: { S: 0.14, from: [-0.1, -0.2, 1.1], look: [0.02, 0.19, 0], open: 0.01, fov: 39 },
  misses: { S: 0.44, from: [0.3, -0.5, 2.5], look: [0.38, -0.06, 0], open: 0.007, fov: 60 },
  lies: { S: 0.55, from: [0.25, -0.75, 3.3], look: [0.33, -0.75, 0.2], open: 0.006, fov: 57 },
  bird: { S: 0.44, from: [0.62, -1.1, 2.6], look: [0.42, -1.46, 0.3], open: 0.006, fov: 59 },
  stands: { S: 0.42, from: [0.86, -0.98, 2.75], look: [0.96, -1.07, 0.3], open: 0.006, fov: 41 },
  climbs: { S: 0.5, from: [0.45, 0.05, 2.6], look: [0.22, -0.42, 0.1], open: 0.006, fov: 54 },
};
/** [when it is there, how long the way took, shot] */
const CUTS = [
  [0, 0, 'moon'],
  [1.5, 1.05, 'falls'],
  [2.65, 0.9, 'whole'],
  [T.sits - 0.1, 0.85, 'sits'],
  [T.horn - 0.1, 1.0, 'horn'],
  [T.horn + 1.0, 0.75, 'swing'],
  [T.save + 0.75, 0.8, 'rock'],
  [T.land - 0.85, 1.25, 'feet'],
  [T.open + 0.05, 0.5, 'tips'],
  [T.held, 0.55, 'stops'],
  [T.rise + 0.55, 0.65, 'slips'],
  [T.seen - 0.08, 0.5, 'gone'],
  [T.seen + 0.8, 0.4, 'misses'],
  [T.drops + 0.5, 0.55, 'slips'],
  [T.thump + 0.05, 0.7, 'lies'],
  [T.bird - 0.22, 0.74, 'bird'],
  [T.over + 0.15, 0.9, 'stands'],
  [SECONDS - 1.05, 1.35, 'climbs'],
  [SECONDS, 1.15, 'moon'],
];
const ease = (k) => k * k * k * (k * (k * 6 - 15) + 10);
const mix = (a, b, k) => ({
  S: a.S * (b.S / a.S) ** k,
  from: a.from.map((x, i) => x + (b.from[i] - x) * k),
  look: a.look.map((x, i) => x + (b.look[i] - x) * k),
  open: a.open + (b.open - a.open) * k,
  fov: a.fov + (b.fov - a.fov) * k,
});
export function shot(t, g) {
  let c = SHOTS[CUTS[0][2]];
  for (const [at, way, name] of CUTS.slice(1)) {
    const k = clamp((t - at + way) / way);
    if (k > 0) c = mix(c, SHOTS[name], ease(k));
  }
  // It never stands quite still.
  const s = Math.sin((t / SECONDS) * Math.PI * 2 * 3);
  const from = [
    c.from[0] + 0.025 * c.S * s + g[0],
    Math.max(0.03, c.from[1] + g[1]),
    c.from[2] + g[2],
  ];
  return { ...c, from, look: c.look.map((x, i) => x + g[i]) };
}

export function state(time) {
  const t = clamp(time, 0, SECONDS);
  const held = hangs(t);
  const { moon, grip } = held;

  const fear = Math.max(
    smooth(T.slip, T.slip + 0.12, t) * (1 - smooth(T.fly - 0.1, T.fly + 0.8, t)),
    smooth(T.sits + 0.25, T.sits + 0.42, t) * (1 - smooth(T.save, T.save + 0.8, t)),
    smooth(T.land + 0.72, T.land + 0.84, t) * (1 - smooth(T.held, T.held + 0.3, t)),
    smooth(T.seen - 0.1, T.seen + 0.06, t) * (1 - smooth(T.off + 1.4, T.off + 2.4, t)),
  );
  const ease_ = smooth(T.save + 0.5, T.save + 1.6, t) * (1 - smooth(T.land + 0.6, T.land + 0.7, t));
  // Shut for a moment: safe at last. Half shut once more: she has saved the lady, too.
  const happy =
    smooth(T.land + 0.16, T.land + 0.38, t) * (1 - smooth(T.land + 0.64, T.land + 0.76, t)) +
    0.42 * smooth(T.held + 0.2, T.held + 0.45, t) * (1 - smooth(T.seen - 0.16, T.seen - 0.04, t));
  const down =
    smooth(T.land - 0.5, T.land - 0.1, t) * (1 - smooth(T.land + 0.1, T.land + 0.3, t)) +
    0.7 * smooth(T.off, T.off + 0.3, t) * (1 - smooth(T.bird + 0.3, T.bird + 0.9, t));
  // She looks at the lady beside her.
  const aside =
    smooth(T.land + 0.74, T.land + 0.95, t) * (1 - smooth(T.seen - 0.14, T.seen + 0.06, t)) +
    smooth(T.seen + 0.64, T.seen + 0.74, t) * (1 - smooth(T.drops - 0.08, T.drops + 0.04, t));
  // Her eyes go down with the wool.
  const loss = smooth(0.45, 0.75, t) * (1 - smooth(1.75, 2.1, t));
  const b = butterfly(t);
  const follow = smooth(T.fly + 0.4, T.fly + 0.9, t) * (1 - smooth(T.horn + 0.3, T.horn + 0.8, t));
  const stands = smooth(T.land - 0.7, T.land - 0.1, t) * (1 - smooth(T.catch - 0.3, T.off, t));
  const beat = (t / SECONDS) * Math.PI * 2;
  const run =
    fear *
    (1 - stands) *
    (1 - smooth(T.horn + 0.3, T.horn + 0.8, t) * (1 - smooth(T.save, T.save + 0.5, t)));
  const tuck =
    smooth(T.horn + 0.5, T.horn + 1, t) * (1 - smooth(T.save, T.save + 1.2, t)) +
    // Not too far forward: the torch goes by there.
    0.45 * smooth(T.catch - 0.3, T.catch - 0.1, t) * (1 - smooth(T.off + 0.4, T.off + 1.2, t));
  const bend = crouch(t);
  const leg = (k) =>
    bend +
    (1 - stands) *
      (0.15 +
        0.06 * k * Math.sin(beat * 6) +
        0.95 * run * (0.5 + 0.5 * k * Math.sin(t * 15)) * (1 - 0.6 * tuck) +
        0.75 * tuck);
  const up = keys(t, [
    [0, -0.8],
    [0.45, -0.8],
    [1.05, -0.42],
    [1.65, -0.42],
    [2.3, -0.7],
    [T.sits - 0.4, -0.8],
    [T.horn, -0.75],
    [T.horn + 1, -0.3],
    [T.save, -0.32],
    [T.save + 0.8, -0.58],
    [T.land - 0.8, -0.5],
    [T.land - 0.05, 0.3],
    [T.land + 0.2, 0.25],
    [T.land + 0.5, -0.1],
    [T.tips, 0.02],
    [T.held, 0.06],
    [T.seen - 0.2, 0.02],
    [T.seen + 0.06, -0.62],
    [T.seen + 0.62, -0.62],
    [T.seen + 0.76, -0.08],
    [T.drops - 0.08, -0.08],
    [T.drops + 0.1, -0.34],
    // Seen from so far below, a head bent right back looks squashed, and her whiskers cross her eyes.
    [T.catch, -0.16],
    [T.off, -0.1],
    [T.off + 0.4, -0.12],
    [T.thump - 0.1, -0.12],
    [T.thump + 0.25, -0.38],
    // Seen from below, her forehead must not hide her paw.
    [T.up, -0.38],
    [T.home, -0.5],
    [T.stands, -0.5],
    [SECONDS, -0.8],
  ]);
  const leans = bow(t);
  const there = side(lean(t));
  const giant = {
    stance: {
      bow: leans,
      angle: angle(t),
      lift: smooth(0.05, 0.17, leans),
      // As far beside her as a paw is thick.
      hand: [
        there[0] - 0.05 * Math.cos(lean(t)),
        there[1] - 0.05 * Math.sin(lean(t)) - grip[1],
        there[2] - grip[2],
      ],
    },
    lid: clamp(
      0.14 - 0.14 * fear + 0.12 * ease_ * (1 - smooth(T.land - 0.6, T.land - 0.2, t)) + 0.8 * happy,
    ),
    head: [
      0.07 * Math.sin(beat * 7 + 0.6) * (1 - 0.6 * stands) - 0.05 + 0.18 * follow + 0.45 * aside,
      up - 0.05 * fear,
      0.05 + 0.1 * ring(t - T.slip, 8, 2) * (1 - smooth(2, 3, t)) - 0.06 * aside,
      0.1 * leans,
    ],
    gaze: [
      0.28 * follow + 0.25 * aside + 0.12 * loss,
      0.62 * loss - 0.3 + 0.55 * down + 0.15 * happy + 0.4 * aside,
    ],
    kick: [leg(-1), leg(1)],
    swish: 0.15 * Math.sin(beat * 16) * (1 - stands) + 0.1 * stands * Math.sin(beat * 8),
    up: smooth(T.land - 2.1, T.land - 1, t) * (1 - smooth(T.home, T.stands, t)),
    toes: 0.55 * (1 - stands) - 0.1 * bend,
    arms: arms(t),
    open: spread(t),
  };
  // Seen from below, the white of its chest looks like an open mouth: there the chin lies on the paws.
  const chin =
    smooth(T.rise + 0.05, T.rise + 0.65, t) * (1 - smooth(T.seen + 0.5, T.seen + 0.98, t));
  const kitten = {
    down: 1,
    lid: 1,
    low: 1 + 0.1 * chin,
    head: [
      0.05,
      0.1 - 0.6 * chin,
      0.14 - 0.1 * ring(t - T.slip, 9, 3) - 0.12 * ring(t - T.sits - 0.1, 7, 1.6),
    ],
    breath: Math.sin(beat * 10),
  };
  return {
    ...held,
    wool: wool(t, moon),
    giant,
    kitten,
    butterfly: b,
    lady: {
      lean: lean(t),
      // The end of her base goes down a little under the pigeon.
      dip: 0.022 * smooth(T.bird, T.bird + 0.06, t) * (1 - smooth(T.bird + 0.08, T.up + 0.1, t)),
      t,
      alarm:
        smooth(T.tips - 0.1, T.tips + 0.1, t) * (1 - smooth(T.held + 0.1, T.held + 0.3, t)) +
        smooth(T.drops, T.drops + 0.12, t) * (1 - smooth(T.thump + 0.5, T.thump + 0.9, t)) +
        0.7 * smooth(T.up, T.up + 0.2, t) * (1 - smooth(T.stands, T.stands + 0.3, t)),
      // Who sits there?
      up: smooth(T.crown + 0.1, T.crown + 0.3, t) * (1 - smooth(SECONDS - 0.6, SECONDS, t)),
    },
    horn: onMoon(moon, line(0.985)),
    shot: shot(t, [0, eye(t), grip[2]]),
  };
}
