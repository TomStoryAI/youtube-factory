/**
 * A cat that purrs, built from what recordings of real cats show: a hard little pulse every 37 ms that is never quite on time
 * and never quite as loud as the one before, breath between the pulses, out and in with a short stop at every turn.
 */
import { RATE, shape } from '../race/sound.mjs';

const TAU = Math.PI * 2;
/** Milliseconds between two pulses, how far they stray, and by how many dB the loudness jumps. */
export const REAL = { gap: 36.9, stray: 3.6, jump: 3 };
/** Centre of each band in Hz, how loud it is (dB), how long a pulse rings in it (seconds). */
const BANDS = [
  [36, -3, 0.02],
  [58, -2, 0.017],
  [92, -1, 0.014],
  [145, 0, 0.011],
  [230, -1, 0.008],
  [370, -3, 0.006],
  [600, -6, 0.005],
  [950, -10, 0.0042],
  [1500, -14, 0.0036],
  [2400, -19, 0.0032],
  [3800, -26, 0.003],
];

/** Breathes out for a second, in a little shorter, and stops for a moment at every turn. */
export function breaths(seconds, start = 0) {
  const list = [];
  for (let at = start, n = 0; at < seconds; n++) {
    const long = [1.12, 0.86, 1.2, 0.8, 1.05, 0.9][n % 6];
    list.push({ at, long, out: n % 2 === 0 });
    at += long + (n % 2 ? 0.05 : 0.02);
  }
  return list;
}

/** `start` below zero begins in the middle of a breath. */
export function catPurr(seconds, seed = 11, start = 0) {
  let s = seed;
  const rand = () => {
    s = (s * 48271) % 2147483647;
    return s / 2147483647;
  };
  const normal = () => Math.sqrt(-2 * Math.log(rand())) * Math.cos(TAU * rand());
  const pulses = [];
  for (const b of breaths(seconds, start)) {
    const end = b.at + b.long;
    for (let t = b.at + 0.01; t < end; ) {
      const u = (t - b.at) / b.long;
      const swell = Math.min(1, u * 5 + 0.3) * Math.min(1, (1 - u) * 4 + 0.25);
      if (t >= 0)
        pulses.push({
          t,
          loud: (b.out ? 1 : 0.62) * swell * 10 ** ((normal() * REAL.jump * 0.75) / 20),
          // Breathing in pulls the throat narrow: brighter, less chest.
          tilt: (b.out ? 0 : 5) + normal() * 1.6,
          voice: BANDS.map(() => 0.75 + 0.5 * rand()),
        });
      const gap = REAL.gap * (b.out ? 0.98 : 1.03) + normal() * REAL.stray;
      t += Math.max(24, gap) / 1000;
    }
  }
  const total = Math.round(seconds * RATE);
  const out = new Float32Array(total);
  const breath = new Float32Array(total);
  for (const b of breaths(seconds, start))
    for (
      let i = Math.max(0, Math.round(b.at * RATE));
      i < Math.min(total, (b.at + b.long) * RATE);
      i++
    )
      breath[i] = Math.sin(Math.min(1, Math.max(0, (i / RATE - b.at) / b.long)) * Math.PI) ** 0.6;
  BANDS.forEach(([hz, db, ring], n) => {
    const drive = new Float32Array(total);
    const puff = new Float32Array(total);
    const gain = (p) => p.loud * p.voice[n] * 10 ** ((p.tilt * Math.log2(hz / 230)) / 2 / 20);
    for (const p of pulses) {
      const g = gain(p);
      // The throat opens: a small click, 4 ms later the real one.
      for (const [late, k] of [
        [0, 0.3],
        [0.004, 1],
      ]) {
        const i = Math.round((p.t + late) * RATE);
        if (i < total) drive[i] += g * k;
      }
      const from = Math.round((p.t + 0.0035) * RATE);
      for (let i = 0; i < 0.045 * RATE && from + i < total; i++) {
        const t = i / RATE;
        puff[from + i] +=
          g * Math.min(1, t * 1500) * (t < 0.005 ? 1 : Math.exp(-(t - 0.005) / ring));
      }
    }
    // One resonance for the clicks, one for the air; the lower, the more it is a knock, the higher, the more it is air.
    const w = 2 * Math.sin((Math.PI * hz) / RATE);
    const knock = 1 / (Math.PI * hz * ring);
    const [a, c] = [
      [0, 0],
      [0, 0],
    ];
    const air = Math.min(1, Math.max(0, Math.log2(hz / 120) / 2));
    const band = new Float32Array(total);
    let [ea, ec] = [0, 0];
    const [knocks, airs] = [new Float32Array(total), new Float32Array(total)];
    for (let i = 0; i < total; i++) {
      a[0] += w * a[1];
      a[1] += w * (drive[i] * 40 - a[0] - knock * a[1]);
      c[0] += w * c[1];
      c[1] += w * (rand() * 2 - 1 - c[0] - 0.55 * c[1]);
      knocks[i] = a[1];
      airs[i] = c[1] * (puff[i] + 0.11 * breath[i]);
      ea += knocks[i] ** 2;
      ec += airs[i] ** 2;
    }
    const [ka, kc] = [Math.sqrt((1 - air) / (ea / total)), Math.sqrt(air / (ec / total))];
    for (let i = 0; i < total; i++) band[i] = knocks[i] * ka + airs[i] * kc;
    const loud = 10 ** (db / 20);
    for (let i = 0; i < total; i++) out[i] += band[i] * loud * 0.09;
  });
  return shape(seconds, (_t, i) => Math.tanh(out[i]));
}
