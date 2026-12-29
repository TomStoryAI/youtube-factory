#!/usr/bin/env node
/**
 * Runs the test for every design, takes the best of three tries and records it for the film: node tools/egg/bake.mjs
 * Every design runs in a process of its own, because one takes about a minute.
 */
import { spawn } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { faults, finale, ready, run, THINGS } from '../arena/egg.mjs';
import { AIS, EPISODE, SECONDS } from './model.mjs';

const dir = join(EPISODE, 'work', 'designs');
const out = join('build', 'race', 'egg');
const only = process.argv[2];
await ready();
if (only) {
  // One design, its whole recording as a file.
  const { design } = JSON.parse(readFileSync(join(dir, only), 'utf8'));
  // The cat never leaves a piano on the shelf; what it does after the end does not count.
  const after = THINGS.filter(([n]) => n === 'piano');
  writeFileSync(join(out, `try-${only}`), JSON.stringify(run(design.bricks, { after })));
} else {
  mkdirSync(out, { recursive: true });
  const files = readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .sort();
  const tries = await Promise.all(
    files.map(async (file) => {
      const { design } = JSON.parse(readFileSync(join(dir, file), 'utf8'));
      const bad = faults(design?.bricks);
      if (bad.length) return { file, bricks: design?.bricks, faults: bad, held: -1 };
      const code = await new Promise((done) =>
        spawn(process.execPath, [fileURLToPath(import.meta.url), file], { stdio: 'inherit' }).on(
          'exit',
          done,
        ),
      );
      if (code !== 0) throw new Error(`${file} failed`);
      const r = JSON.parse(readFileSync(join(out, `try-${file}`), 'utf8'));
      return { file, bricks: design.bricks, faults: bad, held: r.held, moved: r.shift, r };
    }),
  );
  const show = { id: 'egg', seconds: SECONDS, tests: {} };
  show.tests.bare = run([], { things: THINGS.filter(([n]) => n === 'melon') });
  for (const { id } of AIS) {
    // More rounds win; with the same number, the egg that moved less.
    const best = tries
      .filter((t) => t.file.startsWith(id))
      .reduce((a, b) => ((b.held - a.held || a.moved - b.moved) > 0 ? b : a));
    best.best = true;
    show.tests[id] = { bricks: best.bricks, ...best.r };
  }
  // The test is over, and one egg is still whole. The cat does not accept that.
  const [loser, winner] = AIS.map(({ id }) => ({ ...show.tests[id], test: show.tests[id] }));
  if (winner.broken !== null)
    throw new Error('the film is made for an egg on the right that survives');
  const end = finale(
    { bricks: winner.bricks, last: winner.pictures.at(-1) },
    { bricks: loser.bricks, last: loser.pictures.at(-1) },
    AIS[1].x - AIS[0].x,
  );
  const [from, there] = [winner.pictures.length, loser.pictures.length];
  winner.test.pictures = [...winner.pictures, ...end.mine];
  winner.test.broken = end.broken === null ? null : from + end.broken;
  winner.test.rounds = [
    ...winner.rounds,
    { name: end.name, from, to: from + end.mine.length, lost: end.broken !== null },
  ];
  // What happens to the bricks of the neighbour meanwhile.
  loser.test.pictures = [...loser.pictures, ...end.theirs];
  loser.test.wreck = { from: there, to: there + end.theirs.length };
  const list = tries.map(({ r, ...t }) => ({
    ...t,
    rounds: r?.rounds.map(({ name, newtons, x, lost }) => ({ name, newtons, x, lost })),
  }));
  for (const t of list) console.log(t.file, 'held', t.held, 'moved', t.moved, t.best ? 'BEST' : '');
  writeFileSync(join(EPISODE, 'work', 'results.json'), `${JSON.stringify(list, null, 1)}\n`);
  writeFileSync(join(out, 'show.json'), JSON.stringify(show));
}
