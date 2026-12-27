/** Sound of the duels, all computed. Every hit on the screen is a sound; the music only carries it. */
import { bell, midi, noise, RATE, shape } from '../race/sound.mjs';

const TAU = Math.PI * 2;
const PENTA = [0, 2, 4, 7, 9];

const pluck = (f, decay = 7) =>
  shape(
    0.7,
    (t) =>
      (Math.sin(TAU * f * t) + 0.5 * Math.sin(TAU * 2 * f * t) + 0.25 * Math.sin(TAU * 3 * f * t)) *
      Math.exp(-t * decay) *
      Math.min(1, t * 600),
  );
/** A big skin drum: the pitch falls, the skin rattles a little. */
const drum = (f, seconds, decay) => {
  let low = 0;
  return shape(seconds, (t) => {
    low += (noise() - low) * 0.12;
    return (
      Math.sin(TAU * (f * t + 5 * (1 - Math.exp(-t * 26)))) * Math.exp(-t * decay) +
      low * Math.exp(-t * 40) * 1.4
    );
  });
};
const burst = (seconds, colour, decay) => {
  let a = 0;
  return shape(seconds, (t) => {
    a += (noise() - a) * colour;
    return a * Math.exp(-t * decay) * Math.min(1, t * 400);
  });
};
const shatter = shape(0.8, (t) =>
  [2100, 2950, 3730, 4610, 5900].reduce(
    (s, f, i) => s + (t > i * 0.035 ? Math.sin(TAU * f * t) * Math.exp(-(t - i * 0.035) * 13) : 0),
    0,
  ),
);
const ring = shape(0.6, (t) =>
  bell(
    [
      [1240, 0.5],
      [2790, 0.35],
      [4310, 0.25],
    ],
    9,
  )(t),
); // prettier-ignore
const hiss = shape(0.7, (t) => {
  const v = noise();
  return (
    v * Math.sin(Math.min(1, t * 3) * Math.PI) * Math.exp(-t * 5) * (0.6 + 0.4 * Math.sin(t * 90))
  );
});

export function compose(film) {
  const total = Math.ceil(film.seconds * RATE);
  const out = [new Float32Array(total), new Float32Array(total)];
  const put = (sample, at, gain, pan = 0) => {
    const from = Math.round(at * RATE);
    for (let i = Math.max(0, -from); i < sample.length && from + i < total; i++) {
      out[0][from + i] += sample[i] * gain * Math.min(1, 1 - pan);
      out[1][from + i] += sample[i] * gain * Math.min(1, 1 + pan);
    }
  };
  const side = (x) => Math.max(-0.6, Math.min(0.6, x / 700));
  const over = film.events.find((e) => e.kind === 'win').t;
  if (film.id === 'monsters') monsters(film, put, side, over);
  else catdog(film, put, side, over);
  for (const s of out) for (let i = 0; i < s.length; i++) s[i] = Math.tanh(s[i] * 1.1);
  return out;
}

function monsters(film, put, side, over) {
  const beat = 60 / 132;
  const [deep, mid, dry] = [drum(52, 0.9, 5), drum(88, 0.5, 9), drum(170, 0.22, 20)];
  // Old Greek mode on a lyre, faster drums with every fighter that falls.
  const mode = [0, 1, 3, 5, 7, 8, 10];
  const tune = [0, null, 4, 3, 1, null, 0, null, 2, null, 4, 5, 4, 3, 1, null];
  const deaths = film.events.filter((e) => e.kind === 'dead').map((e) => e.t);
  for (let n = 0; n * (beat / 2) < film.seconds - 0.2; n++) {
    const at = n * (beat / 2);
    const heat = deaths.filter((d) => d < at).length;
    if (n % 8 === 0 || n % 8 === 3) put(deep, at, 0.62);
    if (n % 8 === 6 || (heat > 0 && n % 8 === 5)) put(mid, at, 0.42, 0.2);
    if (heat > 0 ? n % 2 === 1 : n % 4 === 2) put(dry, at, 0.16 + heat * 0.04, -0.3);
    const note = tune[(n + Math.floor(n / 32) * 3) % 16];
    if (note !== null)
      put(pluck(midi(50 + mode[note] + (n % 32 > 15 ? 12 : 0)), 6), at, 0.13, n % 2 ? 0.35 : -0.35);
  }
  for (const e of film.events) {
    const pan = side(e.x);
    if (e.kind === 'wall') put(dry, e.t, 0.12, pan);
    if (e.kind === 'hit') {
      put(burst(0.12, 0.6, 38), e.t, 0.5, pan);
      if (e.by === 3) put(ring, e.t, 0.2, pan);
      if (e.by === 2) put(deep, e.t, 0.6, pan);
    }
    if (e.kind === 'stone') put(hiss, e.t, 0.22, pan);
    if (e.kind === 'split')
      put(
        shape(0.3, (t) => Math.sin(TAU * (220 + 900 * t) * t) * Math.exp(-t * 11)),
        e.t,
        0.3,
        pan,
      );
    if (e.kind === 'dead') {
      put(shatter, e.t, 0.42, pan);
      put(drum(38, 1.6, 2.6), e.t, 0.9);
    }
  }
  [0, 3, 7, 12].forEach((n, i) => {
    put(pluck(midi(62 + n), 2.2), over + 0.25 + i * 0.12, 0.34);
  });
  put(drum(44, 1.8, 2.2), over + 0.25, 0.8);
}

function catdog(film, put, side, over) {
  const breaks = film.events.filter((e) => e.kind === 'break').map((e) => e.t);
  const plucks = new Map();
  let step = 0;
  for (const e of film.events) {
    const pan = side(e.x);
    // Every ring lifts the whole scale, so the ear knows how close the end is.
    const level = breaks.filter((b) => b < e.t).length;
    if (e.kind === 'wall') {
      const degree = step++ % 8;
      const up = degree > 4 ? 8 - degree : degree;
      const n = 57 + level + PENTA[up] + (e.who ? 12 : 0);
      if (!plucks.has(n)) plucks.set(n, pluck(midi(n), 6));
      put(plucks.get(n), e.t, 0.3, pan);
    }
    if (e.kind === 'clash') put(burst(0.09, 0.8, 55), e.t, 0.3, pan);
    if (e.kind === 'break') {
      put(shatter, e.t, 0.3, pan);
      for (const n of [0, 4, 7]) put(pluck(midi(69 + level + n), 4), e.t, 0.15, pan);
    }
  }
  // A soft heartbeat under it that gets faster.
  for (
    let at = 0;
    at < film.seconds - 0.2;
    at += 0.62 - Math.min(0.3, breaks.filter((b) => b < at).length * 0.026)
  )
    put(drum(50, 0.4, 9), at, 0.4);
  [0, 4, 7, 12, 16].forEach((n, i) => {
    put(pluck(midi(69 + n), 2.4), over + 0.15 + i * 0.09, 0.26);
  });
  // The scale runs on over the end card, up into the first note of the next round.
  for (let i = 0; over + 0.8 + i * 0.17 < film.seconds - 0.1; i++)
    put(pluck(midi(69 + PENTA[i % 5] + (i % 10 > 4 ? 12 : 0)), 5), over + 0.8 + i * 0.17, 0.16);
}
