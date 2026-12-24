#!/usr/bin/env node
// Film data for the bridges: heavier and heavier trucks cross; the beam that fails first (bridge.mjs) breaks,
// and the pieces fall as hinged bars with mass. The score comes from the statics alone, the fall is for the picture.
// Usage: node tools/arena/bridge_fall.mjs <bridge results.json> <out.json> <lane,lane> <tonnes,tonnes,...>
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { breakAt, ROAD } from './bridge.mjs';

export const FPS = 60;
const SPEED = 5;
const GAP = 1.2;
const SUB = 20;
const DT = 1 / FPS / SUB;
const FROM = -4;
const round = (v) => Math.round(v * 1000) / 1000;

/** One crossing. Returns pictures of all pieces and the truck, and the time of the break or null. */
export function crossing(own, tonnes, tail = 3) {
  const beams = [...ROAD, ...own];
  const fail = breakAt(own, tonnes);
  const nodes = [];
  const find = (x, z) => {
    let i = nodes.findIndex((n) => Math.hypot(n.x - x, n.z - z) < 0.01);
    if (i < 0) i = nodes.push({ x, z, px: x, pz: z, w: 1 / 150 }) - 1;
    return i;
  };
  const bars = beams.map(([a, b, c, d]) => [find(a, b), find(c, d)]);
  const start = find(0, 0);
  const end = find(12, 0);
  nodes[start].w = 0;
  // The broken beam becomes two halves; until the break they lie in one line.
  let pieces = bars.map(([a, b], i) => ({ a, b, road: i < ROAD.length, beam: i }));
  if (fail) {
    const [a, b] = bars[fail.beam];
    const mid = () => {
      const x = (nodes[a].x + nodes[b].x) / 2;
      const z = (nodes[a].z + nodes[b].z) / 2;
      return nodes.push({ x, z, px: x, pz: z, w: 1 / 60 }) - 1;
    };
    const road = fail.beam < ROAD.length;
    pieces = pieces.filter((p) => p.beam !== fail.beam);
    pieces.push({ a, b: mid(), road, beam: fail.beam }, { a: mid(), b, road, beam: fail.beam });
  }
  for (const p of pieces)
    p.l = Math.hypot(nodes[p.a].x - nodes[p.b].x, nodes[p.a].z - nodes[p.b].z);
  const wheel = (x) => ({ x, z: 0, px: x - SPEED * DT, pz: 0, w: 1 / (tonnes * 500) });
  const pictures = [];
  let truck = null;
  const breakTime = fail ? (fail.front - FROM) / SPEED : null;
  const total = fail ? breakTime + tail : (12 + 2 + 5 - FROM) / SPEED;
  const picture = (front, rear) =>
    pictures.push({
      pieces: pieces.map((p) =>
        [nodes[p.a].x, nodes[p.a].z, nodes[p.b].x, nodes[p.b].z].map(round),
      ),
      truck: [rear.x, rear.z, front.x, front.z].map(round),
    });
  for (let f = 0; f <= Math.round(total * FPS); f++) {
    const t = f / FPS;
    if (!fail || t < breakTime) {
      const x = FROM + SPEED * t;
      picture({ x, z: 0 }, { x: x - 2, z: 0 });
      continue;
    }
    truck ??= [wheel(FROM + SPEED * t), wheel(FROM + SPEED * t - 2)];
    for (let s = 0; s < SUB; s++) {
      const all = [...nodes, ...truck];
      for (const n of all) {
        if (n.w === 0) continue;
        const drag = n.z < -4.4 ? 0.997 : 0.9998;
        const [vx, vz] = [(n.x - n.px) * drag, (n.z - n.pz) * drag];
        [n.px, n.pz] = [n.x, n.z];
        n.x += vx;
        n.z += vz - (n.z < -4.4 ? 2 : 9.81) * DT * DT;
      }
      for (let k = 0; k < 25; k++) {
        const hold = (a, b, l) => {
          const [dx, dz] = [b.x - a.x, b.z - a.z];
          const d = Math.hypot(dx, dz) || 1e-9;
          const c = (d - l) / d / (a.w + b.w || 1);
          a.x += dx * c * a.w;
          a.z += dz * c * a.w;
          b.x -= dx * c * b.w;
          b.z -= dz * c * b.w;
        };
        for (const p of pieces) hold(nodes[p.a], nodes[p.b], p.l);
        hold(truck[0], truck[1], 2);
        // The right end lies on the bank until it is pulled off.
        const e = nodes[end];
        if (e.x > 11.6 && e.z < 0) e.z = 0;
        for (const w of truck) {
          if ((w.x <= 0 || w.x >= 12) && w.z < 0 && w.z > -0.4) w.z = 0;
          for (const p of pieces) {
            if (!p.road) continue;
            const [a, b] = [nodes[p.a], nodes[p.b]];
            const s01 = (w.x - a.x) / (b.x - a.x || 1e-9);
            if (s01 < 0 || s01 > 1) continue;
            const depth = a.z + (b.z - a.z) * s01 - w.z;
            if (depth <= 0 || depth > 0.7) continue;
            const sum = w.w + a.w * (1 - s01) ** 2 + b.w * s01 ** 2 || 1;
            w.z += (depth * w.w) / sum;
            a.z -= (depth * a.w * (1 - s01)) / sum;
            b.z -= (depth * b.w * s01) / sum;
          }
        }
        for (const n of [...nodes, ...truck]) {
          if (n.z < -5.6) n.z = -5.6;
          // Cliffs left and right of the gap.
          if (n.z < -0.3 && n.w > 0) n.x = Math.min(12, Math.max(0, n.x));
        }
      }
    }
    picture(truck[0], truck[1]);
  }
  return { pictures, breakTime, fail, count: pieces.length, roads: pieces.map((p) => p.road) };
}

function main() {
  const [src, out, lanes, weights] = process.argv.slice(2);
  const results = JSON.parse(readFileSync(src, 'utf8'));
  const film = { fps: FPS, trucks: weights.split(',').map(Number), lanes: {} };
  for (const lane of lanes.split(',')) {
    const runs = [];
    for (const tonnes of film.trucks) {
      const run = crossing(results[lane].beams, tonnes);
      runs.push({ tonnes, ...run });
      console.log(
        lane,
        tonnes,
        run.fail ? `breaks at ${run.breakTime.toFixed(2)} s, beam ${run.fail.beam}` : 'crosses',
      );
    }
    film.lanes[lane] = { capacity: results[lane].tonnes, runs };
  }
  film.gap = GAP;
  writeFileSync(out, JSON.stringify(film));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
