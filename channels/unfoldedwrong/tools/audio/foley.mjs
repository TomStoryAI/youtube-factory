/**
 * Sounds and music for the films without a voice, made from numbers: no recordings, no licences to clear.
 * Every sound is a function (seconds, seed) -> samples; a film picks them by name in content/films.json.
 */
export const RATE = 48000;
const TAU = Math.PI * 2;

export function randomOf(seed) {
  let s = (Math.imul(seed + 1, 48271) % 2147483647) + 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s / 2147483647) * 2 - 1;
  };
}

const make = (seconds, f) =>
  Float32Array.from({ length: Math.round(seconds * RATE) }, (_, i) => f(i / RATE, i));
const clamp = (x) => Math.min(1, Math.max(0, x));
const hz = (note) => 440 * 2 ** ((note - 69) / 12);

/** Soft start and end, so that nothing clicks. */
const env = (t, length, rise = 0.005, fall = 0.05) => clamp(t / rise) * clamp((length - t) / fall);

/** Two-pole filter whose frequency may change over time; kind: low, band or high. */
function filter(input, kind, frequency, q = 1) {
  const at = typeof frequency === 'function' ? frequency : () => frequency;
  let low = 0;
  let band = 0;
  return input.map((x, i) => {
    const f = 2 * Math.sin(Math.PI * Math.min(0.16, at(i / RATE) / RATE));
    low += f * band;
    const high = x - low - band / q;
    band += f * high;
    return kind === 'low' ? low : kind === 'band' ? band : high;
  });
}

const noise = (seconds, seed) => {
  const r = randomOf(seed);
  return make(seconds, () => r());
};

/** Adds sounds on top of each other: [sound, start, gain]. */
export function layer(seconds, parts) {
  const out = new Float32Array(Math.round(seconds * RATE));
  for (const [sound, start = 0, gain = 1] of parts) {
    const from = Math.round(start * RATE);
    for (let i = 0; i < sound.length && from + i < out.length; i++)
      out[from + i] += sound[i] * gain;
  }
  return out;
}

/** A tone whose pitch follows a function of time; shape gives the overtones. */
function tone(seconds, pitch, shape = [1], amp = (t) => env(t, seconds)) {
  let phase = 0;
  return make(seconds, (t) => {
    phase += pitch(t) / RATE;
    let v = 0;
    for (let k = 0; k < shape.length; k++) v += shape[k] * Math.sin(TAU * phase * (k + 1));
    return v * amp(t);
  });
}

const SAW = Array.from({ length: 14 }, (_, k) => 0.6 / (k + 1));
const HOLLOW = [1, 0, 0.33, 0, 0.2, 0, 0.1];

/** A voice of an animal: buzzing tone through two mouth filters that open and close. */
function voice(seconds, pitch, mouth, amp) {
  const raw = tone(seconds, pitch, SAW, () => 1);
  const a = filter(raw, 'band', (t) => mouth(t)[0], 5);
  const b = filter(raw, 'band', (t) => mouth(t)[1], 7);
  return a.map((x, i) => (x + 0.6 * b[i]) * amp(i / RATE));
}

const bell = (note, seconds, partials = [1, 2.76, 5.4, 8.9]) =>
  make(
    seconds,
    (t) =>
      partials.reduce(
        (sum, p, k) =>
          sum + (Math.sin(TAU * hz(note) * p * t) * Math.exp(-t * (3 + 4 * k))) / (k + 1.5),
        0,
      ) * env(t, seconds, 0.002),
  );

export function pluck(note, seconds, seed, damp = 0.994) {
  const size = Math.round(RATE / hz(note));
  const r = randomOf(seed);
  const string = Float32Array.from({ length: size }, () => r());
  for (let pass = 0; pass < 3; pass++)
    for (let i = 0; i < size; i++) string[i] = (string[i] + string[(i + 1) % size]) / 2;
  return make(seconds, (t, i) => {
    const at = i % size;
    const v = string[at] * (1 - t / seconds);
    string[at] = ((string[at] + string[(at + 1) % size]) / 2) * damp;
    return v;
  });
}

export const marimba = (note, seconds) =>
  make(
    seconds,
    (t) =>
      (Math.sin(TAU * hz(note) * t) * Math.exp(-t * 7) +
        0.35 * Math.sin(TAU * hz(note) * 3.95 * t) * Math.exp(-t * 26)) *
      env(t, seconds, 0.002),
  );

/** Short hollow reed, like someone on tiptoe. */
export const reed = (note, seconds) =>
  tone(
    seconds,
    () => hz(note),
    HOLLOW,
    (t) => env(t, seconds, 0.015, 0.06) * Math.exp(-t * 3) * 0.8,
  );

const thump = (seconds, from, to, decay) => {
  let phase = 0;
  return make(seconds, (t) => {
    phase += (to + (from - to) * Math.exp(-t * 28)) / RATE;
    return Math.sin(TAU * phase) * Math.exp(-t * decay) * env(t, seconds, 0.002);
  });
};
const many = (seconds, count, seed, one, spread = 0.03) => {
  const r = randomOf(seed);
  return layer(
    seconds,
    Array.from({ length: count }, (_, k) => [
      one(k),
      Math.max(0, ((k + 0.3) / count) * (seconds - 0.1) + r() * spread),
      0.75 + 0.25 * r(),
    ]),
  );
};
const swell =
  (seconds, peak = 0.5) =>
  (t) =>
    (t < seconds * peak ? t / (seconds * peak) : (seconds - t) / (seconds * (1 - peak))) ** 1.5;

export const SOUNDS = {
  // ------------------------------------------------ paper
  rustle: (s = 1.1, seed = 1) => {
    const r = randomOf(seed + 50);
    let grain = 0;
    const base = filter(noise(s, seed), 'band', (t) => 2600 + 1500 * Math.sin(t * 7 + seed), 0.8);
    return base.map((x, i) => {
      if (r() > 0.9985) grain = 0.6 + 0.4 * r();
      grain *= 0.9992;
      const t = i / RATE;
      return x * (0.25 + 1.4 * grain) * swell(s, 0.55)(t) ** 0.6 * env(t, s);
    });
  },
  flap: (s = 0.35, seed = 2) =>
    layer(s, [
      [thump(s, 190, 85, 16), 0, 0.9],
      [
        filter(noise(s, seed), 'low', (t) => 5000 * Math.exp(-t * 18) + 200).map(
          (x, i) => x * Math.exp((-i / RATE) * 22),
        ),
        0,
        0.7,
      ],
    ]),
  snip: (s = 0.22, seed = 3) =>
    many(
      s,
      2,
      seed,
      (k) =>
        filter(noise(0.06, seed + k), 'high', 4200).map((x, i) => x * Math.exp((-i / RATE) * 90)),
      0,
    ),
  page: (s = 0.5, seed = 4) =>
    filter(noise(s, seed), 'band', (t) => 1400 + 5200 * (t / s), 1.1).map(
      (x, i) => x * swell(s, 0.7)(i / RATE),
    ),
  // ------------------------------------------------ clay
  squish: (s = 0.35, seed = 5) => {
    const wet = filter(
      noise(s, seed),
      'band',
      (t) => 380 + 1500 * Math.abs(Math.sin(t * 24 + seed)) * (1 - t / s),
      3.5,
    );
    return layer(s, [
      [wet.map((x, i) => x * swell(s, 0.25)(i / RATE)), 0, 1],
      [thump(s, 170, 70, 13), 0, 0.5],
    ]);
  },
  splat: (s = 0.5, seed = 6) =>
    layer(s, [
      [thump(s, 240, 60, 12), 0, 1],
      [
        filter(noise(s, seed), 'low', (t) => 3200 * Math.exp(-t * 14) + 250, 2).map(
          (x, i) => x * Math.exp((-i / RATE) * 13),
        ),
        0,
        0.9,
      ],
      [SOUNDS.squish(0.3, seed + 1), 0.09, 0.4],
    ]),
  steps: (s = 1, seed = 7, rate = 6) =>
    many(
      s,
      Math.round(s * rate),
      seed,
      (k) =>
        layer(0.12, [
          [thump(0.12, 150 + 40 * (k % 2), 80, 34), 0, 0.8],
          [SOUNDS.squish(0.1, seed + k), 0, 0.3],
        ]),
      0.012,
    ),
  gallop: (s = 1.5, seed = 8) =>
    many(s, Math.round(s * 11), seed, (k) => thump(0.12, 210 - 30 * (k % 3), 90, 36), 0.02),
  munch: (s = 0.55, seed = 9) =>
    many(
      s,
      3,
      seed,
      (k) =>
        filter(noise(0.12, seed + k), 'band', 1500 + 500 * k, 1.4).map(
          (x, i) => x * Math.exp((-i / RATE) * 34),
        ),
      0.02,
    ),
  // ------------------------------------------------ cartoon
  pop: (s = 0.16) =>
    tone(
      s,
      (t) => 320 + 2600 * t,
      [1, 0.3],
      (t) => env(t, s, 0.003, 0.05) * Math.exp(-t * 12),
    ),
  pops: (s = 0.9, seed = 10) =>
    many(s, 12, seed, (k) =>
      tone(
        0.09,
        (t) => 420 + 70 * ((k * 5) % 7) + 3000 * t,
        [1, 0.3],
        (t) => env(t, 0.09, 0.002, 0.04) * 0.7,
      ),
    ),
  boing: (s = 0.8) =>
    tone(
      s,
      (t) =>
        170 + 90 * Math.exp(-t * 3) + 70 * Math.sin(TAU * (15 - 6 * t) * t) * Math.exp(-t * 3.4),
      [1, 0.5, 0.35, 0.2],
      (t) => env(t, s) * Math.exp(-t * 3.6),
    ),
  slideup: (s = 0.7) =>
    tone(
      s,
      (t) => 420 * 2 ** ((1.7 * t) / s) + 9 * Math.sin(TAU * 6 * t),
      [1, 0.08, 0.05],
      (t) => env(t, s, 0.03, 0.08) * 0.7,
    ),
  slidedown: (s = 0.9) =>
    tone(
      s,
      (t) => 1500 * 2 ** ((-1.9 * t) / s) + 9 * Math.sin(TAU * 6 * t),
      [1, 0.08, 0.05],
      (t) => env(t, s, 0.03, 0.1) * 0.7,
    ),
  whoosh: (s = 0.5, seed = 11) =>
    filter(noise(s, seed), 'band', (t) => 500 + 2600 * swell(s, 0.55)(t), 1.3).map(
      (x, i) => x * swell(s, 0.55)(i / RATE),
    ),
  thud: (s = 0.45) =>
    layer(s, [
      [thump(s, 200, 52, 10), 0, 1],
      [SOUNDS.flap(0.2, 12), 0, 0.35],
    ]),
  bonk: (s = 0.4) =>
    layer(s, [
      [bell(62, s, [1, 1.51, 2.4]), 0, 0.8],
      [thump(s, 260, 110, 18), 0, 0.8],
    ]),
  clang: (s = 1.1) =>
    layer(
      s,
      [0, 0.17, 0.29, 0.37, 0.43, 0.47].map((at, k) => [
        bell(79 + (k % 2), 0.7, [1, 1.47, 2.09, 2.56, 3.8]),
        at,
        0.9 * 0.68 ** k,
      ]),
    ),
  ding: (s = 1.1) => bell(88, s),
  tick: (s = 0.14) =>
    layer(s, [
      [bell(84, s, [1, 2.4]), 0, 0.7],
      [thump(s, 500, 300, 50), 0, 0.6],
    ]),
  shimmer: (s = 1.1) =>
    layer(
      s,
      [76, 80, 83, 88, 92, 95].map((n, k) => [bell(n, 0.7), k * 0.07, 0.45]),
    ),
  tada: (s = 1.1) =>
    layer(
      s,
      [
        [0, 0.1],
        [0.17, 0.9],
      ].flatMap(([at, d]) =>
        [60, 64, 67, 72].map((n) => [
          tone(
            d,
            () => hz(n),
            SAW.slice(0, 7),
            (t) => env(t, d, 0.02, 0.12),
          ),
          at,
          0.24,
        ]),
      ),
    ),
  hit: (s = 0.9, seed = 13) =>
    layer(
      s,
      [48, 60, 63, 67]
        .map((n, k) => [pluck(n, s, seed + k, 0.99), 0, 0.6])
        .concat([[thump(0.3, 160, 60, 14), 0, 0.6]]),
    ),
  uhoh: (s = 0.9) =>
    layer(s, [
      [reed(55, 0.3), 0, 1],
      [reed(51, 0.5), 0.34, 1],
    ]),
  creak: (s = 0.6, seed = 14) => {
    const r = randomOf(seed);
    let next = 0;
    let k = 0;
    const clicks = make(s, (t, i) => {
      if (i < next) return 0;
      next = i + RATE / (60 + 70 * (t / s)) + 60 * r();
      k = 1;
      return k;
    });
    return filter(clicks, 'band', (t) => 700 + 500 * (t / s), 9).map(
      (x, i) => x * 3 * env(i / RATE, s, 0.05, 0.1),
    );
  },
  knock: (s = 0.5, seed = 15) => many(s, 3, seed, () => thump(0.12, 420, 210, 40), 0),
  chatter: (s = 1.2, seed = 16) =>
    many(
      s,
      Math.round(s * 15),
      seed,
      (k) =>
        layer(0.05, [
          [bell(91 + (k % 3), 0.05, [1, 1.9]), 0, 0.5],
          [thump(0.05, 900, 600, 90), 0, 0.5],
        ]),
      0.012,
    ),
  drill: (s = 1.1) =>
    tone(
      s,
      (t) => 330 + 260 * clamp(t * 4) + 25 * Math.sin(TAU * 31 * t),
      SAW.slice(0, 8),
      (t) => env(t, s, 0.06, 0.12) * 0.4,
    ),
  squeak: (s = 0.22, seed = 17) =>
    tone(
      s,
      (t) => 1500 + 90 * (seed % 5) + 1100 * Math.sin((Math.PI * t) / s),
      [1, 0.25],
      (t) => env(t, s, 0.01, 0.05) * 0.6,
    ),
  wail: (s = 1.2) =>
    tone(
      s,
      (t) => 430 + 190 * Math.sin((Math.PI * t) / s) + 14 * Math.sin(TAU * 6.5 * t),
      [1, 0.12, 0.05],
      (t) => env(t, s, 0.15, 0.3) * 0.6,
    ),
  squeals: (s = 1.1, seed = 18) =>
    layer(
      s,
      Array.from({ length: 7 }, (_, k) => [
        tone(
          s - 0.25 - 0.08 * (k % 3),
          (t) =>
            620 +
            110 * k +
            320 * Math.min(1, t * 6) +
            35 * Math.sin(TAU * (7 + (k % 3)) * t + seed),
          [1, 0.3, 0.12],
          (t) => env(t, s - 0.25 - 0.08 * (k % 3), 0.04, 0.3) * 0.22,
        ),
        0.035 * k,
      ]),
    ),
  gasp: (s = 0.45, seed = 19) =>
    filter(noise(s, seed), 'band', (t) => 900 + 1700 * (t / s), 2.5).map(
      (x, i) => x * swell(s, 0.8)(i / RATE),
    ),
  sigh: (s = 0.7, seed = 20) =>
    filter(noise(s, seed), 'band', (t) => 1500 - 900 * (t / s), 2.2).map(
      (x, i) => x * swell(s, 0.2)(i / RATE) * 0.8,
    ),
  snore: (s = 1, seed = 21) =>
    layer(s, [
      [
        filter(noise(s * 0.55, seed), 'band', 330, 4).map(
          (x, i) =>
            x * (0.5 + 0.5 * Math.sin((TAU * 27 * i) / RATE)) * swell(s * 0.55, 0.6)(i / RATE),
        ),
        0,
        1.3,
      ],
      [
        tone(
          s * 0.35,
          (t) => 900 - 500 * t,
          [1],
          (t) => env(t, s * 0.35, 0.05, 0.1) * 0.25,
        ),
        s * 0.6,
      ],
    ]),
  drip: (s = 0.25) =>
    tone(
      s,
      (t) => 750 + 2300 * t,
      [1],
      (t) => env(t, s, 0.004, 0.1) * Math.exp(-t * 14),
    ),
  bubbles: (s = 1, seed = 22) =>
    many(s, Math.round(s * 9), seed, (k) =>
      tone(
        0.09,
        (t) => 420 + 90 * ((k * 3) % 7) + 3200 * t,
        [1],
        (t) => env(t, 0.09, 0.004, 0.05) * 0.8,
      ),
    ),
  splash: (s = 0.7, seed = 23) =>
    layer(s, [
      [
        filter(noise(s, seed), 'band', (t) => 2600 * Math.exp(-t * 3) + 500, 0.9).map(
          (x, i) => x * Math.exp((-i / RATE) * 6),
        ),
        0,
        1,
      ],
      [SOUNDS.bubbles(0.5, seed), 0.15, 0.4],
    ]),
  waves: (s = 2.4, seed = 24) =>
    filter(noise(s, seed), 'low', (t) => 500 + 1300 * swell(s, 0.45)(t), 0.8).map(
      (x, i) => x * swell(s, 0.45)(i / RATE) * 0.8,
    ),
  wind: (s = 1.6, seed = 25) =>
    filter(noise(s, seed), 'band', (t) => 480 + 260 * Math.sin(t * 3), 5).map(
      (x, i) => x * swell(s, 0.5)(i / RATE),
    ),
  hiss: (s = 0.8, seed = 26) =>
    filter(noise(s, seed), 'high', 4800).map((x, i) => x * env(i / RATE, s, 0.05, 0.25) * 0.7),
  purr: (s = 1.2, seed = 27) =>
    filter(noise(s, seed), 'low', 420, 2).map(
      (x, i) =>
        x * Math.max(0, Math.sin((TAU * 24 * i) / RATE)) ** 2 * env(i / RATE, s, 0.15, 0.25) * 2,
    ),
  // ------------------------------------------------ who is there
  growl: (s = 1.1, seed = 28) => {
    const r = randomOf(seed);
    let j = 0;
    return voice(
      s,
      () => {
        j = 0.995 * j + 0.05 * r();
        return 62 + 14 * j;
      },
      (t) => [260 + 180 * Math.sin((Math.PI * t) / s), 780],
      (t) => env(t, s, 0.12, 0.25) * (0.7 + 0.3 * Math.sin(TAU * 23 * t)),
    );
  },
  /** Many hard little feet: a giant spider. */
  skitter: (s = 1.2, seed = 34) =>
    layer(
      s,
      Array.from({ length: Math.floor((s - 0.1) * 17) }, (_, k) => [
        layer(0.09, [
          [thump(0.09, 520 + 160 * (k % 4), 230, 60), 0, 0.7],
          [
            filter(noise(0.05, seed + k), 'band', 2600 + 300 * (k % 3), 2).map(
              (x, i) => x * Math.exp((-90 * i) / RATE) * env(i / RATE, 0.05, 0.002, 0.02),
            ),
            0,
            0.8,
          ],
        ]),
        0.02 + k / 17 + 0.008 * (k % 2),
        k % 4 ? 0.65 : 1,
      ]),
    ),
  /** Fangs closing. */
  chomp: (s = 0.4, seed = 35) =>
    layer(s, [
      [thump(s, 330, 90, 22), 0, 1],
      [bell(74, 0.25, [1, 1.7, 2.9]), 0.012, 0.35],
      [
        filter(noise(0.12, seed), 'band', 1500, 1.5).map(
          (x, i) => x * Math.exp((-45 * i) / RATE) * env(i / RATE, 0.12, 0.003, 0.03),
        ),
        0,
        0.9,
      ],
    ]),
  /** A thread of silk shoots out and sticks. */
  silk: (s = 0.5, seed = 36) =>
    layer(s, [
      [
        filter(noise(0.26, seed), 'band', (t) => 900 + 9000 * t, 2.5).map(
          (x, i) => x * env(i / RATE, 0.26, 0.02, 0.05),
        ),
        0,
        1,
      ],
      [SOUNDS.splat(s - 0.22, seed + 1), 0.21, 0.9],
    ]),
  bark: (s = 0.55) =>
    layer(
      s,
      [0, 0.24].map((at) => [
        voice(
          0.17,
          (t) => 520 + 260 * Math.sin(t * 18),
          (t) => [700 + 2600 * t, 1900],
          (t) => env(t, 0.17, 0.01, 0.07),
        ),
        at,
        1,
      ]),
    ),
  meow: (s = 0.7) =>
    voice(
      s,
      (t) => 480 + 190 * Math.sin((Math.PI * t) / s) - 60 * t,
      (t) => [500 + 900 * Math.sin((Math.PI * t) / s), 2300 - 700 * (t / s)],
      (t) => env(t, s, 0.05, 0.2),
    ),
  hiccat: (s = 0.55, seed = 29) =>
    layer(s, [
      [SOUNDS.hiss(s, seed), 0, 0.7],
      [
        voice(
          s,
          (t) => 640 - 200 * t,
          () => [900, 2500],
          (t) => env(t, s, 0.02, 0.2),
        ),
        0,
        0.6,
      ],
    ]),
  gull: (s = 0.9) =>
    layer(
      s,
      [0, 0.3, 0.55].map((at, k) => [
        voice(
          0.27,
          (t) => 1050 - 60 * k + 420 * Math.sin(Math.min(1, t * 9) * 1.57) - 900 * t,
          () => [1500, 2900],
          (t) => env(t, 0.27, 0.02, 0.08),
        ),
        at,
        1 - 0.18 * k,
      ]),
    ),
  biggull: (s = 1) =>
    layer(
      s,
      [0, 0.42].map((at) => [
        voice(
          0.4,
          (t) => 520 + 190 * Math.sin(Math.min(1, t * 6) * 1.57) - 330 * t,
          () => [900, 1900],
          (t) => env(t, 0.4, 0.03, 0.1),
        ),
        at,
        1,
      ]),
    ),
  hugegull: (s = 1.3) =>
    voice(
      s,
      (t) => 210 + 70 * Math.sin(Math.min(1, t * 4) * 1.57) - 70 * t,
      () => [520, 1200],
      (t) => env(t, s, 0.05, 0.3),
    ),
  moo: (s = 1) =>
    voice(
      s,
      (t) => 135 + 35 * Math.sin((Math.PI * t) / s),
      (t) => [300 + 260 * (t / s), 850],
      (t) => env(t, s, 0.12, 0.25),
    ),
  mousey: (s = 0.5, seed = 30) => many(s, 3, seed, (k) => SOUNDS.squeak(0.13, k + seed), 0.01),
  train: (s = 1) =>
    layer(
      s,
      [0, 0.42].map((at, k) => [
        layer(
          0.55,
          [66, 70, 73, 78].map((n) => [
            tone(
              k ? 0.52 : 0.32,
              () => hz(n - 5),
              SAW.slice(0, 5),
              (t) => env(t, k ? 0.52 : 0.32, 0.03, 0.08),
            ),
            0,
            0.26,
          ]),
        ),
        at,
        1,
      ]),
    ),
  parachute: (s = 0.6, seed = 31) =>
    layer(s, [
      [SOUNDS.flap(0.4, seed), 0, 1],
      [SOUNDS.whoosh(0.5, seed), 0.02, 0.7],
    ]),
  coins: (s = 0.9, seed = 32) =>
    many(s, 9, seed, (k) => bell(93 + ((k * 5) % 9), 0.3, [1, 2.3, 3.9])),
  party: (s = 1.2, seed = 33) =>
    layer(s, [
      [SOUNDS.flap(0.3, seed), 0, 1],
      [SOUNDS.tada(1.1), 0.05, 0.9],
      [SOUNDS.squeals(1, seed), 0.1, 0.45],
      [SOUNDS.pops(0.8, seed), 0.15, 0.5],
    ]),
  blower: (s = 0.7) =>
    voice(
      s,
      (t) => 330 + 160 * clamp(t * 5) - 240 * Math.max(0, t - 0.45),
      () => [1100, 2400],
      (t) => env(t, s, 0.02, 0.1),
    ),
};

// ------------------------------------------------------------------ music
const INSTRUMENTS = {
  pluck: (note, s, seed) => pluck(note, s, seed),
  marimba: (note, s) => marimba(note, s),
  reed: (note, s) => reed(note, Math.min(s, 0.32)),
};

/**
 * A small tune that fits the film exactly and runs on over the loop: what rings at the end is heard at the start.
 * chords: roots with "m" for minor, one per bar; the melody walks over notes of the chord.
 */
export function music({
  seconds,
  bars,
  beats = 4,
  chords,
  instrument = 'pluck',
  key = 0,
  seed = 1,
  quiet = [],
}) {
  const r = randomOf(seed);
  const beat = seconds / bars / beats;
  const out = new Float32Array(Math.round(seconds * RATE));
  const add = (sound, at, gain) => {
    const from = Math.round(at * RATE);
    for (let i = 0; i < sound.length; i++) out[(from + i) % out.length] += sound[i] * gain;
  };
  const play = INSTRUMENTS[instrument];
  const pick = (n) => Math.min(n - 1, Math.floor(((r() + 1) / 2) * n));
  // Two short figures that come back make it a tune and not a row of accidents.
  const figures = [0, 1, 2].map(() =>
    Array.from({ length: beats * 2 }, (_, k) =>
      k === 0 || r() > (k % 2 ? 0.45 : -0.35) ? pick(4) : -1,
    ),
  );
  for (let bar = 0; bar < bars; bar++) {
    const name = chords[bar % chords.length];
    const minor = name.endsWith('m');
    const root = Number.parseInt(name, 10) + key;
    const notes = [0, minor ? 3 : 4, 7, 12];
    const start = bar * beats * beat;
    const still = quiet.some(([a, b]) => start + 0.01 >= a && start < b);
    add(play(root + 36, 0.9, seed + bar), start, still ? 0.45 : 0.8);
    if (still) continue;
    for (let k = 1; k < beats; k++)
      for (const n of [notes[1], notes[2]])
        add(play(root + n + 48, 0.3, seed + bar * 9 + k), start + k * beat, 0.24);
    const figure = figures[[0, 1, 0, 2][bar % 4]];
    figure.forEach((step, k) => {
      if (step >= 0)
        add(
          play(root + notes[step] + 60, 0.7, seed + bar * 31 + k),
          start + (k * beat) / 2,
          k % 2 ? 0.36 : 0.5,
        );
    });
  }
  // A pickup note leads from the last bar back into the first one, so the loop never falls silent.
  const first = Number.parseInt(chords[0], 10) + key;
  add(play(first + 7 + 60, 0.6, seed + 997), seconds - beat / 2, 0.42);
  return out;
}

// No sound may begin or end with a click: a few milliseconds of fade for all of them.
for (const [name, sound] of Object.entries(SOUNDS)) {
  SOUNDS[name] = (...how) => {
    const x = sound(...how);
    const edge = Math.round(0.004 * RATE);
    for (let i = 0; i < edge; i++) {
      x[i] *= i / edge;
      x[x.length - 1 - i] *= i / edge;
    }
    return x;
  };
}
