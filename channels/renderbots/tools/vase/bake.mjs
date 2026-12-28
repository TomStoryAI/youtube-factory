#!/usr/bin/env node
/** Runs the test for every design, picks the best of three tries and records it for the film: node tools/vase/bake.mjs */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { faults, ready, run } from '../arena/vase.mjs';
import { AIS, EPISODE, SECONDS } from './model.mjs';

/** More swipes wins; at a tie the vase that moved less during the last swipe it survived. */
export function better(a, b) {
  if (a.held !== b.held) return a.held > b.held;
  return a.moved < b.moved;
}

if (!isMainThread && workerData?.vase) {
  await ready();
  parentPort.postMessage(run(workerData.vase));
} else if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dir = join(EPISODE, 'work', 'designs');
  const test = (bricks) =>
    new Promise((done, fail) => {
      const w = new Worker(fileURLToPath(import.meta.url), { workerData: { vase: bricks } });
      w.once('message', done).once('error', fail);
    });
  const names = readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .sort();
  const tries = await Promise.all(
    names.map(async (file) => {
      const { design } = JSON.parse(readFileSync(join(dir, file), 'utf8'));
      const bad = faults(design?.bricks);
      if (bad.length) return { file, faults: bad, held: -1, moved: 0 };
      const r = await test(design.bricks);
      const moved = Math.abs(r.swipes[r.held - 1]?.x ?? 0);
      return { file, bricks: design.bricks, faults: bad, held: r.held, moved, r };
    }),
  );
  const show = { id: 'vase', seconds: SECONDS, tests: { bare: await test([]) } };
  for (const { id } of AIS) {
    const own = tries.filter((t) => t.file.startsWith(id));
    const best = own.reduce((a, b) => (better(b, a) ? b : a));
    best.best = true;
    show.tests[id] = { bricks: best.bricks, ...best.r };
  }
  const list = tries.map(({ r, ...t }) => ({ ...t, vase: r?.swipes.map((s) => s.x) }));
  for (const t of list)
    console.log(t.file, 'held', t.held, 'moved', t.moved, t.best ? 'BEST' : '', t.faults.join());
  writeFileSync(join(EPISODE, 'work', 'results.json'), `${JSON.stringify(list, null, 1)}\n`);
  const out = join('build', 'race', 'vase');
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, 'show.json'), JSON.stringify(show));
}
