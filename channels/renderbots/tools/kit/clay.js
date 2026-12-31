/** Soft bodies from a few lumps that grow into each other, like clay; one closed skin with colours. */
import * as THREE from 'three';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const rot = new THREE.Matrix4();
/** A lump: middle, half sizes, colour; turn: angles; melt: how softly it grows into the rest; cut: it takes away instead. */
export const lump = (at, size, colour, { turn = [0, 0, 0], melt, cut = false } = {}) => {
  rot.makeRotationFromEuler(new THREE.Euler(...turn)).invert();
  const e = rot.elements;
  const s = Array.isArray(size) ? size : [size, size, size];
  const reach = Math.max(...s);
  const flat = turn.every((x) => x === 0);
  return {
    colour: new THREE.Color(colour),
    melt,
    cut,
    low: at.map((x) => x - reach),
    high: at.map((x) => x + reach),
    d(x, y, z) {
      let [a, b, c] = [x - at[0], y - at[1], z - at[2]];
      if (!flat)
        [a, b, c] = [
          e[0] * a + e[4] * b + e[8] * c,
          e[1] * a + e[5] * b + e[9] * c,
          e[2] * a + e[6] * b + e[10] * c,
        ];
      const k0 = Math.hypot(a / s[0], b / s[1], c / s[2]);
      const k1 = Math.hypot(a / s[0] ** 2, b / s[1] ** 2, c / s[2] ** 2);
      return k1 < 1e-9 ? -Math.min(...s) : (k0 * (k0 - 1)) / k1;
    },
  };
};
/** A limb between two points, thick and thin. */
export const limb = (a, b, ra, rb, colour, { melt, cut = false } = {}) => {
  const way = b.map((x, i) => x - a[i]);
  const long = way.reduce((s, x) => s + x * x, 0);
  const r = Math.max(ra, rb);
  return {
    colour: new THREE.Color(colour),
    melt,
    cut,
    low: a.map((x, i) => Math.min(x, b[i]) - r),
    high: a.map((x, i) => Math.max(x, b[i]) + r),
    d(x, y, z) {
      const [p, q, s] = [x - a[0], y - a[1], z - a[2]];
      const u = clamp((p * way[0] + q * way[1] + s * way[2]) / long);
      return Math.hypot(p - u * way[0], q - u * way[1], s - u * way[2]) - ra - (rb - ra) * u;
    },
  };
};
/**
 * step: size of a cell; melt: how softly lumps grow together; paint(p, colour) may change the colour of a point.
 * Answers a geometry with normals and colours.
 */
export function clay(lumps, { step = 0.04, melt = 0.08, paint } = {}) {
  const solid = lumps.filter((l) => !l.cut);
  const holes = lumps.filter((l) => l.cut);
  const pad = step * 2.5 + melt * 0.4;
  const low = [0, 1, 2].map((i) => Math.min(...solid.map((l) => l.low[i])) - pad);
  const high = [0, 1, 2].map((i) => Math.max(...solid.map((l) => l.high[i])) + pad);
  const n = low.map((x, i) => Math.ceil((high[i] - x) / step) + 1);
  const field = (x, y, z) => {
    let d = 1e9;
    for (const l of solid) {
      const e = l.d(x, y, z);
      const k = l.melt ?? melt;
      const h = Math.max(k - Math.abs(d - e), 0) / k;
      d = Math.min(d, e) - h * h * k * 0.25;
    }
    for (const l of holes) {
      const e = -l.d(x, y, z);
      const k = l.melt ?? melt * 0.4;
      const h = Math.max(k - Math.abs(d - e), 0) / k;
      d = Math.max(d, e) + h * h * k * 0.25;
    }
    return d;
  };
  const f = new Float32Array(n[0] * n[1] * n[2]);
  const id = (i, j, k) => i + n[0] * (j + n[1] * k);
  for (let k = 0; k < n[2]; k++)
    for (let j = 0; j < n[1]; j++)
      for (let i = 0; i < n[0]; i++)
        f[id(i, j, k)] = field(low[0] + i * step, low[1] + j * step, low[2] + k * step);
  const spot = new Int32Array(f.length).fill(-1);
  const at = [];
  for (let k = 0; k < n[2] - 1; k++)
    for (let j = 0; j < n[1] - 1; j++)
      for (let i = 0; i < n[0] - 1; i++) {
        let [x, y, z, c] = [0, 0, 0, 0];
        for (const [a, b] of EDGES) {
          const fa = f[id(i + a[0], j + a[1], k + a[2])];
          const fb = f[id(i + b[0], j + b[1], k + b[2])];
          if (fa < 0 === fb < 0) continue;
          const u = fa / (fa - fb);
          x += a[0] + (b[0] - a[0]) * u;
          y += a[1] + (b[1] - a[1]) * u;
          z += a[2] + (b[2] - a[2]) * u;
          c++;
        }
        if (!c) continue;
        spot[id(i, j, k)] = at.length / 3;
        at.push(
          low[0] + (i + x / c) * step,
          low[1] + (j + y / c) * step,
          low[2] + (k + z / c) * step,
        );
      }
  const index = [];
  const quad = (a, b, c, d, turn) => {
    if (turn) index.push(a, c, b, a, d, c);
    else index.push(a, b, c, a, c, d);
  };
  for (let k = 1; k < n[2] - 1; k++)
    for (let j = 1; j < n[1] - 1; j++)
      for (let i = 1; i < n[0] - 1; i++) {
        const here = f[id(i, j, k)] < 0;
        const cell = (a, b, c) => spot[id(i - a, j - b, k - c)];
        if (here !== f[id(i + 1, j, k)] < 0)
          quad(cell(0, 1, 1), cell(0, 0, 1), cell(0, 0, 0), cell(0, 1, 0), !here);
        if (here !== f[id(i, j + 1, k)] < 0)
          quad(cell(1, 0, 1), cell(1, 0, 0), cell(0, 0, 0), cell(0, 0, 1), !here);
        if (here !== f[id(i, j, k + 1)] < 0)
          quad(cell(1, 1, 0), cell(0, 1, 0), cell(0, 0, 0), cell(1, 0, 0), !here);
      }
  const normal = [];
  const colours = [];
  const c = new THREE.Color();
  const p = new THREE.Vector3();
  const h = step * 0.5;
  for (let i = 0; i < at.length; i += 3) {
    p.set(at[i], at[i + 1], at[i + 2]);
    const g = [
      field(p.x + h, p.y, p.z) - field(p.x - h, p.y, p.z),
      field(p.x, p.y + h, p.z) - field(p.x, p.y - h, p.z),
      field(p.x, p.y, p.z + h) - field(p.x, p.y, p.z - h),
    ];
    const l = Math.hypot(...g) || 1;
    normal.push(g[0] / l, g[1] / l, g[2] / l);
    const near = solid.map((x) => x.d(p.x, p.y, p.z));
    const least = Math.min(...near);
    let all = 0;
    c.setRGB(0, 0, 0);
    solid.forEach((x, j) => {
      const w = Math.exp((-(near[j] - least) / step) * 1.1);
      all += w;
      c.r += x.colour.r * w;
      c.g += x.colour.g * w;
      c.b += x.colour.b * w;
    });
    c.multiplyScalar(1 / all);
    // Where something was taken away its own colour shows.
    for (const x of holes) {
      const d = x.d(p.x, p.y, p.z);
      if (d < step * 0.9) c.lerp(x.colour, clamp(1 - d / (step * 0.9)));
    }
    paint?.(p, c);
    colours.push(c.r, c.g, c.b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  g.setIndex(index);
  return g;
}
const CORNERS = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [i & 1, (i >> 1) & 1, i >> 2]);
const EDGES = CORNERS.flatMap((a, i) =>
  CORNERS.slice(i + 1)
    .filter((b) => a.reduce((s, x, j) => s + Math.abs(x - b[j]), 0) === 1)
    .map((b) => [a, b]),
);
/** Colours of a clay geometry as the paint of furry(). */
export const own = (g) => {
  const c = g.attributes.color.array.slice();
  let i = 0;
  return () => new THREE.Color().fromArray(c, 3 * i++);
};
