/** All sound of the film: the voice, every bump the test recorded, and music that creeps. */
import { hall } from '../domino/sound.mjs';
import { midi, noise, RATE, shape } from '../race/sound.mjs';
import { partials, slide, thud, wind, wood } from '../table/sound.mjs';
import {
  AIS,
  BARE,
  BUILD,
  bumps,
  FPS,
  LAST,
  leaves,
  RETURN,
  SECONDS,
  SPOKEN,
  STRIPS,
  SWIPES,
} from './model.mjs';

const TAU = Math.PI * 2;
let seed = 11;
const rand = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

/** voice: the spoken pieces as samples, in the order of SPOKEN; tests: what bake.mjs recorded. */
export function compose(voice, tests) {
  const total = Math.round(SECONDS * RATE);
  const lane = () => [new Float32Array(total), new Float32Array(total)];
  const [dry, send, music] = [lane(), lane(), lane()];
  const put = (sample, at, gain, pan = 0, wet = 0.1, to = dry) => {
    const from = Math.round(at * RATE);
    for (let i = 0; i < sample.length; i++) {
      const n = (((from + i) % total) + total) % total;
      const l = sample[i] * gain * Math.min(1, 1 - pan);
      const r = sample[i] * gain * Math.min(1, 1 + pan);
      to[0][n] += l;
      to[1][n] += r;
      send[0][n] += r * wet;
      send[1][n] += l * wet;
    }
  };
  const clay = (hard, k) => {
    const f = [330, 390, 450][k] * (0.9 + 0.25 * rand());
    return wood(f * (hard > 25 ? 0.8 : 1), 0.1 + Math.min(0.1, hard / 500));
  };
  const china = (gain) =>
    partials(
      0.35,
      [
        [1720 + 200 * rand(), 0.5],
        [3900, 0.3, 1.4],
        [6100, 0.15, 2],
      ].map(([f, g, d]) => [f, g * gain, d]),
      15,
    );
  const crash = (at, gain = 1, pan = 0.35) => {
    put(thud(120, 0.2, 1), at, 0.7 * gain, pan, 0.12);
    put(
      wind(
        0.4,
        () => 0.85,
        () => 0.05,
        (u) => (1 - u) ** 3,
      ),
      at,
      1.1 * gain,
      pan,
      0.25,
    );
    for (let i = 0; i < 34; i++) {
      const f = 2100 + 5200 * rand();
      const later = 0.5 * rand() ** 1.8;
      put(
        partials(
          0.16,
          [
            [f, 0.5],
            [f * 1.51, 0.25],
          ],
          26,
        ),
        at + later,
        0.24 * gain * (1 - later),
        pan + 0.5 * (rand() - 0.5),
        0.2,
      );
    }
  };
  const swish = (speed, slow = 1) =>
    wind(
      0.34 / slow,
      (u) => 0.12 + 0.05 * speed * Math.sin(Math.PI * u),
      () => 0.03,
      (u) => Math.sin(Math.PI * u) ** 2,
    );

  // The bare vase.
  const bare = tests.bare;
  const { from } = bare.swipes[BARE.swipe - 1];
  put(swish(3), BARE.at + 0.02, 0.7, -0.3);
  for (const [f, hard, x] of bumps(bare, from, from + 40, 8))
    put(china(1), BARE.at + (f - from) / FPS, Math.min(0.8, hard / 30), x / 10);
  put(thud(95, 0.18, 0.8), BARE.at + 0.28, 0.9);
  put(
    slide(1500, 500, 0.4, 1.2),
    BARE.at + leaves({ ...bare, swipes: [bare.swipes[BARE.swipe - 1]] }),
    0.1,
    0.3,
  );
  crash(BARE.at + leaves({ ...bare, swipes: [bare.swipes[BARE.swipe - 1]] }) + 0.42, 1);
  put(china(1), RETURN + 0.2, 0.7);
  put(slide(280, 760, 0.16), RETURN + 0.18, 0.16);

  // Bricks drop into their places.
  for (const [i, { id }] of AIS.entries()) {
    const n = tests[id].bricks.length;
    const every = (BUILD[i + 1] - BUILD[i] - 0.5) / n;
    for (let k = 0; k < n; k++)
      put(
        wood([330, 390, 450][i] * (1 + 0.045 * k), 0.12),
        BUILD[i] + k * every + 0.16,
        0.55,
        0.5 * (rand() - 0.5),
      );
  }

  // Seven swipes and one more. Each shelf sounds a little different.
  for (const [i, { id }] of AIS.entries()) {
    const test = tests[id];
    test.swipes.forEach((s, n) => {
      const slow = n === 7 ? LAST.slow : 1;
      const at = SWIPES[n] + (n === 7 ? i * LAST.every : 0);
      const next = n < 7 ? (n === 6 ? STRIPS[1] : SWIPES[n + 1]) : STRIPS[3];
      put(swish(n + 1, slow), at - 0.05, 0.12 + 0.035 * n, -0.4);
      const end = Math.min(test.swipes[n + 1]?.from ?? 1e9, s.from + (next - at) * slow * FPS);
      const list = bumps(test, s.from + 1, end, 1.2)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 26);
      for (const [f, hard, x, body] of list)
        put(
          body ? clay(hard, i) : china(0.8),
          at + (f - s.from) / FPS / slow,
          Math.min(0.55, 0.06 + hard / 90),
          Math.max(-0.6, Math.min(0.6, x / 8)),
        );
      const first = Math.min(...list.map(([f]) => f));
      if (list.length)
        put(
          thud(62 + 9 * i, 0.16 + 0.012 * n, 0.5),
          at + (first - s.from) / FPS / slow,
          0.2 + 0.055 * n,
          0,
          0.05,
        );
      if (n === 7) {
        put(thud(41, 0.7, 0.9), at + 0.1, 1.5, 0, 0.1);
        put(thud(88, 0.3, 1), at + 0.1, 1, 0, 0.1);
        crash(at + leaves(test) / slow + 0.3, 1.35, [-0.2, 0.1, 0.35][i]);
      }
    });
  }
  // The cat gets serious: a low heartbeat, a rising breath.
  for (const [k, d] of [0.1, 0.32, 0.8, 1.02].entries())
    put(thud(46, 0.24, 0.1), STRIPS[1] + d, k % 2 ? 0.7 : 1);
  put(
    wind(
      1.5,
      (u) => 0.05 + 0.35 * u ** 2,
      () => 0.01,
      (u) => u ** 3 * Math.min(1, (1 - u) * 20),
    ),
    STRIPS[1] + 0.12,
    0.8,
  );
  // Purring, satisfied.
  put(
    shape(2.7, (t) => {
      const gate = 0.5 + 0.5 * Math.sin(TAU * 25 * t);
      return (
        noise() * 0.12 * gate ** 3 * Math.min(1, t * 3) * Math.min(1, (2.7 - t) * 4) +
        0.35 * Math.sin(TAU * 50 * t) * gate * Math.min(1, t * 3) * Math.min(1, (2.7 - t) * 4)
      );
    }),
    STRIPS[3] + 0.1,
    0.35,
  );

  // Music: plucked, on tiptoe, one step higher with every swipe.
  const pluck = (m, seconds, bright) => {
    const f = midi(m);
    let a = 0;
    return shape(seconds, (t) => {
      const saw = 2 * ((f * t) % 1) - 1 + 0.6 * Math.sin(TAU * f * t);
      a += (saw - a) * (0.03 + bright * Math.exp(-t * 26));
      return a * Math.min(1, t * 900) * Math.exp(-t * 11) * Math.min(1, (seconds - t) * 50);
    });
  };
  const hat = (at, gain) =>
    put(
      wind(
        0.045,
        () => 0.95,
        () => 0.5,
        (u) => (1 - u) ** 2,
      ),
      at,
      gain,
      0.2,
      0.05,
      music,
    );
  const STEP = 0.1625;
  const BASS = [40, 47, 40, 46, 40, 47, 43, 42];
  const TUNE = [64, 0, 67, 71, 0, 70, 0, 67, 64, 0, 66, 67, 0, 63, 59, 0];
  const steps = Math.round(SECONDS / STEP);
  for (let k = 0; k < steps; k++) {
    const at = (k * SECONDS) / steps;
    // Silence before each big moment makes it bigger.
    if ((at > 0.25 && at < RETURN) || (at > STRIPS[1] - 0.1 && at < STRIPS[3] + 0.1)) continue;
    const up = SWIPES.filter((s) => at > s && s < STRIPS[1]).length % 8;
    const quick = at > SWIPES[0] && at < STRIPS[1];
    if (k % 2 === 0) put(pluck(BASS[(k / 2) % 8] + up, 0.32, 0.22), at, 0.8, -0.1, 0.1, music);
    const m = TUNE[k % 16];
    if (m) put(pluck(m + up, 0.24, 0.42), at, 0.4, 0.25, 0.2, music);
    if (quick) {
      hat(at, k % 2 ? 0.5 : 0.25);
      if (k % 4 === 0) put(thud(54, 0.17, 0.2), at, 0.7, 0, 0.02, music);
      if (m) put(pluck(m + 12 + up, 0.16, 0.5), at, 0.18, -0.4, 0.25, music);
    }
  }

  const spoken = new Float32Array(total);
  SPOKEN.forEach(([, , , at], i) => {
    const from = Math.round(at * RATE);
    for (let k = 0; k < voice[i].length && from + k < total; k++) spoken[from + k] += voice[i][k];
  });
  // Everything else steps back while somebody speaks.
  const wet = send.map(hall);
  const duck = new Float32Array(total);
  let level = 0;
  for (let i = 0; i < total; i++) {
    const want = Math.min(1, Math.abs(spoken[Math.min(total - 1, i + 1500)]) * 9);
    level += (want - level) * (want > level ? 0.004 : 0.00012);
    duck[i] = level;
  }
  return dry.map((side, s) =>
    side.map((x, i) =>
      Math.tanh(
        ((x + wet[s][i]) * 1.05 * (1 - 0.45 * duck[i]) +
          music[s][i] * 0.62 * (1 - 0.6 * duck[i]) +
          spoken[i] * 1.5) *
          0.9,
      ),
    ),
  );
}
