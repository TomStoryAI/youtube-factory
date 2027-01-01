/**
 * Film 042: a giant cat hangs by the tail of a tiny kitten that sleeps on the moon. One unit is the giant's height when she sits
 * (a hundred metres). Everything that moves comes out of `state(t)`; nothing is drawn here.
 */
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => {
  const k = clamp((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};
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
export const ROPE = 0.1;
export const END = 0.05;

// ---- What happens when.
export const SECONDS = 20.8;
export const T = {
  slip: 0.3,
  fly: 3.7, // the butterfly comes
  sits: 5.0, // and sits down on the horn of the moon: that is too much for it
  horn: 6.5, // the sleeper is nearly off the moon
  save: 9.0, // a big swing has rocked it back
  land: 12.3,
  open: 13.9, // one paw lets go
  rise: 14.5, // the moon goes up without her
  seen: 15.0, // she sees it
  catch: 16.4,
  off: 16.7,
};
/** Her paws are so high when she stands. */
export const STAND = 1.345;
export const HIGH = 3.3;

/** A value through points [time, value]; it rests in every point. */
export const keys = (t, list) => {
  let i = 0;
  while (i < list.length - 2 && t > list[i + 1][0]) i++;
  const [[a, x], [b, y]] = [list[i], list[i + 1]];
  return x + (y - x) * smooth(a, b, t);
};
/** Something that was knocked and comes to rest: 0 before, then a swing that dies away. */
const ring = (d, fast, slow) => (d <= 0 ? 0 : Math.sin(d * fast) * Math.exp(-d * slow));

/** How far the moon has risen since she could let go. */
/** So far it gets without her. */
const GAP = 0.21;
export const risen = (t) => {
  const first = GAP * smooth(T.rise, T.catch + 0.25, t);
  const u = clamp((t - T.catch - 0.1) / (SECONDS - T.catch - 0.1));
  // It pulls away with her: slow, fast, and at the height of the first picture it stands still.
  return first + (HIGH - STAND - GAP) * (u * u * (3 - 2 * u));
};
/** The height of her paws. */
export function paws(t) {
  if (t < T.land)
    return keys(t, [
      [0, HIGH],
      [T.slip, HIGH],
      [T.slip + 0.2, HIGH - 0.05],
      [T.sits, 3.02],
      [T.horn, 2.74],
      [T.save, 2.5],
      [T.land, STAND],
    ]);
  const caught = smooth(T.catch - 0.22, T.catch + 0.12, t);
  return STAND + risen(t) * caught;
}
/** Where the camera thinks her paws are: it goes up with the moon before she does. */
const eye = (t) =>
  t < T.land ? paws(t) : STAND + risen(t) * (0.5 + 0.5 * smooth(T.catch - 0.3, T.catch + 0.25, t));
/** How far the tail has run out between her paws. */
export const ran = (t) =>
  t < T.land ? 0 : risen(t) * (1 - smooth(T.catch - 0.22, T.catch + 0.12, t));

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
    0.05 * ring(t - T.slip, 5, 1.2) +
    big +
    0.1 * ring(t - T.off, 4, 0.9) * (1 - smooth(SECONDS - 1.4, SECONDS, t))
  );
}
export const tilt = (t) =>
  keys(t, [
    [0, -0.05],
    [T.slip, -0.05],
    [T.slip + 0.2, -0.17],
    [2.6, -0.06],
    [T.sits, -0.05],
    [T.sits + 0.35, -0.16],
    [T.horn, -0.62],
    [T.horn + 0.7, -0.74],
    [T.horn + 1.5, -0.2],
    [T.save, 0.2],
    [T.save + 0.9, -0.1],
    [T.save + 1.8, 0.1],
    [T.land - 0.6, -0.06],
    [T.land + 0.3, 0],
    [T.rise + 0.5, 0.05],
    [T.catch, 0.03],
    [T.catch + 0.25, -0.16],
    [T.off + 1.2, 0.03],
    [SECONDS, -0.05],
  ]) +
  0.08 * ring(t - T.slip, 7, 2);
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

// ---- The camera. Places are seen from her paws.
const SHOTS = {
  moon: { S: 0.2, from: [0.13, 0.2, 0.86], look: [0, -0.13, 0.06], open: 0.016, fov: 56 },
  whole: { S: 0.6, from: [-0.95, 0.42, 2.45], look: [0.02, -0.62, 0], open: 0.006, fov: 52 },
  sits: { S: 0.14, from: [0.06, 0.25, 0.84], look: [0.02, -0.06, 0.07], open: 0.016, fov: 56 },
  horn: { S: 0.16, from: [-0.1, 0.2, 0.94], look: [0.04, -0.07, 0.05], open: 0.016, fov: 54 },
  swing: { S: 0.8, from: [0.3, -1.55, 3.1], look: [0, -0.52, 0], open: 0.004, fov: 54 },
  rock: { S: 0.25, from: [-0.16, 0.12, 1.15], look: [0, -0.16, 0.05], open: 0.012, fov: 54 },
  feet: { S: 0.4, from: [0.5, -0.82, 1.75], look: [0, -0.72, 0.05], open: 0.008, fov: 58 },
  stand: { S: 0.5, from: [-0.28, -0.3, 2.0], look: [0, -0.6, 0.05], open: 0.008, fov: 52 },
  let: { S: 0.2, from: [0.16, 0.1, 1.16], look: [0, -0.1, 0.06], open: 0.014, fov: 56 },
  lift: { S: 0.6, from: [0.95, -0.12, 2.3], look: [0, -0.64, 0], open: 0.006, fov: 58 },
};
/** [when it is there, how long the way took, shot] */
const CUTS = [
  [0, 0, 'moon'],
  [2.55, 0.75, 'whole'],
  [T.sits - 0.35, 0.95, 'sits'],
  [T.horn - 0.1, 1.0, 'horn'],
  [T.horn + 1.08, 0.7, 'swing'],
  [T.save + 0.75, 0.8, 'rock'],
  [T.land - 0.75, 0.9, 'feet'],
  [T.land + 1.05, 0.7, 'stand'],
  [T.seen + 0.1, 0.85, 'let'],
  [T.off + 0.95, 0.75, 'lift'],
  [SECONDS, 1.9, 'moon'],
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

  const fear = Math.max(
    smooth(T.slip, T.slip + 0.12, t) * (1 - smooth(3.6, 4.5, t)),
    smooth(T.sits + 0.25, T.sits + 0.42, t) * (1 - smooth(T.save, T.save + 0.8, t)),
    smooth(T.seen - 0.1, T.seen + 0.08, t) * (1 - smooth(T.off + 0.8, T.off + 1.8, t)),
  );
  const ease_ = smooth(T.save + 0.5, T.save + 1.6, t) * (1 - smooth(T.seen - 0.3, T.seen, t));
  const happy = smooth(T.land + 0.7, T.land + 1.2, t) * (1 - smooth(T.seen - 0.3, T.seen - 0.1, t));
  const down =
    smooth(T.land - 0.3, T.land + 0.15, t) * (1 - smooth(T.land + 0.65, T.land + 1.1, t));
  const b = butterfly(t);
  const follow = smooth(T.fly + 0.4, T.fly + 0.9, t) * (1 - smooth(T.horn + 0.3, T.horn + 0.8, t));
  const stands = smooth(T.land - 0.7, T.land - 0.1, t) * (1 - smooth(T.catch, T.off + 0.3, t));
  const beat = (t / SECONDS) * Math.PI * 2;
  const run =
    fear *
    (1 - stands) *
    (1 - smooth(T.horn + 0.3, T.horn + 0.8, t) * (1 - smooth(T.save, T.save + 0.5, t)));
  const tuck = smooth(T.horn + 0.5, T.horn + 1, t) * (1 - smooth(T.save, T.save + 1.2, t));
  const leg = (k) =>
    (1 - stands) *
    (0.15 +
      0.06 * k * Math.sin(beat * 6) +
      0.95 * run * (0.5 + 0.5 * k * Math.sin(t * 15)) +
      0.75 * tuck);
  const up = keys(t, [
    [0, -0.8],
    [2.2, -0.8],
    [2.9, -0.55],
    [T.sits - 0.4, -0.8],
    [T.horn, -0.75],
    [T.horn + 1, -0.35],
    [T.save, -0.35],
    [T.save + 0.8, -0.62],
    [T.land - 0.8, -0.5],
    [T.land + 0.3, 0.42],
    [T.land + 0.7, 0.42],
    [T.land + 1.2, -0.2],
    [T.seen - 0.2, -0.2],
    [T.seen + 0.1, -0.7],
    [T.off + 0.6, -0.6],
    [SECONDS, -0.8],
  ]);
  const giant = {
    lid: clamp(
      0.14 - 0.14 * fear + 0.12 * ease_ * (1 - smooth(T.land - 0.6, T.land - 0.2, t)) + 0.8 * happy,
    ),
    head: [
      0.07 * Math.sin(beat * 7 + 0.6) * (1 - 0.6 * stands) - 0.05 + 0.18 * follow,
      up - 0.05 * fear,
      0.05 + 0.08 * ring(t - T.slip, 8, 2) + 0.1 * happy * Math.sin(beat * 9),
    ],
    gaze: [0.28 * follow, -0.3 + 0.55 * down + 0.15 * happy],
    kick: [leg(-1), leg(1)],
    swish: 0.15 * Math.sin(beat * 16) * (1 - stands) + 0.1 * stands * Math.sin(beat * 8),
    up: smooth(T.land - 2.3, T.land - 1.1, t) * (1 - smooth(T.off + 0.5, T.off + 1.9, t)),
    toes: 0.55 * (1 - stands),
    let: [
      0.1 * smooth(T.seen + 0.1, T.seen + 0.4, t) * (1 - smooth(T.catch - 0.12, T.catch + 0.05, t)),
      smooth(T.open, T.open + 0.45, t) * (1 - smooth(T.catch - 0.3, T.catch + 0.02, t)),
    ],
  };
  const kitten = {
    down: 1,
    lid: 1,
    low: 1,
    head: [0.05, 0.1, 0.14 - 0.1 * ring(t - T.slip, 9, 3) - 0.12 * ring(t - T.sits - 0.1, 7, 1.6)],
    breath: Math.sin(beat * 10),
  };
  return {
    moon,
    slide: sl,
    over,
    lip,
    grip,
    swing: sw,
    end: -END + out,
    giant,
    kitten,
    butterfly: b,
    horn: onMoon(moon, line(0.985)),
    shot: shot(t, [0, eye(t), grip[2]]),
  };
}
