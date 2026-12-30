/** The popcorn plays Grieg: every pop has a pitch. Starts almost silent, ends with the roof. Nothing here is shrill. */
import { hall } from '../domino/sound.mjs';
import { midi, noise, RATE, shape } from '../race/sound.mjs';
import { BLOW, DOOR, FALL, notes, RUN, SECONDS, SWELL, TING } from './model.mjs';

const TAU = Math.PI * 2;

/** A string plucked with a soft finger: the high parts die first. big: 0 a kernel, 1 a cushion. */
const pluck = (note, big) => {
  const f = midi(note);
  const slow = 9 - 4.5 * big;
  return shape(0.55 + 0.5 * big, (t) => {
    let s = 0;
    for (let n = 1; n <= 7; n++)
      if (f * n < 5200)
        s += (Math.sin(TAU * f * n * t) / n ** 1.35) * Math.exp(-t * slow * (1 + 0.75 * (n - 1)));
    return s * 0.6 * Math.min(1, t * 700);
  });
};
/** The pop itself: a short puff of air in a small hollow; big ones are lower and longer. */
const puff = (big) => {
  let a = 0;
  let b = 0;
  const f = 520 - 380 * big;
  const colour = 0.2 - 0.15 * big;
  // The crack at the front: bright for a kernel, gone after a few thousandths of a second.
  let c = 0;
  return shape(0.07 + 0.2 * big, (t) => {
    a += (noise() - a) * colour;
    b += (a - b) * colour;
    const hollow = Math.sin(TAU * (f * t + 1.6 * (1 - Math.exp(-t * 70))));
    c += (noise() - c) * (0.42 - 0.3 * big);
    const crack = c * 0.85 * Math.exp(-t * (420 - 260 * big));
    return (
      ((b * 2.6 + 0.62 * hollow) * Math.exp(-t * (62 - 44 * big)) + crack) * Math.min(1, t * 2600)
    );
  });
};
/** Something heavy sits down: the house. */
const thump = (long) =>
  shape(
    long,
    (t) => Math.sin(TAU * (47 * t + 2.8 * (1 - Math.exp(-t * 26)))) * Math.exp((-t * 5.5) / long),
  );
/** Low strings that hurry along. */
const bow = (note, seconds, bright) => {
  const f = midi(note);
  let lp = 0;
  let lq = 0;
  return shape(seconds, (t) => {
    const saw = [1, 1.005, 0.995].reduce((s, d) => s + 2 * ((f * d * t) % 1) - 1, 0) / 3;
    lp += (saw - lp) * bright;
    lq += (lp - lq) * bright;
    return lq * Math.min(1, t * 60) * Math.min(1, (seconds - t) * 25);
  });
};
const air = (seconds, colour, curve) => {
  let a = 0;
  let b = 0;
  return shape(seconds, (t) => {
    const u = t / seconds;
    a += (noise() - a) * colour(u);
    b += (a - b) * 0.02;
    return (a - b) * curve(u);
  });
};
/** A kernel in an iron pan: small, round and a little wooden. */
const tick = (f = 1180) =>
  shape(
    0.06,
    (t) =>
      (Math.sin(TAU * f * t) + 0.4 * Math.sin(TAU * f * 1.62 * t)) *
      Math.exp(-t * 95) *
      Math.min(1, t * 2500),
  );
const ting = (note) => {
  const f = midi(note);
  return shape(
    1.5,
    (t) =>
      (Math.sin(TAU * f * t) * Math.exp(-t * 3.6) +
        0.3 * Math.sin(TAU * f * 2.01 * t) * Math.exp(-t * 6) +
        0.1 * Math.sin(TAU * f * 3.9 * t) * Math.exp(-t * 14)) *
      Math.min(1, t * 900),
  );
};

export function compose() {
  const total = Math.round(SECONDS * RATE);
  const dry = [new Float32Array(total), new Float32Array(total)];
  const send = [new Float32Array(total), new Float32Array(total)];
  // What rings past the end rings on at the beginning: the film goes round.
  const put = (sample, at, gain, pan = 0, wet = 0.16) => {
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
  // The first kernel shivers in the pan; so does the last one, because it is the same.
  for (let i = 0; i < 6; i++)
    put(tick(1080 + 60 * (i % 3)), notes[0].at - 0.27 + i * 0.043, 0.025 + 0.008 * i, 0, 0.06);

  notes.forEach((n, i) => {
    const big = n.k ** 1.2;
    const loud = 0.2 + 0.33 * n.k ** 1.35;
    const pan = (i % 2 ? 1 : -1) * 0.14;
    put(pluck(n.note, big), n.at, loud, pan, 0.16 + 0.1 * n.k);
    // A little body an octave below, so that the first notes are not thin.
    if (n.phrase === 0) put(pluck(n.note - 12, 0.25), n.at, loud * 0.45, 0, 0.2);
    put(puff(big * 0.9), n.at, 0.27 + 0.24 * n.k, -pan, 0.05 + 0.12 * n.k);
    if (n.phrase > 0) put(pluck(n.note + 12, big * 0.6), n.at, loud * 0.4, -pan, 0.2);
    if (n.phrase > 1) put(pluck(n.note - 12, big), n.at, loud * 0.7, 0, 0.15);
    // More and more pops around the beat: a crowd, never exactly together.
    const crowd = [0, 2, 4, 6][n.phrase];
    for (let c = 0; c < crowd; c++)
      put(
        puff(big * (0.4 + 0.12 * c)),
        n.at + 0.012 + ((c * 0.618 + i * 0.37) % 1) * n.long * 0.7,
        0.05 + 0.06 * n.k,
        ((c * 0.7) % 1) - 0.4,
        0.16,
      );
  });
  // Under the tune walks the bass, one step on every beat.
  const beats = notes.filter((n) => n.eighth % 2 === 0);
  const time = (e) => {
    const after = notes.find((n) => n.eighth >= e) ?? notes.at(-1);
    return after.eighth === e ? after.at : undefined;
  };
  for (const n of beats) {
    const root = n.phrase === 2 ? 42 : 47;
    const step = (n.eighth / 2) % 2 ? root + (n.phrase === 2 ? 7 : -5) : root;
    put(pluck(step, 0.35 + 0.5 * n.k), n.at, 0.09 + 0.34 * n.k, 0, 0.12);
    if (n.phrase > 1)
      put(bow(step + 12, n.long * 1.8, 0.05 + 0.06 * n.k), n.at, 0.12 * n.k, 0, 0.3);
    if (n.phrase === 3 && n.eighth % 4 === 0) put(thump(0.4), n.at, 0.3 + 0.12 * n.k, 0, 0.1);
  }
  for (let e = 65; e < 128; e += 2) {
    const at = time(e);
    if (at === undefined) continue;
    const chord = e < 96 ? [61, 64] : [62, 66];
    for (const c of chord) put(pluck(c, 0.4), at, 0.05 + 0.09 * (e / 128), 0.2, 0.2);
  }

  // Door, walls, and a run that holds its breath.
  const chord = (list, at, gain, long) =>
    list.forEach((note, j) => {
      put(pluck(note, 1), at + j * 0.004, gain, ((j % 3) - 1) * 0.2, 0.32);
      put(bow(note, long, 0.09), at, gain * 0.32, ((j % 3) - 1) * -0.2, 0.35);
    });
  chord([42, 54, 58, 61, 64, 70, 73], DOOR, 0.21, 0.34);
  chord([42, 54, 61, 64, 66, 70, 76], SWELL, 0.24, 0.34);
  for (const at of [DOOR, SWELL]) {
    put(thump(0.55), at, 0.5, 0, 0.12);
    for (let c = 0; c < 9; c++)
      put(puff(0.5 + 0.05 * c), at + 0.01 + c * 0.023, 0.16, (c % 3) * 0.3 - 0.3, 0.2);
  }
  RUN.forEach((at, i) => {
    put(pluck(i % 2 ? 66 : 65, 0.3), at, 0.16 + 0.03 * i, 0, 0.15);
    put(pluck(i % 2 ? 54 : 53, 0.5), at, 0.14 + 0.03 * i, 0, 0.15);
    put(puff(0.6), at, 0.12 + 0.02 * i, i % 2 ? 0.2 : -0.2, 0.1);
  });
  // The roof.
  chord([35, 47, 54, 59, 62, 66, 71, 74], BLOW, 0.27, 0.9);
  put(thump(1.3), BLOW, 0.85, 0, 0.2);
  put(
    air(
      1.5,
      (u) => 0.11 * (1 - u) + 0.02,
      (u) => Math.exp(-u * 4.2) * Math.min(1, u * 40),
    ),
    BLOW,
    1.5,
    0,
    0.35,
  );
  for (let c = 0; c < 26; c++)
    put(
      puff(0.35 + 0.5 * ((c * 0.618) % 1)),
      BLOW + 0.05 + (c / 26) ** 1.5 * 1.5,
      0.2 * (1 - c / 30),
      ((c * 0.38) % 1) - 0.5,
      0.3,
    );
  // One kernel comes back.
  put(
    air(
      FALL,
      (u) => 0.02 + 0.09 * u,
      (u) => u ** 2.2 * Math.min(1, (1 - u) * 9),
    ),
    TING - FALL,
    0.75,
    0,
    0.2,
  );
  put(ting(83), TING, 0.17, 0, 0.35);
  put(ting(71), TING, 0.1, 0, 0.3);
  put(ting(78), TING + 0.2, 0.06, 0.1, 0.3);
  put(ting(83), TING + 0.32, 0.04, -0.1, 0.3);

  const wet = send.map(hall);
  return dry.map((side, s) => side.map((x, i) => Math.tanh((x + wet[s][i] * 0.7) * 0.8)));
}
