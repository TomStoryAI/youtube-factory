/** 100 cats in four colours on a round floor that breaks away tile by tile. The last cat wins for its colour. */
import { random } from '../race/physics.mjs';

export const FLOOR = { x: 540, y: 1010, r: 490, tile: 98, cat: 30, warn: 0.9 };
export const COLOURS = ['orange', 'grey', 'white', 'black'];
const FPS = 60;
const STEPS = 4;
const SPAN = 5; // tiles from the middle to the edge

const key = (x, y) => (y + SPAN) * (SPAN * 2 + 1) + x + SPAN;
/** Square tiles whose middle lies on the round floor. */
export const TILES = [];
for (let y = -SPAN; y <= SPAN; y++)
  for (let x = -SPAN; x <= SPAN; x++)
    if (Math.hypot(x, y) * FLOOR.tile < FLOOR.r) TILES.push({ x, y, id: key(x, y) });
export const tileAt = (x, y) => key(Math.round(x / FLOOR.tile), Math.round(y / FLOOR.tile));

export function survive(seed, limit = 45) {
  const rand = random(seed);
  const gone = new Map(TILES.map(({ id }) => [id, Number.POSITIVE_INFINITY]));
  const cats = [];
  for (let i = 0; i < 100; i++) {
    // Evenly spread over the floor, colours in turn.
    const [d, a] = [Math.sqrt((i + 0.5) / 100) * (FLOOR.r - 50), i * 2.39996];
    const way = rand() * Math.PI * 2;
    cats.push({ x: Math.cos(a) * d, y: Math.sin(a) * d, way, fell: null, who: i % 4 });
  }
  const frames = [];
  const events = [];
  let next = 2.2;
  let broken = 0;
  let winner = null;
  let end = limit;
  const solid = (x, y, t) => (gone.get(tileAt(x, y)) ?? -1) > t;
  for (let f = 0; f / FPS < end; f++) {
    const t = f / FPS;
    frames.push(cats.flatMap((c) => [Math.round(c.x), Math.round(c.y)]));
    const alive = cats.filter((c) => c.fell === null);
    if (t >= next && winner === null) {
      const left = TILES.filter(({ id }) => gone.get(id) === Number.POSITIVE_INFINITY);
      if (left.length > 1) {
        // Any tile can go; the last ones follow each other more slowly.
        const tile = left[Math.floor(rand() * left.length)];
        gone.set(tile.id, t + FLOOR.warn);
        events.push({
          t: t + FLOOR.warn,
          kind: 'crack',
          x: tile.x * FLOOR.tile,
          y: 0,
          id: tile.id,
        });
        broken++;
      }
      next = t + Math.max(0.2, 0.62 - broken * 0.022) + (left.length < 9 ? 0.3 : 0);
    }
    const speed = (165 + t * 7) / FPS / STEPS;
    for (let s = 0; s < STEPS && winner === null; s++) {
      for (const c of alive) {
        if (c.fell !== null) continue;
        c.way += (rand() - 0.5) * 0.16;
        const look = 58;
        const [lx, ly] = [c.x + Math.cos(c.way) * look, c.y + Math.sin(c.way) * look];
        // Most of the time a cat looks where it walks.
        if (!solid(lx, ly, t) && rand() < 0.5) c.way += 0.5 + rand() * 0.8;
        c.x += Math.cos(c.way) * speed;
        c.y += Math.sin(c.way) * speed;
      }
      for (let i = 0; i < alive.length; i++)
        for (let j = i + 1; j < alive.length; j++) {
          const [a, b] = [alive[i], alive[j]];
          const [dx, dy] = [a.x - b.x, a.y - b.y];
          const d = Math.hypot(dx, dy);
          if (d >= FLOOR.cat * 2 || d === 0) continue;
          const push = (FLOOR.cat * 2 - d) * 0.25;
          a.x += (dx / d) * push;
          a.y += (dy / d) * push;
          b.x -= (dx / d) * push;
          b.y -= (dy / d) * push;
        }
    }
    let standing = alive.length;
    for (const c of alive) {
      if (standing === 1 || solid(c.x, c.y, t)) continue;
      c.fell = t;
      standing--;
      events.push({ t, kind: 'fall', x: c.x, y: c.y, who: c.who, left: standing });
      if (!cats.some((o) => o.who === c.who && o.fell === null))
        events.push({ t, kind: 'out', x: 0, y: 0, who: c.who });
    }
    if (standing === 1 && winner === null) {
      winner = cats.findIndex((c) => c.fell === null);
      end = Math.min(limit, t + 2.9);
      events.push({ t, kind: 'win', x: 0, y: 0, who: cats[winner].who });
    }
  }
  return {
    seconds: frames.length / FPS,
    frames,
    events: events.sort((a, b) => a.t - b.t),
    winner,
    cats: cats.map(({ who, fell }) => ({ who, fell })),
    gone: Object.fromEntries([...gone].filter(([, t]) => t < 1e6)),
  };
}
