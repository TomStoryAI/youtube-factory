/** Sound of the duels, all computed. Every hit on the screen is a sound; the music only carries it. */

import { bell, midi, noise, RATE, shape } from '../race/sound.mjs';
import { DOWN } from './cups.mjs';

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
  ({ monsters, catdog, cats, planet, cups, floor })[film.id](film, put, side, over);
  for (const s of out) for (let i = 0; i < s.length; i++) s[i] = Math.tanh(s[i] * 1.1);
  return out;
}

/** A meow: a buzzing voice whose mouth opens and closes, while the pitch climbs and falls. */
const meow = (f, seconds) => {
  let phase = 0;
  const [low, high] = [
    [0, 0],
    [0, 0],
  ];
  return shape(seconds, (t) => {
    const k = t / seconds;
    phase += (f * (1 + 0.45 * Math.sin(Math.min(1, k * 1.25) * Math.PI) - 0.18 * k)) / RATE;
    const buzz = 2 * (phase % 1) - 1;
    const open = Math.sin(Math.min(1, k * 1.1) * Math.PI);
    let voice = 0;
    for (const [mem, hz, gain] of [
      [low, 480 + 700 * open, 1],
      [high, 2100 - 500 * open, 0.55],
    ]) {
      const w = 2 * Math.sin((Math.PI * hz) / RATE);
      mem[0] += w * mem[1];
      mem[1] += w * (buzz - mem[0] - 0.16 * mem[1]);
      voice += mem[1] * gain;
    }
    return voice * 0.32 * Math.min(1, t * 60) * Math.min(1, (seconds - t) * 14);
  });
};
const bark = shape(0.2, (t) => {
  const f = 420 * Math.exp(-t * 6) + 150;
  return (
    (Math.tanh(3 * Math.sin(TAU * f * t)) * 0.7 + noise() * 0.25) *
    Math.exp(-t * 15) *
    Math.min(1, t * 300)
  );
});
/** A round, growling bass note. */
const bass = (f, seconds) => {
  let lp = 0;
  return shape(seconds, (t) => {
    const saw = 2 * ((f * t) % 1) - 1 + (2 * ((f * 1.007 * t) % 1) - 1);
    lp += (saw - lp) * (0.05 + 0.2 * Math.exp(-t * 9));
    return lp * Math.min(1, t * 200) * Math.min(1, (seconds - t) * 40);
  });
};
const swoosh = shape(0.22, (t) => {
  const k = Math.sin((t / 0.22) * Math.PI);
  return noise() * k * k;
});

function cats(film, put, side, over) {
  const beat = 60 / 150;
  const [kick, hat, clap] = [drum(50, 0.35, 10), burst(0.05, 0.95, 70), burst(0.16, 0.5, 24)];
  const roots = [45, 45, 41, 43];
  // Every ten times as many cats bring the next voice into the band.
  const many = (t) => film.counts[Math.min(film.counts.length - 1, Math.floor(t * 10))];
  for (let n = 0; n * (beat / 2) < over - 0.05; n++) {
    const at = n * (beat / 2);
    const level = Math.log10(many(at));
    const root = roots[Math.floor(n / 16) % 4];
    if (n % 2 === 0) put(kick, at, 0.6);
    if (level > 0.6 && n % 2 === 1) put(hat, at, 0.28, 0.2);
    if (level > 1.2 && n % 4 === 2) put(clap, at, 0.4);
    if (level > 0.3) put(bass(midi(root - 12 + (n % 4 === 3 ? 12 : 0)), beat / 2), at, 0.2);
    if (level > 1.8)
      put(pluck(midi(root + 24 + PENTA[(n * 3) % 5]), 9), at, 0.12, n % 2 ? 0.4 : -0.4);
    if (level > 2.8)
      put(pluck(midi(root + 36 + PENTA[(n * 2) % 5]), 12), at, 0.1, n % 2 ? -0.5 : 0.5);
  }
  const voices = Array.from({ length: 15 }, (_, i) =>
    meow(midi(62 + PENTA[i % 5] + Math.floor(i / 5) * 12), 0.42 - i * 0.017),
  );
  let last = -1;
  film.events.forEach((e, i) => {
    if (e.kind !== 'wall') return;
    const crowded = Math.min(1, 14 / e.count);
    if (e.t - last < 0.05 * (1 - crowded)) return;
    last = e.t;
    const v = Math.min(14, Math.floor(Math.log2(e.count)) + (i % 3));
    put(voices[v], e.t, 0.2 + 0.36 * crowded, side(e.x));
  });
  put(drum(36, 2.2, 1.8), over, 1);
  put(shatter, over, 0.5);
  put(burst(1.3, 0.35, 3), over, 0.7);
  for (let i = 0; i < 16; i++)
    put(voices[(i * 7) % 15], over + 0.1 + i * 0.045, 0.2, ((i % 5) - 2) / 4);
  for (const at of [0.95, 1.2, 2.1, 2.35]) put(bark, over + at, 0.75);
  [0, 4, 7, 12].forEach((n, i) => {
    put(pluck(midi(69 + n), 3), over + 1.5 + i * 0.1, 0.3);
  });
}

function planet(film, put, side, over) {
  const beat = 60 / 140;
  const [deep, mid, dry] = [drum(46, 0.9, 5), drum(84, 0.5, 9), burst(0.07, 0.8, 50)];
  const line = [0, 0, 12, 0, 1, 0, 10, 8];
  const outs = film.events.filter((e) => e.kind === 'out').map((e) => e.t);
  for (let n = 0; n * (beat / 2) < over; n++) {
    const at = n * (beat / 2);
    const heat = outs.filter((o) => o < at).length;
    put(bass(midi(38 + line[n % 8] + (heat > 1 ? 2 : 0)), beat / 2), at, 0.26);
    if (n % 8 === 0 || n % 8 === 5 || (heat && n % 8 === 3)) put(deep, at, 0.75);
    if (n % 8 === 4) put(mid, at, 0.6);
    if (n % 2 || heat > 1) put(dry, at, 0.24, n % 4 === 1 ? 0.4 : -0.4);
    if (n % 16 === 0)
      for (const x of [0, 7, 12, 15])
        put(bass(midi(50 + x + (n % 64 > 31 ? 1 : 0)), beat * 5), at, 0.05, x / 30);
  }
  // Every element bites in its own voice.
  const voice = [0, 1, 2, 3].map((who) =>
    PENTA.map((p) => pluck(midi(62 + who * 7 + p), 16 + who * 3)),
  );
  let last = 0;
  film.events.forEach((e, i) => {
    if (e.kind === 'bite' && e.t - last > 0.045) {
      last = e.t;
      put(voice[e.who][i % 5], e.t, 0.11, side(e.x));
    }
    if (e.kind === 'surge') {
      put(burst(0.9, [0.12, 0.3, 0.5, 0.9][e.who], 4), e.t, 1, side(e.x));
      put(drum(60, 1.1, 4), e.t, 0.9);
    }
    if (e.kind === 'out') {
      put(shatter, e.t, 0.5);
      put(drum(34, 1.9, 2.2), e.t, 1);
    }
  });
  for (const o of outs)
    for (const k of [3, 2, 1]) put(pluck(midi(k === 1 ? 86 : 81), 12), o - k, 0.34);
  [0, 3, 7, 12, 15, 19].forEach((n, i) => {
    put(pluck(midi(62 + n), 2), over + 0.35 + i * 0.09, 0.32);
  });
  for (let n = 0; over + 0.9 + (n * beat) / 2 < film.seconds - 0.1; n++) {
    put(bass(midi(38 + line[n % 8]), beat / 2), over + 0.9 + (n * beat) / 2, 0.24);
    if (n % 2 === 0) put(deep, over + 0.9 + (n * beat) / 2, 0.55);
  }
}

function cups(film, put, side, over) {
  const [kick, hat] = [drum(52, 0.3, 11), burst(0.05, 0.95, 70)];
  const line = [0, 3, 5, 6, 5, 3, 0, -2];
  film.rounds.forEach((round, n) => {
    // The band plays as fast as the hands move and holds its breath at the question.
    const step = round.step / (n === 0 ? 2 : 1);
    let k = 0;
    for (let at = round.start; at < round.ask - 0.05; at += step, k++) {
      put(bass(midi(40 + n * 3 + line[k % 8]), step * 0.95), at, 0.3);
      if (k % 2 === 0) put(kick, at, 0.6);
      else put(hat, at, 0.3);
      if (n > 0) put(pluck(midi(64 + n * 3 + line[(k * 3) % 8]), 14), at, 0.12, k % 2 ? 0.5 : -0.5);
    }
    put(meow(520 + n * 60, 0.45), round.start + 0.15, 0.6);
    put(meow(640 + n * 60, 0.5), round.reveal + 0.1, 0.65);
    [0, 4, 7, 12].forEach((x, i) => {
      put(pluck(midi(67 + x + n * 2), 3), round.reveal + i * 0.06, 0.26);
    });
  });
  for (const e of film.events) {
    if (e.kind === 'swap') put(swoosh, e.t, 0.34, side(e.x));
    if (e.kind === 'down') put(drum(120, 0.2, 18), e.t + DOWN - 0.03, 0.6);
    if (e.kind === 'tick') {
      put(pluck(midi(76), 14), e.t, 0.42);
      put(drum(44, 0.6, 7), e.t, 0.6);
    }
  }
  for (let i = 0; over + i * 0.125 < film.seconds - 0.1; i++) {
    put(pluck(midi(64 + PENTA[i % 5] + (i % 10 > 4 ? 12 : 0)), 6), over + i * 0.125, 0.22);
    if (i % 2 === 0) put(kick, over + i * 0.125, 0.5);
    if (i % 4 === 1) put(meow(500 + (i % 7) * 60, 0.3), over + i * 0.125, 0.4, ((i % 3) - 1) / 2);
  }
}

function floor(film, put, side, over) {
  const [kick, hat, clap] = [drum(48, 0.35, 10), burst(0.05, 0.95, 70), burst(0.16, 0.5, 24)];
  const line = [0, 0, 7, 0, 3, 3, 10, 7];
  // One beat faster every few seconds, like the floor.
  let n = 0;
  for (let at = 0; at < film.seconds - 0.15; n++) {
    const step = at > over ? 0.2 : 0.25 - Math.min(0.09, at * 0.0045);
    const root = 40 + (Math.floor(n / 32) % 2 ? 3 : 0);
    put(bass(midi(root + line[n % 8]), step * 0.95), at, 0.3);
    if (n % 2 === 0) put(kick, at, 0.62);
    else put(hat, at, 0.28, 0.2);
    if (n % 8 === 4) put(clap, at, 0.42);
    if (n % 32 > 15 || at > 12)
      put(pluck(midi(root + 24 + PENTA[(n * 3) % 5]), 10), at, 0.13, n % 2 ? 0.5 : -0.5);
    at += step;
  }
  // Falling cats: the meow sinks into the deep.
  const cries = Array.from({ length: 8 }, (_, i) => {
    const voice = meow(560 + i * 70, 0.5);
    const deep = new Float32Array(Math.floor(voice.length * 1.5));
    for (let k = 0; k < deep.length; k++) {
      const from = k * (1 - (0.45 * k) / deep.length);
      deep[k] = (voice[Math.floor(from)] ?? 0) * (1 - k / deep.length);
    }
    return deep;
  });
  let last = -1;
  film.events.forEach((e, i) => {
    if (e.kind === 'crack') {
      put(burst(0.25, 0.4, 16), e.t, 0.42, side(e.x));
      put(drum(70, 0.3, 14), e.t, 0.4, side(e.x));
    }
    if (e.kind === 'fall' && e.t - last > 0.06) {
      last = e.t;
      put(cries[i % 8], e.t, 0.5, side(e.x));
    }
    if (e.kind === 'out') put(shatter, e.t, 0.45);
  });
  [0, 4, 7, 12, 16].forEach((x, i) => {
    put(pluck(midi(64 + x), 2.4), over + 0.3 + i * 0.09, 0.32);
  });
  put(meow(520, 0.7), over + 0.9, 0.8);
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
