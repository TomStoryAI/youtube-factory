/** All sound of the film, computed. The music sneaks, holds its breath at every crash and is silent before the planet. */
import { hall } from '../domino/sound.mjs';
import { midi, noise, RATE, shape } from '../race/sound.mjs';
import { by, CHANGE, HOPS, ITEMS, POP, SECONDS, WORLDS, ZOOM } from './model.mjs';

const TAU = Math.PI * 2;
let seed = 5;
const rand = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

/** Noise between two filters; both may move with time (0 to 1). */
export const wind = (seconds, high, low, curve) => {
  let [a, b, c] = [0, 0, 0];
  return shape(seconds, (t) => {
    const u = t / seconds;
    a += (noise() - a) * high(u);
    b += (a - b) * high(u);
    c += (b - c) * low(u);
    return (b - c) * curve(u, t);
  });
};
export const partials = (seconds, list, decay) =>
  shape(
    seconds,
    (t) =>
      list.reduce(
        (s, [f, g, d = 1]) => s + g * Math.sin(TAU * f * t) * Math.exp(-t * decay * d),
        0,
      ) * Math.min(1, t * 3000),
  );
export const thud = (f, seconds, dirt = 0.4) => {
  let low = 0;
  return shape(seconds, (t) => {
    low += (noise() - low) * 0.08;
    return (
      Math.tanh(
        1.6 *
          Math.sin(TAU * (f * t + f * 0.02 * (1 - Math.exp(-t * 40)))) *
          Math.exp((-t * 5) / seconds) +
          low * dirt * 5 * Math.exp(-t * 32),
      ) * Math.min(1, t * 2000)
    );
  });
};
export const wood = (f, seconds = 0.25) =>
  partials(
    seconds,
    [
      [f, 0.8],
      [f * 2.42, 0.45, 1.5],
      [f * 4.1, 0.3, 2.2],
      [f * 6.7, 0.16, 3],
    ],
    7 / seconds,
  );
export const slide = (from, to, seconds, curve = 1) => {
  let p = 0;
  return shape(seconds, (t) => {
    const u = t / seconds;
    p += (from * (to / from) ** (u ** curve)) / RATE;
    return (
      (Math.sin(TAU * p) + 0.25 * Math.sin(TAU * 2 * p)) *
      Math.min(1, t * 60) *
      Math.min(1, (seconds - t) * 60)
    );
  });
};

export function compose() {
  const total = Math.round(SECONDS * RATE);
  const lane = () => [new Float32Array(total), new Float32Array(total)];
  const dry = lane();
  const send = lane();
  const music = lane();
  const put = (sample, at, gain, pan = 0, wet = 0.12, to = dry) => {
    const from = Math.round(at * RATE);
    for (let i = 0; i < sample.length; i++) {
      // What rings on after the end belongs to the beginning: the film runs in a circle.
      const n = (((from + i) % total) + total) % total;
      const [l, r] = [
        sample[i] * gain * Math.min(1, 1 - pan),
        sample[i] * gain * Math.min(1, 1 + pan),
      ];
      to[0][n] += l;
      to[1][n] += r;
      send[0][n] += r * wet;
      send[1][n] += l * wet;
    }
  };
  const shards = (at, count, spread, gain, from = 2600, to = 7800) => {
    for (let i = 0; i < count; i++) {
      const f = from + (to - from) * rand();
      put(
        partials(
          0.12 + 0.4 * rand(),
          [
            [f, 0.7],
            [f * 1.51, 0.4, 1.6],
            [f * 2.13, 0.2, 2],
          ],
          14 + 22 * rand(),
        ),
        at + spread * rand() ** 2.4,
        gain * (0.3 + 0.7 * rand()),
        rand() * 1.4 - 0.7,
        0.2,
      );
    }
  };
  const rubble = (at, count, spread, gain, low = 70, high = 240) => {
    for (let i = 0; i < count; i++)
      put(
        thud(low + (high - low) * rand(), 0.1 + 0.25 * rand(), 0.9),
        at + spread * rand() ** 1.5,
        gain * (0.35 + 0.65 * rand()),
        rand() * 1.2 - 0.6,
        0.22,
      );
  };
  const burst = (at, seconds, bright, gain, wet = 0.2) =>
    put(
      wind(
        seconds,
        () => bright,
        () => 0.01,
        (_u, t) => Math.exp(-t * (5 / seconds)) * Math.min(1, t * 900),
      ),
      at,
      gain,
      0,
      wet,
    );

  // Every thing comes down on the wood, and scrapes over it.
  const heavy = {
    glass: 330,
    phone: 240,
    screen: 150,
    car: 100,
    house: 74,
    rocket: 92,
    tower: 66,
    table: 120,
  };
  for (const item of ITEMS) {
    const f = heavy[item.id];
    if (!f || item.id === 'table') continue;
    put(wood(f, 0.22), item.land, 0.6, 0.2);
    put(thud(f * 0.55, 0.22), item.land, 0.55, 0.2);
    const long = item.fall - item.push;
    let grain = 0;
    put(
      wind(
        long,
        () => 0.16,
        () => 0.05,
        (u, t) => {
          grain = 0.35 + 0.65 * Math.max(0, Math.sin(TAU * (34 + 30 * u) * t)) ** 2;
          return grain * Math.min(1, u * 4) * Math.min(1, (1 - u) * 8);
        },
      ),
      item.push,
      0.8,
      0.2,
      0.05,
    );
    if (item.id !== 'rocket')
      put(slide(1050, 520, item.crash - item.fall, 1.3), item.fall, 0.11, 0.2, 0.1);
  }
  put(
    partials(
      0.4,
      [
        [2350, 0.5],
        [5230, 0.25, 1.5],
      ],
      14,
    ),
    by.glass.land,
    0.3,
    0.2,
    0.2,
  );

  // Glass and water.
  burst(by.glass.crash, 0.35, 0.8, 1.1);
  shards(by.glass.crash, 46, 0.6, 0.22);
  put(
    wind(
      0.5,
      (u) => 0.3 - 0.2 * u,
      () => 0.02,
      (u) => (1 - u) ** 2,
    ),
    by.glass.crash + 0.03,
    1.1,
    0.2,
  );
  // Phone: a crack, then it says goodbye.
  put(thud(190, 0.16, 1), by.phone.crash, 0.8);
  burst(by.phone.crash, 0.12, 0.7, 0.9);
  shards(by.phone.crash, 14, 0.25, 0.16, 3400, 8200);
  [76, 72, 67].forEach((n, i) => {
    put(
      partials(
        0.16,
        [
          [midi(n), 0.6],
          [midi(n) * 3, 0.18],
        ],
        12,
      ),
      by.phone.crash + 0.14 + i * 0.085,
      0.34,
      0.2,
      0.15,
    );
  });
  put(wood(210, 0.2), by.phone.crash + 0.42, 0.5);
  // Screen: glass, then current.
  put(thud(85, 0.35, 1), by.screen.crash, 0.95);
  burst(by.screen.crash, 0.4, 0.6, 1.1);
  shards(by.screen.crash, 34, 0.5, 0.18, 1900, 6500);
  put(
    shape(
      0.6,
      (t) =>
        Math.sign(Math.sin(TAU * 100 * t)) *
        noise() *
        (Math.sin(TAU * 13 * t + 3 * Math.sin(t * 40)) > 0.1 ? 1 : 0) *
        Math.exp(-t * 4),
    ),
    by.screen.crash + 0.04,
    0.42,
    0.1,
    0.1,
  );
  put(slide(3200, 60, 0.45, 0.6), by.screen.crash + 0.05, 0.12);
  // Car: tin, glass, a wheel, an alarm that goes away with its world.
  put(thud(58, 0.5, 1), by.car.crash, 1.1);
  put(
    partials(
      0.9,
      [
        [312, 0.5],
        [487, 0.45],
        [731, 0.4, 1.4],
        [1130, 0.3, 1.7],
        [1723, 0.22, 2.2],
        [2610, 0.16, 3],
      ],
      5,
    ),
    by.car.crash,
    0.6,
    0.1,
    0.25,
  );
  put(
    wind(
      0.55,
      (u) => 0.55 - 0.4 * u,
      () => 0.03,
      (u, t) => (0.5 + 0.5 * Math.sign(Math.sin(TAU * 31 * t))) * (1 - u) ** 1.5,
    ),
    by.car.crash,
    1.5,
  );
  shards(by.car.crash, 22, 0.4, 0.15);
  let horn = 0;
  put(
    shape(0.95, (t) => {
      horn += (430 * (1 + 0.9 * Math.max(0, t - 0.1))) / RATE;
      const on = Math.sin(TAU * 4.2 * t) > -0.2 ? 1 : 0;
      return (
        on *
        (Math.tanh(3 * Math.sin(TAU * horn)) + Math.tanh(3 * Math.sin(TAU * horn * 1.26))) *
        0.35 *
        Math.exp(-t * 2.6)
      );
    }),
    by.car.crash + 0.1,
    0.36,
    0.15,
    0.2,
  );
  // House.
  put(thud(44, 0.8, 1), by.house.crash, 1.2);
  rubble(by.house.crash, 26, 0.5, 0.42);
  for (let i = 0; i < 9; i++)
    put(wood(160 + 300 * rand(), 0.12), by.house.crash + 0.3 * rand(), 0.4, rand() - 0.5);
  put(
    wind(
      0.8,
      () => 0.12,
      () => 0.01,
      (u) => (1 - u) ** 1.6,
    ),
    by.house.crash,
    2.2,
    0,
    0.3,
  );
  // Rocket: it lights up in mid-air, flies round and becomes a firework.
  const fly = by.rocket.crash - 7.88;
  put(
    wind(
      fly + 0.05,
      (u) => 0.1 + 0.55 * u,
      (u) => 0.01 + 0.08 * u,
      (u) => Math.min(1, u * 9) * (0.6 + 0.6 * u),
    ),
    7.88,
    2,
    -0.3,
    0.2,
  );
  put(slide(300, 2700, fly, 1.5), 7.88, 0.17, -0.3, 0.25);
  put(thud(48, 1, 1), by.rocket.crash, 1.25, 0, 0.35);
  burst(by.rocket.crash, 0.7, 0.5, 1.5, 0.4);
  for (let i = 0; i < 70; i++)
    burst(
      by.rocket.crash + 0.18 + 0.6 * rand(),
      0.02 + 0.02 * rand(),
      0.9,
      0.16 + 0.24 * rand(),
      0.3,
    );
  // The leaning tower: one ring of stone after the other.
  for (let i = 0; i < 8; i++)
    put(
      thud(96 - 6 * i, 0.4, 1),
      by.tower.crash + i * 0.042 + 0.012 * rand(),
      0.75,
      i % 2 ? 0.3 : -0.3,
      0.25,
    );
  rubble(by.tower.crash, 24, 0.7, 0.34, 90, 330);
  put(
    wind(
      0.8,
      () => 0.14,
      () => 0.015,
      (u) => (1 - u) ** 1.6,
    ),
    by.tower.crash,
    1.8,
    0,
    0.3,
  );

  // The till: bells, brighter with every sum.
  let n = 0;
  for (const { crash, cost } of ITEMS) {
    if (!cost) continue;
    const up = 2 ** (n++ / 12);
    for (const [d, f] of [
      [0.24, 2093],
      [0.31, 2794],
    ])
      put(
        partials(
          0.5,
          [
            [f * up, 0.5],
            [f * up * 2.76, 0.2, 1.6],
          ],
          9,
        ),
        crash + d,
        0.15,
        0.3,
        0.25,
      );
  }
  // A world shrinks: air rushes in.
  for (const { from } of WORLDS.slice(1)) {
    put(
      wind(
        CHANGE + 0.12,
        (u) => 0.05 + 0.5 * Math.sin(u * Math.PI) ** 2,
        () => 0.03,
        (u) => Math.sin(u * Math.PI) ** 1.5,
      ),
      from - 0.06,
      1.35,
      0,
      0.25,
    );
    put(slide(170, 820, CHANGE, 0.7), from, 0.14, 0, 0.25);
  }

  // The planet: a choir from very far, then only two heartbeats and a claw.
  put(
    shape(1.7, (t) => {
      const u = t / 1.7;
      return (
        [57, 64, 69, 76, 81].reduce(
          (s, m, i) => s + Math.sin(TAU * midi(m) * t + 0.9 * Math.sin(TAU * 4.6 * t + i)),
          0,
        ) *
        0.13 *
        Math.sin(u * Math.PI) ** 1.3
      );
    }),
    10.35,
    0.75,
    0,
    0.6,
  );
  put(thud(50, 0.4, 0.3), by.earth.land, 0.55, 0.2, 0.2);
  for (const at of [11.62, 11.79, 12.05, 12.22]) put(thud(43, 0.2, 0.05), at, 0.75, 0, 0.05);
  put(
    partials(
      0.09,
      [
        [2900, 0.6],
        [4730, 0.4],
      ],
      60,
    ),
    12.32,
    0.3,
    0.2,
    0.3,
  );
  const roll = by.earth.fall - by.earth.push;
  put(
    wind(
      roll,
      () => 0.03,
      () => 0.004,
      (u) => u ** 1.2,
    ),
    by.earth.push,
    5,
    0.2,
    0.1,
  );
  put(slide(1700, 480, by.earth.crash - by.earth.fall - 0.02), by.earth.fall, 0.22, 0.2, 0.3);
  // Tock. It is only a marble.
  HOPS.forEach((at, i) => {
    put(wood(520 + 30 * i, 0.3), at, [1.25, 0.75, 0.42, 0.25][i], 0.25, 0.3);
    put(
      partials(
        0.1,
        [
          [3900, 0.5],
          [6100, 0.3],
        ],
        50,
      ),
      at,
      0.3 / (i + 1),
      0.25,
      0.2,
    );
  });
  put(
    wind(
      1,
      () => 0.05,
      () => 0.01,
      (u, t) =>
        (0.6 + 0.4 * Math.sin(TAU * 17 * t)) * Math.min(1, u * 5) * Math.min(1, (1 - u) * 5),
    ),
    HOPS[3],
    1.7,
    0.25,
    0.1,
  );
  put(
    partials(
      0.35,
      [
        [1568, 0.6],
        [2349, 0.4],
        [3136, 0.3],
      ],
      12,
    ),
    POP,
    0.4,
    0.3,
    0.3,
  );
  burst(POP, 0.08, 0.7, 0.5);

  // The room behind the room: a chord that grows as fast as the picture opens.
  const open = ZOOM[1] - ZOOM[0];
  const lp = new Float32Array(7);
  put(
    shape(open + 0.9, (t) => {
      const u = Math.min(1, t / open);
      const after = Math.max(0, t - open);
      return (
        [26, 33, 38, 45, 50, 54, 57].reduce((s, m, i) => {
          const f = midi(m) * (1 + 0.003 * Math.sin(TAU * 5 * t + i));
          const saw = ((f * t) % 1) + ((f * 1.006 * t) % 1) - 1;
          lp[i] += (saw - lp[i]) * (0.01 + 0.17 * u * u);
          return s + lp[i];
        }, 0) *
        0.3 *
        u ** 1.4 *
        Math.exp(-after * 4.5)
      );
    }),
    ZOOM[0],
    0.95,
    0,
    0.4,
  );
  put(thud(36, 0.9, 0.4), ZOOM[1], 1.1, 0, 0.35);
  // The kitten looks up: a very small question.
  put(slide(980, 1500, 0.16, 0.8), 15.47, 0.13, 0.2, 0.2);
  put(slide(1240, 1880, 0.14, 0.8), 15.64, 0.1, 0.2, 0.2);
  const push = by.table.fall - by.table.push;
  put(
    wind(
      push,
      () => 0.12,
      () => 0.03,
      (u, t) =>
        (0.3 + 0.7 * Math.max(0, Math.sin(TAU * (19 + 16 * u) * t)) ** 3) *
        Math.min(1, u * 5) *
        Math.min(1, (1 - u) * 8),
    ),
    by.table.push,
    1.9,
    0.1,
    0.1,
  );
  put(slide(1500, 420, by.table.crash - by.table.fall), by.table.fall, 0.17, 0, 0.2);
  for (let i = 0; i < 10; i++)
    put(
      wood(170 + 420 * rand(), 0.16),
      by.table.crash + 0.5 * rand() ** 2,
      0.6,
      -0.3 + 0.4 * rand(),
      0.2,
    );
  put(thud(92, 0.3, 1), by.table.crash, 0.9, -0.2);

  // Music: plucked strings on tiptoe, 120 beats a minute. More players with every crash.
  const pluck = (m, seconds, bright) => {
    const f = midi(m);
    let a = 0;
    return shape(seconds, (t) => {
      const saw = 2 * ((f * t) % 1) - 1 + 0.6 * Math.sin(TAU * f * t);
      a += (saw - a) * (0.03 + bright * Math.exp(-t * 26));
      return a * Math.min(1, t * 900) * Math.exp(-t * 11) * Math.min(1, (seconds - t) * 50);
    });
  };
  const BASS = [45, 0, 52, 0, 45, 0, 51, 52, 41, 0, 48, 0, 44, 0, 47, 44];
  const TUNE = [69, 0, 72, 71, 0, 76, 75, 0, 74, 0, 72, 0, 71, 68, 0, 64];
  const quiet = (at) =>
    ITEMS.some(({ crash, id }) => id !== 'table' && at > crash - 0.3 && at < crash - 0.01);
  const play = (from, to) => {
    for (let at = from; at < to - 0.01; at += 0.125) {
      const s = Math.round(at / 0.125);
      const e = s / 2;
      if (quiet(at)) continue;
      const more = at / 10;
      if (s % 2 === 0) {
        const b = BASS[e % 16];
        const m = TUNE[e % 16];
        if (b) put(pluck(b, 0.3, 0.2), at, 0.75, -0.1, 0.1, music);
        if (m) put(pluck(m, 0.24, 0.4), at, 0.42, 0.25, 0.2, music);
        if (m && at > 4.5 && at < 11) put(pluck(m + 12, 0.18, 0.5), at, 0.22, -0.4, 0.25, music);
        if (at > 3 && at < 11 && e % 2) burst(at, 0.04, 0.95, 0.14 + 0.1 * more, 0.05);
        if (at > 4.9 && at < 11 && e % 2 === 0) put(thud(56, 0.16, 0.2), at, 0.62, 0, 0.02, music);
      } else if (at > 5.9 && at < 11)
        put(
          pluck([57, 60, 64, 63][(s >> 1) % 4], 0.12, 0.5),
          at,
          0.24,
          s % 4 === 1 ? 0.5 : -0.5,
          0.15,
          music,
        );
    }
  };
  play(0, by.tower.crash);
  play(17.75, SECONDS);
  // Short brass on every crash.
  [45, 45, 44, 41, 40, 0, 33].forEach((m, i) => {
    if (!m) return;
    const f = [0, 7, 12, 15, 19].map((x) => midi(m + x));
    const low = f.map(() => 0);
    put(
      shape(
        0.36,
        (t) =>
          f.reduce((s, x, j) => {
            low[j] += (2 * ((x * t) % 1) - 1 - low[j]) * (0.05 + 0.2 * Math.exp(-t * 9));
            return s + low[j];
          }, 0) *
          0.2 *
          Math.min(1, t * 200) *
          Math.exp(-t * 6) *
          Math.min(1, (0.36 - t) * 30),
      ),
      ITEMS[i].crash,
      0.5 + 0.06 * i,
      0,
      0.3,
      music,
    );
  });

  const wet = send.map(hall);
  return dry.map((side, s) =>
    side.map((x, i) => Math.tanh((x + music[s][i] * 0.88 + wet[s][i]) * 0.85)),
  );
}
