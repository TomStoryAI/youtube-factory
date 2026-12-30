/** Tones only, no noise: a tune on wood that never stops, steps that are notes, rubber that says "mwip", a slide, a pop, jelly. */
import { hall } from '../domino/sound.mjs';
import { midi, RATE, shape } from '../race/sound.mjs';
import { FREE, SECONDS } from './model.mjs';
import { AGAIN, DOORSTEP, FILM, HOLES, PASSES } from './show.mjs';

const TAU = Math.PI * 2;
/** A soft wooden bar with a round body, the voice of the whole film: tune, steps and ring all play on it. */
export const kalimba = (note, long = 1.1) => {
  const f = midi(note);
  return shape(
    long,
    (t) =>
      (Math.sin(TAU * f * t) * Math.exp(-t * 4.6) +
        0.34 * Math.sin(TAU * f * 2 * t) * Math.exp(-t * 8) +
        0.09 * Math.sin(TAU * f * 5.4 * t) * Math.exp(-t * 34)) *
      (1 - Math.exp(-t * 420)),
  );
};
/** A round bass that is plucked with a thumb. */
export const thumb = (note) => {
  const f = midi(note);
  let p = 0;
  return shape(0.6, (t) => {
    p += (f * (1 + 0.5 * Math.exp(-t * 60))) / RATE;
    return (
      (Math.sin(TAU * p) + 0.3 * Math.sin(2 * TAU * p) * Math.exp(-t * 9)) *
      Math.exp(-t * 5.5) *
      (1 - Math.exp(-t * 300))
    );
  });
};
/** One heave: rubber that says "mwip" and ends a little higher than it began. No noise in it. */
export const mwip = (note, seconds = 0.24) => {
  const f = midi(note);
  let p = 0;
  let soft = 0;
  return shape(seconds, (t) => {
    const u = t / seconds;
    p += (f * 2 ** ((-3 + 5 * u ** 1.5) / 12) * (1 + 0.012 * Math.sin(TAU * 13 * t))) / RATE;
    const tone =
      Math.sin(TAU * p) + 0.42 * Math.sin(2 * TAU * p + 0.6) + 0.2 * Math.sin(3 * TAU * p);
    // The mouth opens: dull first, brighter towards the end.
    soft += (tone - soft) * (0.05 + 0.16 * u);
    return soft * Math.sin(Math.PI * u ** 0.75) ** 1.3;
  });
};
/** She slides through: one long whistle that goes up with her. */
export const slide = (note, seconds, up = 14) => {
  const f = midi(note);
  let p = 0;
  return shape(seconds, (t) => {
    const u = t / seconds;
    p += (f * 2 ** ((up * u ** 1.7) / 12) * (1 + 0.016 * Math.sin(TAU * 7.5 * t) * u)) / RATE;
    return (
      (Math.sin(TAU * p) + 0.22 * Math.sin(2 * TAU * p)) *
      Math.min(1, t * 14) *
      (0.45 + 0.55 * u) *
      Math.min(1, (seconds - t) * 40)
    );
  });
};
/** A finger in the cheek: pop. */
export const pop = (f = 420) => {
  let p = 0;
  return shape(0.13, (t) => {
    p += (f * (1 + 2.1 * (1 - Math.exp(-t * 70)))) / RATE;
    return Math.sin(TAU * p) * (1 - Math.exp(-t * 900)) * Math.exp(-t * 34);
  });
};
/** Jelly that calms down. */
export const jelly = (f = 98) => {
  let p = 0;
  return shape(0.95, (t) => {
    const swing = Math.sin(TAU * 5.6 * t);
    p += (f * (1 + 0.2 * swing * Math.exp(-t * 3))) / RATE;
    return (
      (Math.sin(TAU * p) + 0.4 * Math.sin(2 * TAU * p)) *
      (0.55 + 0.45 * swing) *
      Math.exp(-t * 3.6) *
      Math.min(1, t * 60)
    );
  });
};
export const STEP = 0.275;
/** Four bars that come round for ever; every smaller hole lifts them. Two voices and a thumb. */
const MELODY = [
  72, 0, 76, 79, 0, 76, 74, 0, 72, 0, 69, 72, 0, 74, 72, 0, 71, 0, 74, 79, 0, 74, 71, 0, 72, 76, 0,
  74, 72, 0, 67, 0,
];
const BASS = [48, 55, 45, 52, 43, 50, 48, 55];
const CHORD = [
  [64, 67],
  [60, 64],
  [62, 67],
  [64, 67],
];
const LADDER = [48, 50, 52, 55, 57, 60, 62, 64, 67];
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
  // While she is stuck the tune goes on tiptoe, and it only holds its breath for the long look in the open door.
  const stuck = (t) =>
    PASSES.some((p) => t >= p.stuck - 0.05 && t < p.pop + p.flow - 0.05) || t < 0.6 || t > 20;
  const breath = (t) => t >= 17.5 && t < 18.75;
  const lift = (t) => (t >= DOORSTEP ? 0 : [0, 2, 4, 5][HOLES.findLastIndex((h) => t >= h.from)]);
  for (let i = 0; i < Math.round(FILM / STEP); i++) {
    const t = i * STEP;
    if (breath(t)) continue;
    const up = lift(t);
    // The off beat comes a little late: it sways.
    const late = i % 2 ? 0.03 : 0;
    const note = MELODY[i % 32];
    if (note && !stuck(t)) put(kalimba(note + up), t + late, 0.2, i % 4 ? 0.18 : -0.18, 0.32);
    if (i % 2 === 0) put(thumb(BASS[(i / 2) % 8] + up), t, stuck(t) ? 0.2 : 0.26, 0, 0.08);
    if (i % 4 === 2)
      for (const [k, n] of CHORD[Math.floor(i / 8) % 4].entries())
        put(kalimba(n + up, 0.6), t + 0.012 * k, 0.085, k ? 0.3 : -0.3, 0.3);
  }
  /** Steps are notes too: two paws, two bars. */
  const steps = (from, to, gain, side) => {
    for (let k = 0, t = Math.ceil(from / (STEP / 2)) * (STEP / 2); t < to; k++, t += STEP / 2)
      put(
        kalimba([79, 84, 81, 86][k % 4] - 12 + lift(t), 0.22),
        t,
        gain,
        side + (k % 2 ? 0.12 : -0.12),
        0.2,
      );
  };
  PASSES.forEach((p, i) => {
    const side = i % 2 ? -0.12 : 0.05;
    const up = lift(p.stuck);
    // Her face: two or three small heaves, pop.
    const first = i ? p.start + 0.45 : 0.05;
    for (let k = 0, t = Math.ceil(first / STEP) * STEP; t < p.face - 0.12; k++, t += STEP)
      put(mwip(57 + 2 * k + up, 0.22), t, 0.3, side, 0.15);
    put(pop(400 + 30 * i), p.face, 0.5, side, 0.25);
    put(jelly(118), p.face + 0.05, 0.2, side, 0.1);
    // Her behind: every heave one step up the ladder, then she slides, then the cork.
    for (let k = 0, t = Math.ceil((p.stuck - 0.02) / STEP) * STEP; t < p.pop - 0.05; k++, t += STEP)
      put(mwip(LADDER[Math.min(8, k + i)] + up, 0.25), t, 0.36 + 0.03 * k, side, 0.15);
    put(slide(60 + up, p.flow, 12 + 2 * i), p.pop, 0.2, side, 0.25);
    put(pop(330 - 20 * i), p.pop + p.flow, 0.85, side, 0.35);
    put(jelly(98 - 6 * i), p.pop + p.flow + 0.03, 0.42 + 0.04 * i, side, 0.12);
    // The end of the tail.
    put(kalimba(84 + up, 0.35), p.clear - 0.05, 0.13, side, 0.4);
    const next = PASSES[i + 1]?.start ?? 17.15;
    steps(p.clear + 0.15, next, 0.075, i % 2 ? 0.25 : -0.1);
  });
  // The ring closes: four wooden notes down. Behind her back it opens again: four up.
  for (const h of HOLES.slice(1))
    for (let k = 0; k < 4; k++)
      put(kalimba([76, 72, 69, 64][k] + lift(h.from), 0.3), h.from + 0.085 * k, 0.15, -0.15, 0.3);
  for (let k = 0; k < 4; k++)
    put(kalimba([64, 67, 72, 76][k], 0.3), AGAIN - 0.65 + 0.12 * k, 0.12, -0.15, 0.3);
  // Three doubtful taps on the doorstep, a long look, two low notes: no.
  for (const [k, at] of [17.42, 17.6, 17.72].entries())
    put(kalimba(67 - 2 * k, 0.25), at, 0.24, 0.2, 0.3);
  put(kalimba(55, 0.7), 18.15, 0.3, 0, 0.35);
  put(kalimba(48, 1), 18.43, 0.36, 0, 0.35);
  steps(18.95, 19.7, 0.075, 0.15);
  for (const [k, t] of [20.075, 20.35, 20.625].entries())
    put(mwip(55 + 2 * k, 0.22), t, 0.22 + 0.03 * k, 0, 0.15);
  const wet = send.map(hall);
  return dry.map((side, s) => {
    // A cloth over everything: nothing sharp is left.
    let [a, b] = [0, 0];
    return side
      .map((x, i) => {
        a += (Math.tanh((x + wet[s][i] * 0.55) * 1.1) - a) * 0.42;
        b += (a - b) * 0.42;
        return b;
      })
      .slice(total);
  });
}

/** Only the first two seconds, for a clip from Wan: the pop comes when its face comes out. */
export function compose(free) {
  const total = Math.round(SECONDS * RATE);
  const [from, moved] = [score(), Math.round((free - FREE) * RATE)];
  return from.map((side) =>
    Float32Array.from({ length: total }, (_, i) => side[Math.max(0, i - moved)] ?? 0),
  );
}
