#!/usr/bin/env node
/**
 * Rolls the dice: the same room with the ball a hair further back each time, and what one sees of the cat at the end.
 * node tools/tilt/takes.mjs 1 2 3 4   → a list with the deepest clipping of each take; write the number of the best one into TAKE and the push of a marble into NUDGE (model.mjs)
 */
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { turn } from './bake.mjs';
import { clips, covers } from './clip.mjs';
import { CAT, STOP } from './model.mjs';

const BIG = /^(table|chair|sofa|piano|plant|lamp|bowl)/;
if (!isMainThread) {
  parentPort.on('message', async (take) => {
    const { things, hits, total } = await turn({ take });
    const all = new Float32Array(things.length * total * 7);
    things.forEach((t, i) => {
      all.set(t.track, i * total * 7);
    });
    const [worst] = await clips(all, total);
    const face = (await covers(all, total))
      .slice(0, 3)
      .map((c) => `${c.by} ${c.from.toFixed(1)}-${c.to.toFixed(1)}`);
    // Big things between her and the lens, when everything has come to rest.
    const hides = things.filter(({ id, track }) => {
      const [x, y, z] = track.slice(-7);
      return BIG.test(id) && Math.abs(x - CAT[0]) < 1.9 && y < 2.6 && z > -0.4;
    });
    const rolls = hits.filter(
      ([t, id, , x]) =>
        /^marble/.test(id) &&
        t > STOP + 0.35 &&
        t < STOP + 1.1 &&
        Math.abs(x * 4.6 - CAT[0]) < 0.95,
    );
    parentPort.postMessage({
      take,
      clip: `${worst.deep.toFixed(2)} ${worst.pair}`,
      face: face.join(', '),
      hides: hides.map((t) => t.id),
      rolls: rolls.map(([t, id, hard, x, y]) => `${t} ${id} ${hard} x${x} y${y}`).slice(0, 5),
    });
  });
} else {
  const list = process.argv.slice(2).map(Number);
  for (let i = 0; i < 4; i++) {
    const w = new Worker(new URL(import.meta.url), { workerData });
    const go = () => (list.length ? w.postMessage(list.shift()) : w.terminate());
    w.on('message', ({ take, clip, face, hides, rolls }) => {
      console.log(
        take,
        clip,
        '| face:',
        face,
        '|',
        hides.length ? `hidden by ${hides.join()}` : 'SEEN',
        '|',
        rolls.join(' ; '),
      );
      go();
    });
    go();
  }
}
