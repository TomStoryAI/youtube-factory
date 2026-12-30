/** The score of the popcorn film, and the house in which it is played. Everything in metres and seconds. */

/** In the Hall of the Mountain King (Edvard Grieg, 1875, public domain): [note, length in eighths] */
const THEME = [
  ...[59, 61, 62, 64, 66, 62].map((n) => [n, 1]),
  [66, 2],
  ...[
    [65, 1],
    [61, 1],
    [65, 2],
    [64, 1],
    [60, 1],
    [64, 2],
  ],
  ...[59, 61, 62, 64, 66, 62, 66, 71].map((n) => [n, 1]),
  ...[
    [69, 1],
    [66, 1],
    [62, 1],
    [66, 1],
    [69, 4],
  ],
];
const ANSWER = [
  ...[66, 68, 70, 71, 73, 70].map((n) => [n, 1]),
  [73, 2],
  ...[
    [74, 1],
    [70, 1],
    [74, 2],
    [73, 1],
    [70, 1],
    [73, 2],
  ],
  ...[66, 68, 70, 71, 73, 70].map((n) => [n, 1]),
  [73, 2],
  ...[
    [74, 1],
    [70, 1],
    [74, 2],
    [73, 4],
  ],
];
export const PHRASES = [THEME, THEME, ANSWER, THEME];

export const START = 0.3;
const FIRST = 0.222;
/** Every eighth is a little shorter than the one before: the piece is famous for running away. */
const FASTER = 0.9931;
const time = (eighth) => START + (FIRST * (1 - FASTER ** eighth)) / (1 - FASTER);

/** All notes: { at, note, phrase, k } with k from 0 to 1 over the whole piece. */
export const notes = [];
{
  let eighth = 0;
  PHRASES.forEach((phrase, p) => {
    for (const [note, long] of phrase) {
      notes.push({
        at: time(eighth),
        long: time(eighth + long) - time(eighth),
        note,
        phrase: p,
        eighth,
      });
      eighth += long;
    }
  });
  for (const n of notes) n.k = n.eighth / eighth;
}
const end = time(128);
/** Three chords: the door, the walls, the roof. Between them a run that holds its breath. */
export const DOOR = end + 0.06;
export const SWELL = DOOR + 0.52;
export const RUN = Array.from({ length: 10 }, (_, i) => SWELL + 0.4 + i * 0.055);
export const BLOW = SWELL + 1.06;
/** The last kernel touches the pan, and the film is back at its first picture. */
export const TING = BLOW + 2.1;
export const SECONDS = Math.ceil((TING + 0.62) * 60) / 60;
export const FPS = 60;
export const phraseAt = (p) => notes.find((n) => n.phrase === p).at;

/** Half the width and depth of the room, wall height, height of the roof. */
export const ROOM = { x: 1.7, z: 1.6, wall: 2.6, top: 4.15, thick: 0.12 };
export const PAN = { x: -0.4, y: 0.93, z: -1.2, r: 0.15, high: 0.05 };
export const WINDOW = { x: -0.4, wide: 1.36, from: 1.02, to: 2.32 };
export const DOORWAY = { x: 1.02, wide: 0.78, to: 2.08 };
export const KERNEL = 0.011;

/** Things that stand in the room: [centre x, y, z, half x, y, z] */
export const FURNITURE = {
  counter: [0, 0.455, -1.3, 1.7, 0.455, 0.3],
  fridge: [1.33, 0.95, -1.26, 0.34, 0.95, 0.34],
  table: [0.95, 0.72, 0.35, 0.42, 0.025, 0.34],
};

export const smooth = (a, b, x) => {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
};

/** How many pieces a note pops, and how big (radius). One each at first; at the end the whole room pops. */
export function burst(n) {
  const within = (n.at - phraseAt(n.phrase)) / (time(32 * (n.phrase + 1)) - time(32 * n.phrase));
  const grow = (a, b) => a * (b / a) ** within;
  if (n.phrase === 0) return { count: 1, r: grow(0.021, 0.027) };
  if (n.phrase === 1) return { count: Math.round(grow(2, 8)), r: grow(0.029, 0.05) };
  if (n.phrase === 2) return { count: Math.round(grow(8, 21)), r: grow(0.054, 0.12) };
  return { count: Math.round(grow(22, 36)), r: grow(0.13, 0.185) };
}

/** The camera: [time, from x, y, z, look x, y, z, angle, lens opening]. One flight, no cut. */
const [px, py, pz] = [PAN.x, PAN.y, PAN.z];
export const FLIGHT = [
  [0, px, py + 0.17, pz + 0.2, px, py + 0.018, pz, 32, 0.006],
  [1.3, px, py + 0.2, pz + 0.24, px, py + 0.022, pz, 34, 0.006],
  [4, px, py + 0.42, pz + 0.5, px, py + 0.03, pz, 36, 0.007],
  [6.8, px, py + 0.55, pz + 0.8, px, py + 0.05, pz, 40, 0.008],
  [9.6, px, py + 0.68, pz + 1.5, px, py - 0.02, pz, 44, 0.008],
  [12.0, px, 1.66, 1.1, px, 1.0, pz, 50, 0.008],
  [13.2, px, 1.72, 2.35, px, 1.25, pz, 48, 0.008],
  [15.2, -0.25, 1.75, 5.6, -0.15, 1.75, 0, 44, 0.01],
  [17.6, 0, 1.7, 9.4, 0, 2.35, 0, 42, 0.012],
  [19.4, 0, 1.6, 11, 0, 2.75, 0, 42, 0.012],
  [BLOW, 0, 1.5, 11.6, 0, 3.1, 0, 43, 0.012],
  [BLOW + 0.75, 0, 1.9, 11.8, 0, 4.6, 0, 44, 0.012],
];
export function flight(t) {
  let i = 0;
  while (i < FLIGHT.length - 2 && t > FLIGHT[i + 1][0]) i++;
  const pick = (n) => FLIGHT[Math.min(FLIGHT.length - 1, Math.max(0, i + n))];
  const [a, b, c, d] = [pick(-1), pick(0), pick(1), pick(2)];
  const span = c[0] - b[0];
  const u = Math.min(1, Math.max(0, (t - b[0]) / span));
  return b.map((x, n) => {
    if (!n) return t;
    const m0 = i ? ((c[n] - a[n]) / (c[0] - a[0])) * span : 0;
    const m1 = i < FLIGHT.length - 2 ? ((d[n] - b[n]) / (d[0] - b[0])) * span : 0;
    return (
      (2 * u ** 3 - 3 * u * u + 1) * x +
      (u ** 3 - 2 * u * u + u) * m0 +
      (3 * u * u - 2 * u ** 3) * c[n] +
      (u ** 3 - u * u) * m1
    );
  });
}

/** The last kernel: falls from the sky into the pan, hops twice and lies where the first one lay. */
export const FALL = 1.35;
export function lastKernel(t) {
  const d = t - TING;
  if (d < -FALL) return null;
  if (d < 0) return PAN.y + KERNEL + 5.4 * d * d + 1.2 * -d;
  for (const [from, long, high] of [
    [0, 0.2, 0.05],
    [0.2, 0.12, 0.016],
    [0.32, 0.07, 0.004],
  ])
    if (d < from + long) {
      const u = (d - from) / long;
      return PAN.y + KERNEL + 4 * high * u * (1 - u);
    }
  return PAN.y + KERNEL;
}
