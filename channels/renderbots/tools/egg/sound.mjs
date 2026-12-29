/** All sound of the film: every blow the test recorded, a cat, and music that climbs one step with every round. */
import { hall } from '../domino/sound.mjs';
import { midi, RATE, shape } from '../race/sound.mjs';
import { partials, slide, thud, wind, wood } from '../table/sound.mjs';
import {
  AGAIN,
  AIS,
  BARE,
  BUILD,
  clamp,
  END,
  LATER,
  NEW,
  noises,
  PIANO,
  PUSH,
  ROUNDS,
  SAFE,
  SECONDS,
  TAXI,
} from './model.mjs';

const TAU = Math.PI * 2;
let seed = 23;
const rand = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
const puff = (seconds, bright) =>
  wind(
    seconds,
    () => bright,
    () => 0.02,
    (u) => (1 - u) ** 3,
  );

/** What a thing sounds like when it lands: [sample, how loud]. */
const LANDS = {
  yarn: () => [
    [thud(150, 0.12, 0.5), 0.3],
    [puff(0.1, 0.3), 0.3],
  ],
  mug: () => [
    [
      partials(
        0.3,
        [
          [1180, 0.5],
          [2650, 0.35, 1.5],
          [4300, 0.2, 2.2],
        ],
        20,
      ),
      0.3,
    ],
    [thud(170, 0.12, 0.7), 0.35],
  ],
  cactus: () => [
    [wood(260, 0.16), 0.3],
    [thud(125, 0.18, 1), 0.45],
  ],
  melon: () => [
    [thud(98, 0.24, 0.8), 0.65],
    [wood(150, 0.18), 0.28],
  ],
  tv: () => [
    [wood(185, 0.24), 0.3],
    [thud(80, 0.3, 1.3), 0.65],
    [
      partials(
        0.25,
        [
          [2900, 0.4],
          [4700, 0.3, 1.5],
        ],
        16,
      ),
      0.09,
    ],
  ],
  anvil: () => [
    [
      partials(
        1.1,
        [
          [742, 0.5],
          [1630, 0.45, 1.3],
          [2710, 0.3, 1.7],
          [4090, 0.2, 2.4],
        ],
        4.6,
      ),
      0.24,
    ],
    [thud(70, 0.34, 1), 0.65],
  ],
  washer: () => [
    [
      partials(
        0.7,
        [
          [118, 0.7],
          [187, 0.5, 1.2],
          [411, 0.35, 1.6],
          [927, 0.2, 2.4],
        ],
        7,
      ),
      0.42,
    ],
    [thud(55, 0.5, 1.4), 0.75],
  ],
  piano: () => [
    [
      // Every string at once.
      partials(
        2.2,
        [41, 44, 48, 51, 54, 57, 60, 63, 66, 71].flatMap((m, i) => [
          [midi(m), 0.3, 1 + i * 0.12],
          [midi(m) * 2.003, 0.12, 1.6 + i * 0.15],
        ]),
        2,
      ),
      0.26,
    ],
    [thud(46, 0.6, 1.5), 0.85],
  ],
  taxi: () => [
    [
      // Sheet metal.
      partials(
        0.9,
        [
          [96, 0.7],
          [153, 0.5, 1.2],
          [337, 0.4, 1.5],
          [881, 0.25, 2.2],
          [1490, 0.15, 2.8],
        ],
        6,
      ),
      0.42,
    ],
    [thud(42, 0.6, 1.5), 0.85],
    [puff(0.3, 0.6), 0.35],
  ],
};

/** only: 'hits' leaves out everything but the blows, so that a test can look at them alone. */
export function compose(tests, only) {
  const total = Math.round(SECONDS * RATE);
  const lane = () => [new Float32Array(total), new Float32Array(total)];
  const [dry, send, music, hits] = [lane(), lane(), lane(), lane()];
  const put = (sample, at, gain, pan = 0, wet = 0.1, to = dry) => {
    const from = Math.round(at * RATE);
    for (let i = 0; i < sample.length; i++) {
      // What rings on after the end belongs to the beginning: the film runs in a circle.
      const n = (((from + i) % total) + total) % total;
      const l = sample[i] * gain * Math.min(1, 1 - pan);
      const r = sample[i] * gain * Math.min(1, 1 + pan);
      to[0][n] += l;
      to[1][n] += r;
      send[0][n] += r * wet;
      send[1][n] += l * wet;
    }
  };
  const pan = (x) => clamp(x / 9, -0.6, 0.6);

  let clicks = 0;
  for (const n of noises(tests)) {
    if (n.first) {
      // Every round lands harder than the one before.
      const weight = 0.6 + 0.09 * Object.keys(LANDS).indexOf(n.name);
      for (const [sample, gain] of LANDS[n.name]())
        put(sample, n.at, gain * weight, pan(n.x), 0.12, hits);
      continue;
    }
    if (n.lost) {
      // A crack, a splash, and pieces of shell.
      put(puff(0.07, 0.85), n.at, 0.75, pan(n.x), 0.1, hits);
      put(wood(1500, 0.05), n.at, 0.45, pan(n.x), 0.1, hits);
      put(wood(1130, 0.06), n.at + 0.035, 0.35, pan(n.x), 0.1, hits);
      put(slide(420, 130, 0.16), n.at + 0.05, 0.2, pan(n.x), 0.1, hits);
      put(puff(0.22, 0.2), n.at + 0.06, 0.5, pan(n.x), 0.1, hits);
      for (let i = 0; i < 9; i++)
        put(
          wood(2200 + 1800 * rand(), 0.04),
          n.at + 0.12 + 0.3 * rand(),
          0.07,
          pan(n.x),
          0.1,
          hits,
        );
      continue;
    }
    if (n.body === 0) continue;
    // Bricks knock like bricks, a thing that lands again sounds like itself, only softer.
    // Under the taxi whole towers fall: that is louder than one brick that slips.
    const strong =
      n.name === 'taxi'
        ? clamp(n.hard / (n.body < 0 ? 16 : 14), 0.4, 1.3)
        : clamp(n.hard / 70, 0.1, 1);
    if (n.body < 0) {
      for (const [sample, gain] of LANDS[n.name]())
        put(sample, n.at, gain * 0.55 * strong, pan(n.x), 0.1, hits);
    } else if (clicks++ < 400)
      put(
        wood((n.column ? 470 : 400) * (0.9 + 0.25 * rand()), 0.09),
        n.at,
        0.34 * strong,
        pan(n.x),
        0.1,
        hits,
      );
  }
  if (only === 'hits') return hits;

  // Things drop onto the shelf, are pushed, and whistle down.
  const drops = [...ROUNDS.map((r) => [r.name, r.at]), ['melon', AGAIN - PUSH]];
  for (const [name, at] of drops)
    for (const [column, { id, x }] of AIS.entries()) {
      if (name !== 'melon' && !tests[id].rounds.some((r) => r.name === name)) continue;
      const k = Object.keys(LANDS).indexOf(name) / 8;
      put(
        thud(190 - 110 * k, 0.12, 0.7),
        at - (at > END ? 0.14 : 0.005),
        0.16 + 0.12 * k,
        pan(x),
        0.08,
      );
      put(puff(0.16, 0.12), at + LATER * column, 0.3, pan(x), 0.08);
      put(
        slide(1500 - 700 * k, 520 - 260 * k, 0.5, 1.3),
        at + PUSH + LATER * column,
        0.035,
        pan(x),
        0.12,
      );
    }
  // Ten bricks here, three there.
  for (const [column, { id, x }] of AIS.entries()) {
    const n = tests[id].bricks.length;
    for (let k = 0; k < n; k++)
      put(
        wood((column ? 470 : 400) * (1 + 0.05 * k), 0.1),
        BUILD[0] + 0.31 + (k * 0.95) / n,
        0.32,
        pan(x),
      );
  }
  // Two eggs land on the tables: tock, tock.
  for (const [at, gain] of [
    [BUILD[0] + 0.14, 0.2],
    [NEW + 0.16, 0.3],
  ])
    for (const [column, { x }] of AIS.entries())
      put(wood(820 + 90 * column, 0.07), at + 0.05 * column, gain, pan(x), 0.12);
  // Swept off the tables.
  for (const at of [BARE.to - 0.18, END])
    put(
      wind(
        0.26,
        (u) => 0.2 + 0.3 * u,
        () => 0.05,
        (u) => Math.sin(Math.PI * u) ** 2,
      ),
      at,
      0.35,
    );
  // The cat is content.
  put(
    shape(1, (t) => {
      const beat = Math.max(0, Math.sin(TAU * 25 * t)) ** 2;
      return (
        (Math.sin(TAU * 74 * t) + 0.7 * Math.sin(TAU * 149 * t) + 0.45 * Math.sin(TAU * 223 * t)) *
        beat *
        0.4 *
        Math.min(1, t * 5) *
        Math.min(1, (1 - t) * 5)
      );
    }),
    PIANO.at + 1.3,
    0.3,
    0,
    0.05,
  );

  // Saved: three small notes for a small egg. Then the cat, quite speechless.
  for (const [i, m] of [76, 80, 83].entries())
    put(
      partials(
        0.5,
        [
          [midi(m), 0.5],
          [midi(m) * 2, 0.2, 1.6],
          [midi(m) * 3, 0.1, 2.2],
        ],
        9,
      ),
      SAFE - 0.03 + i * 0.09,
      0.2,
      0.2,
      0.25,
    );
  put(slide(620, 330, 0.34, 1.6), SAFE + 0.8, 0.08, 0, 0.15);
  const crash = noises(tests).find((n) => n.lost && n.name === 'taxi');
  // The tower creaks under it, faster and faster, until it gives way.
  const blow = TAXI.at + PUSH + LATER + 0.42;
  for (let i = 0; i < 26; i++) {
    const u = (i / 26) ** 0.62;
    put(
      wood(150 + 210 * u + 30 * (i % 3), 0.07),
      blow + (crash.at - 0.08 - blow) * u,
      0.1 + 0.2 * u,
      0.35,
      0.2,
    );
  }
  // The horn of the taxi does not survive either.
  put(
    shape(0.95, (t) => {
      const f = 392 * (1 - 0.32 * clamp((t - 0.45) / 0.5) ** 2);
      const tone = (k) => Math.tanh(2.2 * Math.sin(TAU * f * k * t));
      return (tone(1) + 0.8 * tone(1.26)) * 0.4 * Math.min(1, t * 60) * (1 - t / 0.95) ** 0.7;
    }),
    crash.at + 0.55,
    0.13,
    0.2,
    0.2,
  );

  // Music: plucked, on tiptoe, one step higher with every round. It holds its breath when an egg is lost.
  const pluck = (m, seconds, bright) => {
    const f = midi(m);
    let a = 0;
    return shape(seconds, (t) => {
      const saw = 2 * ((f * t) % 1) - 1 + 0.6 * Math.sin(TAU * f * t);
      a += (saw - a) * (0.03 + bright * Math.exp(-t * 26));
      return a * Math.min(1, t * 900) * Math.exp(-t * 11) * Math.min(1, (seconds - t) * 50);
    });
  };
  const quiet = noises(tests)
    .filter((n) => n.lost && n.at > BARE.to)
    .map((n) => n.at);
  const BASS = [40, 47, 43, 47, 45, 52, 47, 46];
  const TUNE = [64, 0, 67, 71, 0, 72, 71, 67, 69, 0, 72, 76, 0, 75, 71, 0];
  const steps = 16 * Math.round(SECONDS / 0.142 / 16);
  for (let k = 0; k < steps; k++) {
    const at = (k * SECONDS) / steps;
    if (at > 0.02 && at < BUILD[0]) continue;
    if (quiet.some((q) => at > q - 0.02 && at < q + 0.75)) continue;
    if (at > PIANO.at + PUSH && at < SAFE + 0.2) continue;
    // When the cat has seen who won, nobody plays any more.
    if (at > TAXI.at - 0.6 && at < END + 0.1) continue;
    const up = at > END ? 0 : ROUNDS.filter((r) => at >= r.at).length;
    const full = clamp((up - 1) / 6);
    if (k % 2 === 0) put(pluck(BASS[(k / 2) % 8] + up, 0.3, 0.22), at, 0.7, -0.1, 0.1, music);
    const m = TUNE[k % 16];
    if (m) put(pluck(m + up, 0.22, 0.42), at, 0.36, 0.2, 0.2, music);
    if (m && up > 3) put(pluck(m + 12 + up, 0.16, 0.5), at, 0.17, -0.35, 0.25, music);
    if (up > 0 && k % 4 === 0) put(thud(54, 0.17, 0.2), at, 0.4 + 0.25 * full, 0, 0.02, music);
    if (up > 1)
      put(
        wind(
          0.045,
          () => 0.95,
          () => 0.5,
          (u) => (1 - u) ** 2,
        ),
        at,
        k % 2 ? 0.4 : 0.2,
        0.2,
        0.05,
        music,
      );
  }

  // Before every fall there is a moment for the ear: the music steps back under the blows.
  const wet = send.map(hall);
  let level = 0;
  const duck = new Float32Array(total);
  for (let i = 0; i < total; i++) {
    const want = Math.min(1, Math.abs(hits[0][i] + hits[1][i]) * 1.6);
    level += (want - level) * (want > level ? 0.02 : 0.00012);
    duck[i] = level;
  }
  return dry.map((side, s) =>
    side.map((x, i) =>
      Math.tanh(
        (x + hits[s][i] * 1.15 + music[s][i] * 0.6 * (1 - 0.5 * duck[i]) + wet[s][i] * 0.9) * 0.85,
      ),
    ),
  );
}
