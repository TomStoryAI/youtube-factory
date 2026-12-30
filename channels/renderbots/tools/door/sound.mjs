/** Soft sounds only: felt paws, fur that is pressed through a ring, and a small tune on wood. */
import { hall } from '../domino/sound.mjs';
import { midi, noise, RATE, shape } from '../race/sound.mjs';
import { FREE, GONE, SECONDS } from './model.mjs';
import { AGAIN, DOORSTEP, FILM, HOLES, PASSES } from './show.mjs';

const TAU = Math.PI * 2;
/** A paw on boards: a cushion with a little wood under it. */
const pat = (f = 150) => {
  let low = 0;
  return shape(0.16, (t) => {
    low += (noise() - low) * 0.09;
    return (
      (Math.sin(TAU * f * t) * Math.exp(-t * 34) + 2.4 * low * Math.exp(-t * 40)) *
      (1 - Math.exp(-t * 500))
    );
  });
};
/** Fur through a ring: dull rubbing that gets a little higher the harder she pulls. */
const rub = (seconds, f = 150) => {
  let [a, b, p] = [0, 0, 0];
  return shape(seconds, (t) => {
    const u = t / seconds;
    a += (noise() - a) * 0.1;
    b += (a - b) * 0.1;
    p += (f * (1 + 0.35 * Math.sin(Math.PI * u) + 0.02 * Math.sin(t * 90))) / RATE;
    return (
      (2.6 * b + 0.16 * Math.sin(TAU * p) + 0.06 * Math.sin(TAU * 2 * p)) *
      Math.sin(Math.PI * u) ** 1.4
    );
  });
};
/** Something round leaves something tight. */
const plop = (f = 260) => {
  let p = 0;
  return shape(0.17, (t) => {
    p += (f * (1 + 1.1 * (t / 0.17) ** 1.6)) / RATE;
    return Math.sin(TAU * p) * Math.min(1, t * 350) * Math.exp(-t * 17);
  });
};
const bar = (note) => {
  const f = midi(note);
  return shape(
    0.7,
    (t) =>
      (Math.sin(TAU * f * t) * Math.exp(-t * 8) +
        0.12 * Math.sin(TAU * f * 3.9 * t) * Math.exp(-t * 30)) *
      (1 - Math.exp(-t * 700)),
  );
};
const TUNE = [60, 64, 67, 64, 69, 67, 64, 62];

/** `free`: when the face comes out; a clip from Wan has its own moment. */
export function compose(id, free = FREE) {
  const total = Math.round(SECONDS * RATE);
  const dry = [new Float32Array(total), new Float32Array(total)];
  const send = [new Float32Array(total), new Float32Array(total)];
  const put = (sample, at, gain, pan = 0, wet = 0.18) => {
    const from = Math.round(at * RATE);
    for (let i = Math.max(0, -from); i < sample.length && from + i < total; i++) {
      const l = sample[i] * gain * Math.min(1, 1 - pan);
      const r = sample[i] * gain * Math.min(1, 1 + pan);
      dry[0][from + i] += l;
      dry[1][from + i] += r;
      send[0][from + i] += r * wet;
      send[1][from + i] += l * wet;
    }
  };
  // In the second draft the tune starts with the face; before it only a paw can be heard.
  const from = { b: 0.825, d: 0.825, f: 0.825 }[id] ?? 0;
  TUNE.forEach((n, i) => {
    if (i * 0.275 >= from - 0.01) put(bar(n), i * 0.275, 0.24, i % 2 ? 0.2 : -0.2, 0.3);
  });
  for (const [i, n] of [45, 41].entries())
    if (i * 1.1 >= from - 0.3) put(bar(n), i * 1.1, 0.34, 0, 0.2);
  if (id === 'd' || id === 'f') {
    // She strains, dull and close; then the face is out.
    for (let i = 0; i < 4; i++)
      put(rub(0.24, 150 + 14 * i), ((0.17 * free) / FREE) * i, 0.4 + 0.08 * i, -0.05);
    put(plop(230), free - 0.03, 0.8, 0, 0.25);
    put(pat(110), free + 0.02, 0.5, 0);
  } else if (id === 'e') {
    for (let i = 0; i < 3; i++) put(pat(150 - 10 * (i % 2)), 0.02 + 0.2 * i, 0.45, -0.25);
    put(rub(0.3, 130), 0.05, 0.4, -0.1);
    put(rub(GONE[1] - GONE[0], 165), GONE[0], 0.6, -0.1);
    put(plop(230), GONE[1] - 0.06, 0.8, -0.1, 0.25);
    for (let i = 0; i < 5; i++)
      put(pat(135 - 8 * (i % 2)), GONE[1] + 0.12 + 0.2 * i, 0.32, 0.2, 0.3);
  } else if (id === 'b') {
    for (const [at, f] of [
      [0.04, 190],
      [0.17, 175],
      [0.3, 185],
    ])
      put(pat(f), at, 0.5, -0.1);
    put(rub(0.42, 170), 0.4, 0.5, -0.1);
    put(plop(250), 0.72, 0.62, -0.1, 0.25);
    put(rub(0.5, 140), 1.28, 0.42, -0.1);
    put(pat(150), 1.76, 0.6, -0.2);
    put(pat(140), 1.92, 0.6, -0.1);
  } else {
    for (let i = 0; i < 4; i++) {
      put(rub(0.42, 135 + 8 * (i % 2)), 0.05 + 0.55 * i, 0.42, -0.1);
      put(pat(150 - 10 * (i % 2)), 0.02 + 0.55 * i, 0.5, i % 2 ? -0.05 : -0.25);
    }
  }
  const wet = send.map(hall);
  return dry.map((side, s) => side.map((x, i) => Math.tanh((x + wet[s][i] * 0.6) * 0.7)));
}

/** The ring closes by one click. */
const click = (f = 900) =>
  shape(
    0.06,
    (t) =>
      (Math.sin(TAU * f * t) * Math.exp(-t * 90) +
        0.5 * Math.sin(TAU * f * 0.51 * t) * Math.exp(-t * 60)) *
      (1 - Math.exp(-t * 900)),
  );
/** The whole film. Everything is laid down twice and only the second round is kept, so the end rings into the start. */
export function score() {
  const total = Math.round(FILM * RATE);
  const dry = [new Float32Array(2 * total), new Float32Array(2 * total)];
  const send = [new Float32Array(2 * total), new Float32Array(2 * total)];
  const put = (sample, at, gain, pan = 0, wet = 0.18) => {
    for (const round of [0, total]) {
      const from = Math.round(at * RATE) + round;
      for (let i = Math.max(0, -from); i < sample.length && from + i < 2 * total; i++) {
        const l = sample[i] * gain * Math.min(1, 1 - pan);
        const r = sample[i] * gain * Math.min(1, 1 + pan);
        dry[0][from + i] += l;
        dry[1][from + i] += r;
        send[0][from + i] += r * wet;
        send[1][from + i] += l * wet;
      }
    }
  };
  // The tune holds its breath whenever she is stuck, and climbs with every smaller hole.
  const silent = [[-0.1, 0.8], ...PASSES.map((p) => [p.stuck - 0.05, p.pop + 0.05]), [17.3, 18.8]];
  const quiet = (t) => silent.some(([a, b]) => t >= a && t < b);
  const lift = (t) => (t >= DOORSTEP ? 0 : [0, 2, 4, 7][HOLES.findLastIndex((h) => t >= h.from)]);
  for (let i = 0; i * 0.275 < FILM - 0.1; i++) {
    const t = i * 0.275;
    if (quiet(t)) continue;
    put(bar(TUNE[i % 8] + lift(t)), t, 0.24, i % 2 ? 0.2 : -0.2, 0.3);
    if (i % 4 === 0) put(bar([45, 41, 48, 43][(i / 4) % 4] + lift(t)), t, 0.34, 0, 0.2);
  }
  PASSES.forEach((p, i) => {
    const side = i % 2 ? -0.15 : 0;
    // The face: dull and close, then it is out. Small holes sound higher.
    const first = i ? p.start + 0.4 : 0;
    const face = p.face - first;
    const pulls = Math.max(2, Math.round(face / 0.185));
    for (let k = 0; k < pulls; k++)
      put(rub(0.24, 150 + 14 * k), first + (0.92 * face * k) / pulls, 0.4 + 0.05 * k, side);
    put(plop(230 + 25 * i), p.face - 0.03, 0.8, side, 0.25);
    put(pat(110), p.face + 0.02, 0.5, side);
    // The behind: longer and longer pulls that climb, feet that slip, then the cork.
    const length = p.pop - p.stuck;
    const tugs = Math.round(length / 0.21);
    for (let k = 0; k < tugs; k++) {
      const at = p.stuck + (length * k) / tugs;
      put(rub(0.27, 118 + 10 * k + 8 * i), at, 0.42 + (0.3 * k) / tugs, side);
      put(pat(150 - 12 * (k % 2)), at + 0.05, 0.4, k % 2 ? 0.1 : -0.25);
    }
    put(plop(150 + 22 * i), p.pop - 0.02, 1.15, side, 0.35);
    put(pat(84), p.pop + 0.03, 0.9, side, 0.3);
    for (let k = 0; k < 5; k++)
      put(pat(140 - 8 * (k % 2)), p.pop + 0.24 + 0.15 * k, 0.36, i % 2 ? 0.25 : -0.1, 0.25);
    const next = PASSES[i + 1]?.start ?? 17.2;
    for (let t = p.clear + 0.1; t < next - 0.05; t += 0.17)
      put(pat(132 + 10 * Math.sin(t * 9)), t, 0.26, i % 2 ? 0.25 : -0.1, 0.25);
  });
  for (const h of HOLES.slice(1))
    for (let k = 0; k < 4; k++) put(click(620 + 70 * k), h.from + 0.09 * k, 0.3, -0.1, 0.25);
  // Three doubtful taps on the doorstep, a long look, one low note: no.
  for (const at of [17.42, 17.6, 17.72]) put(pat(170), at, 0.55, 0.25, 0.25);
  put(bar(48), 18.12, 0.4, 0, 0.35);
  put(bar(43), 18.32, 0.45, 0, 0.35);
  for (let t = 18.9; t < 19.75; t += 0.16) put(pat(135), t, 0.28, 0.15, 0.25);
  for (let k = 0; k < 4; k++) put(click(830 - 70 * k), AGAIN - 0.65 + 0.12 * k, 0.24, -0.1, 0.25);
  put(rub(0.4, 140), 20.0, 0.35, -0.05);
  put(rub(0.4, 150), 20.45, 0.4, -0.05);
  const wet = send.map(hall);
  return dry.map((side, s) =>
    side.map((x, i) => Math.tanh((x + wet[s][i] * 0.6) * 0.7)).slice(total),
  );
}
