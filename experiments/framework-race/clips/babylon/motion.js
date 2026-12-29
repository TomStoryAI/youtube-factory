// Everything that only depends on time: drop, waves, camera, envelopes.
export const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a, b, k) => a + (b - a) * k;
export const smooth = (a, b, t) => { const x = clamp((t - a) / (b - a)); return x * x * x * (x * (x * 6 - 15) + 10); };
export const backOut = (x) => 1 + 2.1 * (x - 1) ** 3 + 1.1 * (x - 1) ** 2;
export const random = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
  return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
};

const TOP = 4.2, PEAK = -0.25, G = (2 * TOP) / 1.25 ** 2, RISE = 8.15, RISE_TIME = 9.75 - RISE, LOW = 0.95;
/** Height of the drop: ballistic from 9.75 over the loop to 1.3, a quintic on the way up. */
export function dropY(t) {
  if (t > 9.75) t -= 10;
  if (t < 1.6) return TOP - (G / 2) * (t - PEAK) ** 2;
  const s = clamp((t - RISE) / RISE_TIME);
  const h3 = s * s * s * (s * (s * 6 - 15) + 10);
  return mix(LOW, TOP, h3) - G * RISE_TIME ** 2 * (0.5 * s ** 3 - s ** 4 + 0.5 * s ** 5);
}
export const dropSpeed = (t) => (dropY(t + 0.004 > 10 ? t - 9.996 : t + 0.004) - dropY(t < 0.004 ? t + 9.996 : t - 0.004)) / 0.008;
export const dropSize = (t) => (t < 1.5 ? 1 : smooth(8.0, 8.5, t));

/** Up to eight ring packets [radius, amplitude, wave number, width], shared by the shader and the lily pads. */
export function packets(t) {
  const list = [];
  const out = t - 1.0;
  if (out > 0 && t < 6.6) {
    for (const [late, a, k, w] of [[0, 0.24, 6, 0.7], [0.38, 0.17, 7, 0.65], [0.85, 0.13, 7.5, 0.65], [1.45, 0.09, 8, 0.75]]) {
      const x = out - late;
      if (x > 0) list.push([2.7 * x, a * smooth(0, 0.3, x) * (1 - smooth(2.4, 5, x)), k, w + x * 0.12]);
    }
    list.push([0, -0.5 * smooth(0, 0.12, out) * (1 - smooth(0.12, 0.62, out)), 0, 0.75]);
  }
  if (t > 6.8) {
    for (const [late, a] of [[0, 0.13], [-0.45, 0.1]]) {
      const x = 8.6 + late - t;
      if (x > 0) list.push([2.6 * x, a * smooth(6.8, 7.7, t) * smooth(0, 0.35, x), 6, 0.8]);
    }
    const y = t - 8.75;
    if (y > 0) list.push([2.4 * y, 0.09 * smooth(0, 0.25, y) * (1 - smooth(0.4, 1.2, y)), 7, 0.6]);
  }
  return list;
}
export function waveAt(list, x, z) {
  const r = Math.hypot(x, z);
  let h = 0;
  for (const [R, a, k, w] of list) {
    const d = (r - R) / w;
    if (Math.abs(d) < 3.5) h += (a * Math.exp(-d * d) * Math.cos(k * (r - R)) * (k ? smooth(0, 0.35, r) : 1)) / Math.sqrt(1 + 0.5 * R);
  }
  return h;
}

/** Periodic, monotone cubic through keys [t, value]. */
export function track(keys) {
  const n = keys.length;
  const at = (i) => { const k = keys[((i % n) + n) % n]; return [k[0] + 10 * Math.floor(i / n), k[1]]; };
  const slope = (i) => { const [a, x] = at(i), [b, y] = at(i + 1); return (y - x) / (b - a); };
  const m = keys.map((_, i) => { const a = slope(i - 1), b = slope(i); return a * b <= 0 ? 0 : (2 * a * b) / (a + b); });
  return (t) => {
    let i = n - 1;
    while (i > 0 && keys[i][0] > t) i--;
    const [a, x] = at(i), [b, y] = at(i + 1), h = b - a, s = (t - a) / h;
    return x * (1 + 2 * s) * (1 - s) ** 2 + h * m[i] * s * (1 - s) ** 2 + y * s * s * (3 - 2 * s) + h * m[(i + 1) % n] * s * s * (s - 1);
  };
}
