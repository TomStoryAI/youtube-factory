/** All sound of the film, computed: a ball that rolls lower and lower, and one hit for everything it eats. */
import { hall } from '../domino/sound.mjs';
import { midi, noise, RATE, shape } from '../race/sound.mjs';
import { partials, slide, thud, wind, wood } from '../table/sound.mjs';
import {
  BACK,
  CLEAR,
  clamp,
  crowd,
  GLOBE,
  meals,
  OH,
  orbit,
  R0,
  radius,
  rise,
  SECONDS,
  smooth,
  TAP,
  turned,
  WHUMP,
} from './model.mjs';

const TAU = Math.PI * 2;
let seed = 23;
const rand = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
const glass = (f, seconds, decay) =>
  partials(
    seconds,
    [
      [f, 0.6],
      [f * 2.76, 0.3, 1.7],
      [f * 5.4, 0.15, 2.6],
    ],
    decay,
  );
/** What each thing sounds like the moment it is eaten: [sample, loudness]. */
const VOICE = {
  mitten: () => [[thud(190, 0.12, 0.9), 0.4]],
  duck: () => [
    // Squeak.
    [slide(820, 1350, 0.09), 0.16],
    [slide(1300, 760, 0.11), 0.1],
    [thud(170, 0.13, 0.8), 0.4],
  ],
  gnome: () => [
    [glass(1250, 0.3, 16), 0.3],
    [thud(150, 0.16, 0.8), 0.42],
  ],
  sled: () => [
    [wood(420, 0.2), 0.42],
    [thud(125, 0.2, 0.8), 0.45],
  ],
  snowman: () => [
    [thud(105, 0.26, 1.6), 0.55],
    [slide(700, 1150, 0.12), 0.09],
  ],
  tree: () => [...[2093, 2637, 3136].map((f) => [glass(f, 0.5, 9), 0.1]), [thud(92, 0.3, 1), 0.55]],
  taxi: () => [
    [
      shape(
        0.2,
        (t) =>
          [392, 494].reduce((s, f) => s + Math.tanh(3 * Math.sin(TAU * f * t)), 0) *
          0.5 *
          Math.min(1, t * 200) *
          Math.min(1, (0.2 - t) * 50),
      ),
      0.13,
    ],
    [thud(80, 0.34, 1.2), 0.6],
    [
      partials(
        0.4,
        [
          [560, 0.5],
          [890, 0.4, 1.4],
          [1430, 0.3, 2],
        ],
        13,
      ),
      0.17,
    ],
  ],
  cabin: () => [
    [wood(210, 0.3), 0.45],
    [thud(70, 0.42, 1.3), 0.65],
  ],
  chalet: () => [
    [wood(165, 0.4), 0.42],
    [glass(1800, 0.3, 14), 0.1],
    [thud(61, 0.5, 1.4), 0.7],
  ],
  church: () => [
    // The bell rings one last time.
    [
      partials(
        2.2,
        [
          [294, 0.5],
          [588, 0.35, 1.4],
          [699, 0.3, 1.6],
          [881, 0.2, 2],
          [1180, 0.16, 2.6],
        ],
        1.7,
      ),
      0.34,
    ],
    [thud(52, 0.6, 1.4), 0.75],
  ],
};

/** only: 'hits' leaves out music, rolling and wind, so a test can look at the hits alone. */
export function compose(only) {
  const total = Math.round(SECONDS * RATE);
  const lane = () => [new Float32Array(total), new Float32Array(total)];
  const [dry, send, music, hits] = [lane(), lane(), lane(), lane()];
  const put = (sample, at, gain, pan = 0, wet = 0.12, to = dry) => {
    const from = Math.round(at * RATE);
    for (let i = 0; i < sample.length; i++) {
      // What rings on after the end belongs to the beginning: the film runs in a circle.
      const n = (((from + i) % total) + total) % total;
      const l = sample[i] * gain * Math.min(1, 1 - pan);
      const r = sample[i] * gain * Math.min(1, 1 + pan);
      to[0][n] += l;
      to[1][n] += r;
      if (to === hits && only) continue;
      send[0][n] += r * wet;
      send[1][n] += l * wet;
    }
  };

  // A paw on a tiny ball.
  put(thud(210, 0.1, 0.7), TAP, 0.42, 0, 0.08, hits);
  put(wood(900, 0.05), TAP, 0.1, 0, 0.08, hits);
  for (const m of meals)
    for (const [sample, gain] of VOICE[m.id]())
      put(sample, m.at, gain * (0.95 - 0.28 * smooth(3, 6, m.at)), 0.12, 0.16, hits);
  if (only === 'hits') return hits;

  // Everything else it picks up on the way: small things tick, trees crack, towers rumble.
  for (const o of crowd) {
    if (o.at === undefined || o.at < TAP || o.at > GLOBE) continue;
    const big = clamp(o.h / radius(o.at) / 1.6, 0.15, 1);
    const k = clamp(Math.log(o.h / 0.02) / 10);
    const pan = clamp(o.z / radius(o.at), -1, 1) * 0.35;
    if (o.kind === 'block')
      put(thud(105 - 45 * k + 12 * rand(), 0.4, 1.7), o.at, 0.17 * big, pan, 0.2);
    else put(wood(1500 - 1150 * k, 0.07 + 0.1 * k), o.at, 0.13 * big, pan, 0.12);
  }

  // It rolls: crunching snow that gets darker and heavier, one swell with every turn.
  const long = GLOBE - TAP + 0.25;
  let [a, b, c] = [0, 0, 0];
  put(
    shape(long, (t) => {
      const now = Math.min(GLOBE, TAP + t);
      const k = Math.log(radius(now) / R0) / Math.log(900 / R0);
      a += (noise() - a) * (0.42 * (1 - k) ** 2 + 0.022);
      b += (a - b) * (0.42 * (1 - k) ** 2 + 0.022);
      c += (b - c) * 0.0025;
      const turn = 0.72 + 0.28 * Math.sin(turned(now) * (k < 0.5 ? 2 : 1));
      const grain = 0.75 + 0.5 * Math.abs(noise()) * (1 - k);
      return (
        (b - c) * turn * grain * (0.5 + 4.2 * k) * Math.min(1, t * 3) * Math.min(1, (long - t) * 4)
      );
    }),
    TAP,
    0.5,
    0,
    0.1,
  );
  // Far away it only hums, and goes round us from right to left.
  const trip = BACK - GLOBE;
  let q = 0;
  for (const side of [-1, 1])
    put(
      shape(trip, (t) => {
        q += (62 + 26 * (t / trip)) / RATE;
        const x = Math.sin(orbit(GLOBE + t));
        return (
          Math.sin(TAU * q) *
          (0.5 + 0.5 * side * x) *
          Math.min(1, t * 5) *
          Math.min(1, (trip - t) * 8)
        );
      }),
      GLOBE,
      0.2,
      side,
      0.1,
    );

  // Behind the cat: first nothing, then the ground.
  const come = WHUMP - 0.13 - BACK;
  [a, b, c] = [0, 0, 0];
  put(
    shape(come, (t) => {
      const k = rise(BACK + t);
      a += (noise() - a) * (0.02 + 0.05 * k);
      b += (a - b) * (0.02 + 0.05 * k);
      c += (b - c) * 0.002;
      return (
        ((b - c) * 7 + 0.35 * Math.sin(TAU * (38 + 10 * k) * t)) *
        (0.12 + 0.88 * k) *
        Math.min(1, t * 3) *
        Math.min(1, (come - t) * 30)
      );
    }),
    BACK,
    0.55,
    0,
    0.12,
  );
  for (let t = BACK + 0.5; t < WHUMP - 0.2; t += 0.09 - 0.045 * rise(t))
    put(wood(700 + 1500 * rand(), 0.05), t + 0.02 * rand(), 0.1 * rise(t), rand() - 0.5, 0.1);
  // The cat is content.
  put(
    shape(OH - BACK - 0.15, (t) => {
      const beat = Math.max(0, Math.sin(TAU * 25 * t)) ** 2;
      return (
        (Math.sin(TAU * 74 * t) +
          0.7 * Math.sin(TAU * 149 * t) +
          0.45 * Math.sin(TAU * 223 * t) +
          noise() * 0.3) *
        beat *
        0.4 *
        Math.min(1, t * 5) *
        Math.min(1, (OH - BACK - 0.15 - t) * 14)
      );
    }),
    BACK + 0.05,
    0.4,
    0,
    0.05,
  );
  // "Mrrp?"
  let voice = 0;
  const mouth = [
    [0, 0],
    [0, 0],
  ];
  put(
    shape(0.3, (t) => {
      const u = t / 0.3;
      voice += (470 + 420 * u * u) / RATE;
      const buzz = 2 * (voice % 1) - 1;
      return (
        [
          [900 + 700 * u, 1],
          [2500, 0.5],
        ].reduce((s, [hz, g], j) => {
          const w = 2 * Math.sin((Math.PI * hz) / RATE);
          mouth[j][0] += w * mouth[j][1];
          mouth[j][1] += w * (buzz - mouth[j][0] - 0.18 * mouth[j][1]);
          return s + mouth[j][1] * g;
        }, 0) *
        0.3 *
        (0.65 + 0.35 * Math.sin(TAU * 27 * t)) *
        Math.sin(u * Math.PI) ** 0.6
      );
    }),
    OH,
    0.42,
    0,
    0.12,
  );

  // Whump: very big and very soft. Then powder.
  put(thud(44, 0.75, 0.9), WHUMP, 0.8, 0, 0.12, hits);
  put(
    wind(
      1.1,
      (u) => 0.13 * (1 - u) + 0.02,
      () => 0.004,
      (_u, t) => Math.exp(-t * 4.5) * Math.min(1, t * 200),
    ),
    WHUMP,
    1.1,
    0,
    0.2,
  );
  put(
    wind(
      0.9,
      () => 0.75,
      () => 0.3,
      (u) => Math.sin(u * Math.PI) ** 2,
    ),
    CLEAR,
    0.05,
    0.2,
    0.2,
  );

  // Music, 120 beats a minute. Everything is eaten on a beat; one player more every two seconds.
  const pluck = (m, seconds, bright) => {
    const f = midi(m);
    let low = 0;
    return shape(seconds, (t) => {
      const saw = 2 * ((f * t) % 1) - 1 + 0.6 * Math.sin(TAU * f * t);
      low += (saw - low) * (0.03 + bright * Math.exp(-t * 26));
      return low * Math.min(1, t * 900) * Math.exp(-t * 10) * Math.min(1, (seconds - t) * 50);
    });
  };
  const string = (m, seconds, bright) => {
    const f = midi(m);
    let [lp, lq] = [0, 0];
    return shape(seconds, (t) => {
      const saw = [1, 1.006, 0.994].reduce((s, d) => s + 2 * ((f * d * t) % 1) - 1, 0) / 3;
      lp += (saw - lp) * bright;
      lq += (lp - lq) * bright;
      return lq * Math.min(1, t * 90) * Math.exp(-t * 4) * Math.min(1, (seconds - t) * 40);
    });
  };
  const hat = () =>
    wind(
      0.05,
      () => 0.95,
      () => 0.3,
      (_u, t) => Math.exp(-t * 80),
    );
  // One bar of four beats each: D minor, Bb, G minor, A.
  const BASS = [38, 34, 31, 33];
  const TUNE = [
    [62, 65, 69, 65, 64, 65, 62, 57],
    [58, 62, 65, 70, 69, 65, 62, 58],
    [55, 58, 62, 67, 65, 62, 58, 55],
    [57, 61, 64, 69, 67, 64, 61, 57],
  ];
  // On tiptoe up to the tap, across the end of the loop.
  [62, 65, 64, 61].forEach((m, i) => {
    put(pluck(m + 12, 0.24, 0.35), SECONDS - 0.5 + i * 0.25, 0.42, 0.2, 0.15, music);
  });
  for (let s = 0; ; s++) {
    const at = 1 + s / 8;
    if (at > BACK - 0.05) break;
    // The band plays on round the world and stops when we are back with the cat.
    const far = Math.min(1, (at - 1) / (GLOBE - 1));
    const bar = Math.floor(s / 16) % 4;
    const quarter = (s >> 2) % 4;
    const eighth = (s >> 1) % 8;
    if (s % 8 === 0) put(pluck(BASS[bar] + 12, 0.4, 0.2), at, 0.62, -0.1, 0.1, music);
    if (s % 8 === 4) put(pluck(BASS[bar] + 19, 0.3, 0.2), at, 0.45, -0.1, 0.1, music);
    if (s % 2 === 0)
      put(pluck(TUNE[bar][eighth] + 12, 0.26, 0.4), at, 0.34 + 0.1 * far, 0.22, 0.2, music);
    if (far > 0.24 && s % 4 === 0) put(thud(56, 0.18, 0.2), at, 0.55 + 0.2 * far, 0, 0.02, music);
    if (far > 0.24 && s % 4 === 2) put(hat(), at, 0.32, 0.25, 0.05, music);
    if (far > 0.45)
      put(
        string(TUNE[bar][(s * 3) % 8] + 12, 0.2, 0.12 + 0.2 * far),
        at,
        0.3,
        s % 2 ? 0.4 : -0.4,
        0.2,
        music,
      );
    if (far > 0.7 && s % 2 === 0)
      put(string(TUNE[bar][eighth] + 24, 0.28, 0.3), at, 0.24, 0.3, 0.3, music);
    if (far > 0.6 && quarter === 0 && s % 4 === 0)
      put(string(BASS[bar], 0.5, 0.1), at, 0.7, 0, 0.1, music);
  }
  // Space: a held chord and four little stars.
  const pad = [50, 57, 62, 65, 69].map((m) => midi(m));
  put(
    shape(
      trip + 0.1,
      (t) =>
        pad.reduce(
          (s, f, i) => s + Math.sin(TAU * f * t + 0.7 * Math.sin(TAU * (0.4 + 0.1 * i) * t)),
          0,
        ) *
        0.13 *
        Math.min(1, t * 6) *
        Math.min(1, (trip + 0.1 - t) * 6),
    ),
    GLOBE,
    0.5,
    0,
    0.4,
    music,
  );
  [81, 77, 74, 69, 74].forEach((m, i) => {
    put(glass(midi(m), 0.6, 7), GLOBE + 0.2 + i * 0.5, 0.17, i % 2 ? 0.3 : -0.3, 0.35, music);
  });

  const wet = send.map(hall);
  return dry.map((side, s) =>
    side.map((x, i) => {
      const t = i / RATE;
      // The echo stops when the snow closes over everything.
      const gone = 1 - 0.9 * smooth(WHUMP + 0.02, WHUMP + 0.2, t);
      return Math.tanh((x + hits[s][i] + music[s][i] * 0.7 + wet[s][i] * gone) * 0.8);
    }),
  );
}
