export const TAU = Math.PI * 2;
export const LOOP = 10;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => { const s = clamp((x - a) / (b - a)); return s * s * s * (s * (s * 6 - 15) + 10); };
export const mix = (a, b, s) => a + (b - a) * s;
export const backOut = (s, k = 1.5) => 1 + (k + 1) * (s - 1) ** 3 + k * (s - 1) ** 2;

/** Seeded random numbers (mulberry32). */
export function seeded(a) {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

/** Smooth looping curve through [time, value] keys: no overshoot, no corner at the seam. */
export function track(...keys) {
  const n = keys.length;
  const at = (i) => { const w = Math.floor(i / n); const k = keys[i - w * n]; return [k[0] + w * LOOP, k[1]]; };
  const slope = (i) => {
    const [a, b, c] = [at(i - 1), at(i), at(i + 1)];
    const l = (b[1] - a[1]) / (b[0] - a[0]);
    const r = (c[1] - b[1]) / (c[0] - b[0]);
    return l * r <= 0 ? 0 : (2 * l * r) / (l + r);
  };
  return (t) => {
    let i = n - 1;
    while (i >= 0 && keys[i][0] > t) i--;
    const [t0, a] = at(i);
    const [t1, b] = at(i + 1);
    const h = t1 - t0;
    const s = (t - t0) / h;
    const s2 = s * s;
    const s3 = s2 * s;
    return a * (2 * s3 - 3 * s2 + 1) + slope(i) * h * (s3 - 2 * s2 + s) + b * (3 * s2 - 2 * s3) + slope(i + 1) * h * (s3 - s2);
  };
}

/** Quintic from (y0, at rest) to (y1, at rest, acceleration a1) within T seconds. */
export function quintic(y0, y1, a1, T, x) {
  const s = clamp(x / T);
  const d = y1 - y0;
  const k = (a1 * T * T) / 2;
  return y0 + s ** 3 * (10 * d + k) + s ** 4 * (-15 * d - 2 * k) + s ** 5 * (6 * d + k);
}
