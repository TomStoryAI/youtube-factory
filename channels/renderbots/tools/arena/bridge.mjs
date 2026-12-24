#!/usr/bin/env node
// Statics of the bridges from bridge.md: the heaviest truck each design carries and the beam that fails first.
// Usage: node tools/arena/bridge.mjs <designs dir> <out.json>
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SPAN = 12;
export const ROAD = Array.from({ length: SPAN / 2 }, (_, i) => [i * 2, 0, i * 2 + 2, 0]);
const G = 9.81;
const length = ([a, b, c, d]) => Math.hypot(c - a, d - b);
const key = (x, z) => `${Math.round(x * 100)},${Math.round(z * 100)}`;

/** What a beam holds in kN. */
export const limit = (l, pulled) => (pulled ? 200 : Math.min(200, 800 / (l * l)));

export function faults(beams) {
  const bad = [];
  const total = beams.reduce((sum, b) => sum + length(b), 0);
  if (total > 40.05) bad.push(`${total.toFixed(2)} of beams`);
  beams.forEach((b, i) => {
    const outside =
      [b[0], b[2]].some((x) => x < -0.001 || x > 12.001) ||
      [b[1], b[3]].some((z) => z < -3.001 || z > 5.001);
    if (b.length !== 4 || !b.every(Number.isFinite)) bad.push(`beam ${i + 1} is no beam`);
    else if (length(b) > 4.01 || length(b) < 0.01)
      bad.push(`beam ${i + 1} is ${length(b).toFixed(2)} long`);
    else if (outside) bad.push(`beam ${i + 1} leaves the space`);
  });
  return bad;
}

/** Solves A x = b for several b at once; null when the bridge can fold up. */
function solve(A, B) {
  const n = A.length;
  const M = A.map((row, i) => [...row, ...B[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    if (Math.abs(M[p][c]) < 1e-7) return null;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < n; r++) {
      if (r === c || M[r][c] === 0) continue;
      const f = M[r][c] / M[c][c];
      for (let k = c; k < M[r].length; k++) M[r][k] -= f * M[c][k];
    }
  }
  return M.map((row, i) => row.slice(n).map((v) => v / row[i]));
}

/** What every beam carries per kN of truck, for every place of the front axle; null when the bridge folds. */
function loads(own, step) {
  const beams = [...ROAD, ...own];
  const ids = new Map();
  const nodes = [];
  const at = (x, z) => {
    const k = key(x, z);
    if (!ids.has(k)) {
      ids.set(k, nodes.length);
      nodes.push([x, z]);
    }
    return ids.get(k);
  };
  const ends = beams.map((b) => [at(b[0], b[1]), at(b[2], b[3])]);
  const free = [];
  nodes.forEach(([x, z], i) => {
    if (key(x, z) === key(0, 0)) return;
    free.push(i * 2);
    if (key(x, z) !== key(SPAN, 0)) free.push(i * 2 + 1);
  });
  const slot = new Map(free.map((d, i) => [d, i]));
  const K = free.map(() => free.map(() => 0));
  const rows = beams.map((b, i) => {
    const l = length(b);
    const [c, s] = [(b[2] - b[0]) / l, (b[3] - b[1]) / l];
    const [p, q] = ends[i];
    const dofs = [
      [p * 2, -c],
      [p * 2 + 1, -s],
      [q * 2, c],
      [q * 2 + 1, s],
    ];
    return { l, dofs };
  });
  for (const { l, dofs } of rows)
    for (const [d, v] of dofs)
      for (const [e, w] of dofs)
        if (slot.has(d) && slot.has(e)) K[slot.get(d)][slot.get(e)] += (v * w) / l;
  // One unit load down on every road joint; every truck is a mix of these.
  const joints = Array.from({ length: 7 }, (_, i) => at(i * 2, 0));
  const B = free.map((d) => joints.map((j) => (d === j * 2 + 1 ? -1 : 0)));
  const moves = solve(K, B);
  if (!moves) return null;
  const move = (d, j) => (slot.has(d) ? moves[slot.get(d)][j] : 0);
  const unit = rows.map(({ l, dofs }) =>
    joints.map((_, j) => dofs.reduce((sum, [d, v]) => sum + v * move(d, j), 0) / l),
  );
  const places = [];
  for (let front = 0; front <= SPAN + 2 + 1e-9; front += step) {
    const share = joints.map(() => 0);
    for (const x of [front, front - 2]) {
      if (x < 0 || x > SPAN) continue;
      const i = Math.min(5, Math.floor(x / 2));
      share[i] += 0.5 * (1 - (x / 2 - i));
      share[i + 1] += 0.5 * (x / 2 - i);
    }
    const forces = unit.map((u) => u.reduce((sum, v, j) => sum + v * share[j], 0));
    places.push({ front: Number(front.toFixed(2)), forces });
  }
  return { places, lengths: rows.map((r) => r.l) };
}

/** Heaviest truck in tonnes, with the beam that fails and where the front axle is then. */
export function carry(own, step = 0.05) {
  const all = loads(own, step);
  if (!all) return { tonnes: 0, folds: true };
  let best = { kn: Number.POSITIVE_INFINITY };
  for (const { front, forces } of all.places)
    forces.forEach((force, beam) => {
      if (Math.abs(force) < 1e-9) return;
      const kn = limit(all.lengths[beam], force > 0) / Math.abs(force);
      if (kn < best.kn - 1e-9) best = { kn, beam, front, pulled: force > 0 };
    });
  const tonnes = Number((best.kn / G).toFixed(2));
  return { tonnes, beam: best.beam, front: best.front, pulled: best.pulled };
}

/** The first beam a truck of this weight breaks and the front axle's place then; null when it gets across. */
export function breakAt(own, tonnes, step = 0.05) {
  const all = loads(own, step);
  if (!all) return { beam: 2, front: 1 };
  for (const { front, forces } of all.places) {
    const over = forces.map((f, i) => (Math.abs(f) * tonnes * G) / limit(all.lengths[i], f > 0));
    const beam = over.indexOf(Math.max(...over));
    if (over[beam] > 1) return { beam, front };
  }
  return null;
}

function main() {
  const [src, out] = process.argv.slice(2).map((p) => resolve(p));
  const result = {};
  const files = readdirSync(src).filter((f) => f.endsWith('.json'));
  for (const file of files.sort()) {
    const beams = JSON.parse(readFileSync(join(src, file), 'utf8')).design?.beams ?? [];
    const bad = beams.length ? faults(beams) : ['no design'];
    const score = bad.length ? { tonnes: null } : carry(beams);
    const steel = Number(beams.reduce((sum, b) => sum + length(b), 0).toFixed(2));
    result[file.slice(0, -5)] = { ...score, faults: bad, steel, beams };
    const line = { ...score, steel, count: beams.length, faults: bad.slice(0, 3) };
    console.log(file, JSON.stringify(line));
  }
  writeFileSync(out, `${JSON.stringify(result, null, 1)}\n`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
