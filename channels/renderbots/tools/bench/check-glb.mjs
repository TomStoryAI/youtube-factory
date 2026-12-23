#!/usr/bin/env node
// Checks a machine.glb against task.md: four checks per part (name, closed
// solid, size and place, volume), measured from the file itself.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const TAU = Math.PI * 2;

/** Area of the overlap of two circles (radii a and b, centres d apart). */
function lens(a, b, d) {
  const p = Math.acos((d * d + a * a - b * b) / (2 * d * a));
  const q = Math.acos((d * d + b * b - a * a) / (2 * d * b));
  return a * a * (p - Math.sin(2 * p) / 2) + b * b * (q - Math.sin(2 * q) / 2);
}

const box = (x0, x1, y0, y1, z0, z1) => ({
  min: [x0, y0, z0],
  max: [x1, y1, z1],
  volume: (x1 - x0) * (y1 - y0) * (z1 - z0),
});
const ramp = (xa, za, xb, zb) => ({
  min: [Math.min(xa, xb), -0.5, Math.min(za, zb) - 0.25],
  max: [Math.max(xa, xb), 0.5, Math.max(za, zb) + 0.2],
  volume: Math.abs(xa - xb) * (1.0 * 0.45 - 0.64 * 0.2),
});

export const SPEC = {
  base: box(-4.2, 6.3, -1, 1, 0, 0.4),
  post_left: box(-1.65, -1.35, 0.5, 0.8, 0.4, 5.6),
  post_right: box(2.85, 3.15, 0.5, 0.8, 0.4, 7.05),
  ramp_1: ramp(0.7, 5.5, -2.9, 5.05),
  ramp_2: ramp(-3.8, 4.15, -0.6, 3.7),
  ramp_3: ramp(0.2, 2.78, -2.9, 2.35),
  ramp_4: ramp(-3.8, 1.47, 3.0, 1.2),
  wheel: {
    // A notch sits on each of the four extreme points, so the outline ends
    // where the notch meets the rim.
    min: [0.523, -0.35, 1.523],
    max: [5.477, 0.35, 6.477],
    volume:
      0.7 *
      (Math.PI * 2.5 ** 2 - 12 * lens(2.5, 0.34, 2.5) - 6 * Math.PI * 0.45 ** 2 - Math.PI * 0.04),
  },
  axle: { min: [2.82, -0.6, 3.82], max: [3.18, 0.6, 4.18], volume: Math.PI * 0.18 ** 2 * 1.2 },
  guard: {
    min: [3, -0.5, 0.95],
    max: [6.05, 0.5, 7.05],
    volume: (Math.PI / 2) * (3.05 ** 2 - 2.85 ** 2),
  },
  marble: {
    min: [2.7, -0.3, 6.2],
    max: [3.3, 0.3, 6.8],
    volume: (2 * TAU * 0.3 ** 3) / 3,
  },
};

const SIZE_TOLERANCE = 0.03;
const VOLUME_TOLERANCE = 0.03;
const COMPONENTS = {
  5120: Int8Array,
  5121: Uint8Array,
  5122: Int16Array,
  5123: Uint16Array,
  5125: Uint32Array,
  5126: Float32Array,
};

function multiply(a, b) {
  const out = new Array(16).fill(0);
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++)
      for (let k = 0; k < 4; k++) out[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
  return out;
}

function nodeMatrix(node) {
  if (node.matrix) return node.matrix;
  const [x, y, z, w] = node.rotation ?? [0, 0, 0, 1];
  const [sx, sy, sz] = node.scale ?? [1, 1, 1];
  const [tx, ty, tz] = node.translation ?? [0, 0, 0];
  return [
    (1 - 2 * (y * y + z * z)) * sx,
    2 * (x * y + z * w) * sx,
    2 * (x * z - y * w) * sx,
    0,
    2 * (x * y - z * w) * sy,
    (1 - 2 * (x * x + z * z)) * sy,
    2 * (y * z + x * w) * sy,
    0,
    2 * (x * z + y * w) * sz,
    2 * (y * z - x * w) * sz,
    (1 - 2 * (x * x + y * y)) * sz,
    0,
    tx,
    ty,
    tz,
    1,
  ];
}

/** Reads every mesh node of a GLB as Z-up triangles: `{ name: number[][][] }`. */
export function readGlb(buffer) {
  if (buffer.toString('latin1', 0, 4) !== 'glTF') throw new Error('not a GLB file');
  const jsonLength = buffer.readUInt32LE(12);
  const gltf = JSON.parse(buffer.toString('utf8', 20, 20 + jsonLength));
  const bin = buffer.subarray(20 + jsonLength + 8);
  const accessor = (index, width) => {
    const a = gltf.accessors[index];
    const view = gltf.bufferViews[a.bufferView];
    const Type = COMPONENTS[a.componentType];
    const size = Type.BYTES_PER_ELEMENT;
    const stride = view.byteStride ?? size * width;
    const start = (view.byteOffset ?? 0) + (a.byteOffset ?? 0);
    const rows = [];
    for (let i = 0; i < a.count; i++) {
      const at = start + i * stride;
      const bytes = Uint8Array.prototype.slice.call(bin, at, at + size * width);
      rows.push([...new Type(bytes.buffer, bytes.byteOffset, width)]);
    }
    return rows;
  };
  const parts = {};
  const visit = (index, parent) => {
    const node = gltf.nodes[index];
    const m = multiply(parent, nodeMatrix(node));
    if (node.mesh !== undefined) {
      const triangles = [];
      for (const primitive of gltf.meshes[node.mesh].primitives) {
        const points = accessor(primitive.attributes.POSITION, 3).map(([x, y, z]) => {
          const g = [0, 1, 2].map((r) => m[r] * x + m[4 + r] * y + m[8 + r] * z + m[12 + r]);
          return [g[0], -g[2], g[1]];
        });
        const order =
          primitive.indices === undefined
            ? points.map((_, i) => i)
            : accessor(primitive.indices, 1).map((row) => row[0]);
        for (let i = 0; i + 2 < order.length; i += 3) {
          triangles.push([points[order[i]], points[order[i + 1]], points[order[i + 2]]]);
        }
      }
      const name = node.name ?? gltf.meshes[node.mesh].name ?? `node_${index}`;
      parts[name] = (parts[name] ?? []).concat(triangles);
    }
    for (const child of node.children ?? []) visit(child, m);
  };
  const identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  for (const root of gltf.scenes[gltf.scene ?? 0].nodes) visit(root, identity);
  return parts;
}

/** Closed solid: every directed edge is matched by its reverse. */
export function isClosed(triangles) {
  const key = (p) => p.map((v) => Math.round(v * 1e4)).join(',');
  const edges = new Map();
  for (const triangle of triangles) {
    const [a, b, c] = triangle.map(key);
    if (a === b || b === c || a === c) continue;
    for (const [from, to] of [
      [a, b],
      [b, c],
      [c, a],
    ]) {
      const forward = from < to;
      const id = forward ? `${from}|${to}` : `${to}|${from}`;
      edges.set(id, (edges.get(id) ?? 0) + (forward ? 1 : -1));
    }
  }
  return edges.size > 0 && [...edges.values()].every((balance) => balance === 0);
}

export function measure(triangles) {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  let volume = 0;
  for (const [a, b, c] of triangles) {
    for (const p of [a, b, c]) {
      for (let i = 0; i < 3; i++) {
        min[i] = Math.min(min[i], p[i]);
        max[i] = Math.max(max[i], p[i]);
      }
    }
    volume +=
      (a[0] * (b[1] * c[2] - b[2] * c[1]) -
        a[1] * (b[0] * c[2] - b[2] * c[0]) +
        a[2] * (b[0] * c[1] - b[1] * c[0])) /
      6;
  }
  return { min, max, volume };
}

/** Runs all checks. Returns the score and one line per failed check. */
export function checkParts(parts) {
  const failed = [];
  let pass = 0;
  const check = (ok, message) => {
    if (ok) pass++;
    else failed.push(message);
  };
  for (const [name, want] of Object.entries(SPEC)) {
    const triangles = parts[name];
    check(Boolean(triangles), `${name}: missing`);
    if (!triangles) {
      failed.push(`${name}: not closed`, `${name}: size`, `${name}: volume`);
      continue;
    }
    const got = measure(triangles);
    check(isClosed(triangles), `${name}: not closed`);
    const off = Math.max(
      ...[0, 1, 2].flatMap((i) => [
        Math.abs(got.min[i] - want.min[i]),
        Math.abs(got.max[i] - want.max[i]),
      ]),
    );
    check(off <= SIZE_TOLERANCE, `${name}: size or place off by ${off.toFixed(3)}`);
    const ratio = got.volume / want.volume;
    check(Math.abs(ratio - 1) <= VOLUME_TOLERANCE, `${name}: volume ${(ratio * 100).toFixed(1)} %`);
  }
  const extra = Object.keys(parts).filter((name) => !SPEC[name]);
  return { pass, total: Object.keys(SPEC).length * 4, failed, extra };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = checkParts(readGlb(readFileSync(process.argv[2])));
  console.log(JSON.stringify(result, null, 2));
  if (result.failed.length > 0) process.exitCode = 1;
}
