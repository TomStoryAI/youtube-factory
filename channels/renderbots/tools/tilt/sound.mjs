/**
 * The Blue Danube (Johann Strauss, 1866) from a music box that turns with the room, and every real knock of the physics as a soft
 * wooden or glassy note of the same key.
 */
import { hall } from '../domino/sound.mjs';
import { midi, noise, RATE, shape } from '../race/sound.mjs';
import { BEATS, NUDGE, REST, REWIND, SECONDS, STOP, when } from './model.mjs';

const TAU = Math.PI * 2;
/** Twelve beats each: four notes up, a long one, then two answers of two. [melody, answer, answer, bass, chord] */
const LINES = [
  [[62, 62, 66, 69, 69], 81, 78, 50, [57, 66]],
  [[62, 62, 66, 69, 69], 81, 79, 50, [57, 66]],
  [[61, 61, 64, 71, 71], 83, 79, 45, [55, 64]],
  [[61, 61, 64, 71, 71], 83, 78, 45, [55, 64]],
  [[62, 62, 66, 69, 74], 86, 81, 50, [57, 66]],
  [[62, 62, 66, 69, 74], 86, 83, 50, [57, 66]],
  [[64, 64, 67, 71, 71], 83, 79, 43, [55, 64]],
];
/** Notes of the key that go with every chord of it. */
const KEY = [0, 2, 4, 7, 9];
const inKey = (step) => 62 + 12 * Math.floor(step / 5) + KEY[((step % 5) + 5) % 5];

/** A tongue of a music box: soft at the start, hardly any overtones. */
const box = (note, seconds, gain = 1) => {
  const f = midi(note);
  return shape(
    seconds,
    (t) =>
      gain *
      (Math.sin(TAU * f * t) * Math.exp((-t * 4) / seconds) +
        0.2 * Math.sin(TAU * f * 2 * t) * Math.exp((-t * 8) / seconds) +
        0.07 * Math.sin(TAU * f * 4.07 * t) * Math.exp((-t * 24) / seconds)) *
      (1 - Math.exp(-t * 700)) *
      Math.min(1, (seconds - t) * 14),
  );
};
/** A stick on a wooden bar; `dark` 0 to 1. */
const bar = (note, dark) => {
  const f = midi(note);
  let low = 0;
  return shape(0.16 + 0.3 * dark, (t) => {
    low += (noise() - low) * (0.28 - 0.22 * dark);
    return (
      (Math.sin(TAU * f * t) * Math.exp(-t * (26 - 14 * dark)) +
        0.25 * Math.sin(TAU * f * 3.93 * t) * Math.exp(-t * 60) +
        0.7 * low * Math.exp(-t * (120 - 60 * dark))) *
      (1 - Math.exp(-t * 1400))
    );
  });
};
const glass = (note) => {
  const f = midi(note);
  return shape(
    0.22,
    (t) =>
      (Math.sin(TAU * f * t) + 0.18 * Math.sin(TAU * f * 2.76 * t) * Math.exp(-t * 30)) *
      Math.exp(-t * 24) *
      (1 - Math.exp(-t * 900)),
  );
};
/** A cushion that lands. */
const flump = (f) => {
  let [a, b] = [0, 0];
  return shape(0.4, (t) => {
    a += (noise() - a) * 0.07;
    b += (a - b) * 0.1;
    return (
      (Math.sin(TAU * (f * t + 0.8 * (1 - Math.exp(-t * 30)))) * Math.exp(-t * 13) +
        4 * b * Math.exp(-t * 15)) *
      (1 - Math.exp(-t * 250))
    );
  });
};
/** A rubber duck, from far away and not squeezed very hard. */
const quack = (f) => {
  let p = 0;
  return shape(0.13, (t) => {
    p += (f * (1 + 0.25 * Math.sin((t / 0.13) * Math.PI))) / RATE;
    return (
      (Math.sin(TAU * p) + 0.35 * Math.sin(TAU * 2 * p)) * Math.sin((t / 0.13) * Math.PI) ** 1.5
    );
  });
};
const bubble = (f, seconds = 0.1, bend = 0.8) => {
  let p = 0;
  return shape(seconds, (t) => {
    p += (f * (1 + bend * (t / seconds) ** 2)) / RATE;
    return Math.sin(TAU * p) * Math.min(1, t * 500) * Math.exp((-t * 5) / seconds);
  });
};
const air = (seconds, colour, curve) => {
  let [a, b] = [0, 0];
  return shape(seconds, (t) => {
    const u = t / seconds;
    a += (noise() - a) * colour(u);
    b += (a - b) * 0.01;
    return (a - b) * curve(u);
  });
};

/** Of many knocks at once one hears the hardest: at most `most` in every `slot` seconds. */
export function chosen(hits, slot = 0.075, most = 2) {
  // While the room spins like a dryer two at once are mud.
  const room = (t) => (t > 9.5 && t < STOP - 1 ? { slot: slot * 2, most: 1 } : { slot, most });
  const slots = new Map();
  for (const h of hits) {
    const k = `${room(h[0]).slot}/${Math.floor(h[0] / room(h[0]).slot)}`;
    if (!slots.has(k)) slots.set(k, []);
    slots.get(k).push(h);
  }
  // Heavy things count more than marbles, and nobody knocks twice in one slot.
  const weight = ([, id, hard]) =>
    hard * (/^(piano|sofa|table|chair)/.test(id) ? 3 : /^marble/.test(id) ? 0.5 : 1);
  return [...slots.values()].flatMap((list) => {
    const kinds = new Set();
    return list
      .sort((a, b) => weight(b) - weight(a))
      .filter(([, id]) => {
        const kind = id.replace(/\d+/, '');
        return !kinds.has(kind) && kinds.add(kind);
      })
      .slice(0, room(list[0][0]).most);
  });
}

export function compose(hits) {
  const total = Math.round(SECONDS * RATE);
  const dry = [new Float32Array(total), new Float32Array(total)];
  const send = [new Float32Array(total), new Float32Array(total)];
  // What rings past the end rings on at the beginning: the film goes round.
  const put = (sample, at, gain, pan = 0, wet = 0.2) => {
    const from = Math.round(at * RATE);
    for (let i = 0; i < sample.length; i++) {
      const n = (((from + i) % total) + total) % total;
      const l = sample[i] * gain * Math.min(1, 1 - pan);
      const r = sample[i] * gain * Math.min(1, 1 + pan);
      dry[0][n] += l;
      dry[1][n] += r;
      send[0][n] += r * wet;
      send[1][n] += l * wet;
    }
  };

  // The waltz.
  for (let n = 0; n < BEATS; n++) {
    const line = LINES[Math.floor(n / 12) % LINES.length];
    const k = n % 12;
    const at = when(n);
    const next = (when(n + 1) ?? at + 0.6) - at;
    const [tune, one, two, bass, chord] = line;
    const play = (note, long, gain, pan) =>
      put(box(note, Math.min(2.2, 0.5 + next * long)), at, gain, pan, 0.3);
    if (k < 5) {
      play(tune[k], k === 4 ? 4 : 2, 0.3, -0.08);
      play(tune[k] + 12, k === 4 ? 3 : 1.5, 0.09, 0.08);
    }
    if (k === 6 || k === 7) play(one, 1, 0.12, 0.3);
    if (k === 6 || k === 7) play(one - 12, 1, 0.13, 0.3);
    if (k === 9 || k === 10) play(two, 1, 0.12, 0.3);
    if (k === 9 || k === 10) play(two - 12, 1, 0.13, 0.3);
    // Hum on one, ta on two and three.
    if (k % 3 === 1) play(bass, 2.4, 0.3, 0);
    else if (k) for (const c of chord) play(c, 0.8, 0.07, -0.25);
  }

  // Every knock that one can hear.
  chosen(hits.filter(([t]) => t < REST)).forEach(([t, id, hard, x], n) => {
    const loud = Math.min(1, 0.22 + 0.24 * Math.log(1 + hard));
    const pan = 0.45 * x;
    const kind = id.replace(/\d+/, '');
    const i = Number(/\d+/.exec(id)?.[0] ?? 0);
    if (kind === 'marble') put(glass(inKey(5 + (i % 6))), t, 0.1 * loud, pan, 0.35);
    else if (kind === 'block') put(bar(inKey(3 + i), 0.15), t, 0.5 * loud, pan, 0.15);
    else if (kind === 'book') put(bar(inKey(-3 - i), 0.5), t, 0.42 * loud, pan, 0.12);
    else if (kind === 'sofa' || kind === 'cushion')
      put(flump(kind === 'sofa' ? 62 : 110), t, (kind === 'sofa' ? 0.85 : 0.36) * loud, pan, 0.1);
    else if (kind === 'ball') put(flump(165), t, 0.5 * loud, pan, 0.12);
    else if (kind === 'duck') put(quack(430 + 40 * (n % 3)), t, 0.15 * loud, pan, 0.25);
    else if (kind === 'piano') {
      put(flump(48), t, 0.9 * loud, pan, 0.15);
      // Its own strings answer, softly and in tune.
      if (hard > 1.2)
        for (const [j, s] of [38, 50, 57, 62, 66].entries())
          put(box(s, 1.5), t + 0.012 * j, 0.2 * loud, pan, 0.45);
    } else
      put(
        bar(inKey({ table: -7, chair: -4, lamp: 1, bowl: 0, plant: -5 }[kind]), 0.8),
        t,
        0.6 * loud,
        pan,
        0.15,
      );
  });

  // The room itself: a warm hum of air that grows with the speed.
  put(
    air(
      STOP - 7,
      () => 0.03,
      (u) => Math.sin(Math.PI * u ** 1.4) ** 2,
    ),
    7,
    0.9,
    0,
    0.1,
  );

  // Her own sofa. Silence. Two lids.
  put(bar(50, 0.9), NUDGE + 0.02, 0.55, 0, 0.35);
  put(bubble(240, 0.16, 0.5), NUDGE + 0.15, 0.3, 0, 0.3);
  put(bubble(170, 0.2, -0.3), NUDGE + 0.65, 0.26, 0, 0.3);
  // Everything back: the notes climb the key and end where the waltz begins.
  put(
    air(
      REWIND,
      (u) => 0.02 + 0.09 * Math.sin(Math.PI * u),
      (u) => Math.sin(Math.PI * u) ** 2,
    ),
    REST,
    1.1,
    0,
    0.3,
  );
  const climb = 26;
  for (let n = 0; n < climb; n++) {
    const u = n / climb;
    put(
      box(inKey(-5 + Math.round(17 * Math.sin((u * Math.PI) / 1.6))), 0.7),
      REST + 0.12 + (REWIND - 0.3) * u,
      0.12,
      0.4 * Math.sin(n),
      0.4,
    );
  }
  const wet = send.map(hall);
  return dry.map((side, s) => side.map((x, i) => Math.tanh((x + wet[s][i] * 0.7) * 0.9)));
}
