/** The sound of the chain, all computed: every hit is bigger, lower and longer than the one before. */
import { midi, noise, RATE, shape } from '../race/sound.mjs';
import { COUNT, DARK, hits, SECONDS, STUBBORN, towerAngle } from './model.mjs';

const TAU = Math.PI * 2;
const SCALE = [0, 3, 5, 7, 10];
/** A glass tick at the start, the ground itself at the end; always a note of the same scale. */
const note = (i) => {
  const step = COUNT - i;
  return 33 + 12 * Math.floor(step / 5) + SCALE[step % 5];
};

export function hit(i) {
  const k = (i - 1) / (COUNT - 1);
  const f = midi(note(i));
  const slow = 34 * (1 - k) ** 2 + 2.4;
  let low = 0;
  let deep = 0;
  // Small things click, big ones thud: the noise gets darker, the ground joins in from the middle on.
  const colour = 0.9 * (1 - k) ** 2 + 0.035;
  return shape(0.18 + 2.6 * k ** 1.6, (t) => {
    const x = noise();
    low += (x - low) * colour;
    deep += (x - deep) * 0.012;
    const body =
      Math.sin(TAU * f * t) * Math.exp(-t * slow) +
      0.45 * Math.sin(TAU * f * 2.76 * t) * Math.exp(-t * slow * 1.9) +
      0.25 * Math.sin(TAU * f * 5.4 * t) * Math.exp(-t * slow * 3.2);
    const click = low * Math.exp(-t * (90 - 74 * k)) * (1.1 + 2.2 * k);
    const ground =
      k < 0.4
        ? 0
        : (k - 0.4) *
          2.2 *
          Math.sin(TAU * (41 * t + 3.2 * (1 - Math.exp(-t * 22)))) *
          Math.exp(-t * 4.2);
    const rubble = k < 0.6 ? 0 : (k - 0.6) * 26 * deep * Math.exp(-t * 2.1);
    return (
      Math.tanh((body * (0.8 - 0.25 * k) + click + ground + rubble) * (1 + 1.6 * k)) *
      Math.min(1, t * 2500)
    );
  });
}

/** Four echoes that never meet, for the size of the place. */
export function hall(send) {
  const out = new Float32Array(send.length);
  for (const [d, back] of [
    [1687, 0.74],
    [2053, 0.72],
    [2447, 0.7],
    [2963, 0.67],
  ]) {
    const line = new Float32Array(d);
    let damp = 0;
    for (let i = 0, p = 0; i < send.length; i++, p = (p + 1) % d) {
      damp += (line[p] - damp) * 0.35;
      out[i] += line[p] * 0.25;
      line[p] = send[i] + damp * back;
    }
  }
  return out;
}

export function compose() {
  const total = Math.round(SECONDS * RATE);
  const dry = [new Float32Array(total), new Float32Array(total)];
  const send = [new Float32Array(total), new Float32Array(total)];
  const put = (sample, at, gain, pan = 0, wet = 0.15) => {
    const from = Math.round(at * RATE);
    for (let i = 0; i < sample.length && from + i < total; i++) {
      if (from + i < 0) continue;
      const [l, r] = [
        sample[i] * gain * Math.min(1, 1 - pan),
        sample[i] * gain * Math.min(1, 1 + pan),
      ];
      dry[0][from + i] += l;
      dry[1][from + i] += r;
      send[0][from + i] += r * wet;
      send[1][from + i] += l * wet;
    }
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
  // The paw comes down.
  put(
    air(
      0.32,
      () => 0.12,
      (u) => Math.sin(u * Math.PI) ** 2,
    ),
    0.3,
    0.9,
    -0.3,
  );
  for (let i = 1; i <= COUNT; i++) {
    const k = (i - 1) / (COUNT - 1);
    put(hit(i), hits[i], 0.78 + 0.08 * k, i % 2 ? -0.12 : 0.12, 0.06 + 0.3 * k);
  }

  // Strings hurry along on the same clock as the dominoes, one voice more every few metres.
  const string = (f, seconds, bright) => {
    let lp = 0;
    let lq = 0;
    return shape(seconds, (t) => {
      const saw = [1, 1.006, 0.994].reduce((s, d) => s + 2 * ((f * d * t) % 1) - 1, 0) / 3;
      lp += (saw - lp) * bright;
      lq += (lp - lq) * bright;
      return lq * Math.min(1, t * 120) * Math.exp(-t * 5) * Math.min(1, (seconds - t) * 40);
    });
  };
  const roots = [45, 45, 41, 43];
  const PATTERN = [0, 12, 7, 12, 3, 12, 7, 15];
  const stop = hits[STUBBORN];
  for (let n = 0; ; n++) {
    const at = hits[1] + n * 0.125;
    if (at >= stop - 0.01) break;
    const far = (at - hits[1]) / (stop - hits[1]);
    const root = roots[Math.floor(n / 16) % 4];
    if (n % 2 === 0 || far > 0.32)
      put(
        string(midi(root + 12 + PATTERN[n % 8]), 0.24, 0.1 + 0.25 * far),
        at,
        0.34 + 0.12 * far,
        n % 2 ? 0.35 : -0.35,
        0.2,
      );
    if (far > 0.3 && n % 4 === 0) put(string(midi(root - 12), 0.5, 0.09), at, 0.55, 0, 0.05);
    if (far > 0.6 && n % 2 === 0)
      put(
        string(midi(root + 24 + PATTERN[(n / 2) % 8]), 0.3, 0.3),
        at,
        0.2,
        n % 4 ? 0.5 : -0.5,
        0.35,
      );
  }
  put(
    air(
      2.6,
      (u) => 0.02 + 0.5 * u * u,
      (u) => u ** 3,
    ),
    stop - 2.6,
    0.55,
    0,
    0.3,
  );

  // Nearly nothing: stone that groans, a little dust.
  let phase = 0;
  const groan = shape(1.55, (t) => {
    const u = t / 1.55;
    phase += (58 + 46 * u + 9 * Math.sin(t * 23)) / RATE;
    const stick = 0.35 + 0.65 * Math.max(0, Math.sin(TAU * (7 + 9 * u) * t)) ** 3;
    return (
      Math.tanh(3 * (2 * (phase % 1) - 1) * stick) *
      0.4 *
      Math.sin(Math.min(1, u * 1.1) * Math.PI) ** 0.7
    );
  });
  put(groan, stop + 0.3, 0.5, 0.05, 0.5);
  put(
    air(
      1.3,
      () => 0.7,
      (u) => 0.3 * Math.sin(u * Math.PI),
    ),
    stop + 0.35,
    0.22,
    0.2,
    0.4,
  );

  // Two huge chords, then the tower.
  const chord = (list, seconds) => {
    const lp = list.map(() => 0);
    return shape(
      seconds,
      (t) =>
        list.reduce((s, m, j) => {
          const f = midi(m);
          const saw = ((f * t) % 1) + ((f * 1.005 * t) % 1) - 1;
          lp[j] += (saw - lp[j]) * (0.03 + 0.16 * Math.exp(-t * 2.2));
          return s + lp[j];
        }, 0) *
        0.34 *
        Math.min(1, t * 30) *
        Math.exp(-t * 0.8) *
        Math.min(1, (seconds - t) * 8),
    );
  };
  put(chord([33, 45, 52, 57, 60], 1.1), hits[STUBBORN + 1], 0.8, 0, 0.3);
  put(chord([29, 41, 48, 53, 57, 60], DARK - hits[COUNT]), hits[COUNT], 0.95, 0, 0.35);
  let crash = hits[COUNT];
  while (towerAngle(crash) < 0.01) crash += 0.01;
  const roar = air(
    DARK - crash + 0.1,
    (u) => 0.05 + 0.2 * u,
    (u) => 0.25 + 0.75 * u,
  );
  put(roar, crash, 2.4, 0, 0.25);
  for (let n = 0; n < 34; n++)
    put(
      hit(9 + ((n * 7) % 12)),
      crash + (n / 34) ** 0.8 * (DARK - crash - 0.1),
      0.3,
      ((n * 37) % 11) / 11 - 0.5,
      0.3,
    );
  put(hit(COUNT), DARK - 0.12, 1.1, 0, 0.25);

  // The cat is pleased with itself.
  const purr = shape(SECONDS - DARK - 0.25, (t) => {
    const breath = 0.6 + 0.4 * Math.sin(TAU * 0.8 * t);
    const beat = Math.max(0, Math.sin(TAU * 25 * t)) ** 2;
    return (
      (Math.sin(TAU * 74 * t) +
        0.7 * Math.sin(TAU * 149 * t) +
        0.45 * Math.sin(TAU * 223 * t) +
        noise() * 0.3) *
      beat *
      breath *
      0.4 *
      Math.min(1, t * 4) *
      Math.min(1, (SECONDS - DARK - 0.25 - t) * 6)
    );
  });
  put(purr, DARK + 0.25, 0.55);
  let voice = 0;
  const mouth = [
    [0, 0],
    [0, 0],
  ];
  const chirp = shape(0.36, (t) => {
    const u = t / 0.36;
    voice += (520 + 330 * u * u) / RATE;
    const buzz = 2 * (voice % 1) - 1;
    const rolled = 0.65 + 0.35 * Math.sin(TAU * 27 * t);
    return (
      [
        [900 + 500 * u, 1],
        [2500, 0.5],
      ].reduce((s, [hz, g], j) => {
        const w = 2 * Math.sin((Math.PI * hz) / RATE);
        mouth[j][0] += w * mouth[j][1];
        mouth[j][1] += w * (buzz - mouth[j][0] - 0.18 * mouth[j][1]);
        return s + mouth[j][1] * g;
      }, 0) *
      0.3 *
      rolled *
      Math.sin(u * Math.PI) ** 0.6
    );
  });
  put(chirp, DARK + 1.15, 0.5, 0.1, 0.12);

  // After the dark it is quiet at once: the hall ends with the picture.
  const wet = send.map(hall);
  return dry.map((side, s) =>
    side.map((x, i) => {
      const t = i / RATE;
      const cut = t < DARK ? 1 : Math.exp(-(t - DARK) * 14);
      return Math.tanh((x + wet[s][i] * cut) * 1.05);
    }),
  );
}
