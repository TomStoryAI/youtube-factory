/**
 * Every bounce adds a cat. The picture and the sound run the same world, each for itself, so it uses only
 * plus, minus, times and divide: those give the same result in Node and in Chrome.
 */
import { random } from '../race/physics.mjs';

export const BOX = { left: 30, right: 1050, top: 430, bottom: 1640 };
export const GOAL = 10_000;
export const STEP = 1 / 120;
const SPEED = 610;
const DOG_AT = 700; // this one is no cat

/** Big at first, small enough later that the box never looks empty or clogged. */
export const sizeFor = (count) => Math.max(15, Math.min(105, 620 / Math.sqrt(count + 30)));

export function crowd(seed) {
  const rand = random(seed);
  const world = { t: 0, x: [380], y: [760], vx: [470], vy: [390], born: [-1], full: null };
  /** One step; calls bounce(x, y, count) for each new cat. */
  world.step = (bounce) => {
    const { x, y, vx, vy, born } = world;
    world.t += STEP;
    if (world.full !== null) return;
    const r = sizeFor(x.length);
    const [l, rt, tp, b] = [BOX.left + r, BOX.right - r, BOX.top + r, BOX.bottom - r];
    for (let i = 0, n = x.length; i < n; i++) {
      x[i] += vx[i] * STEP;
      y[i] += vy[i] * STEP;
      let hit = false;
      if ((x[i] < l && vx[i] < 0) || (x[i] > rt && vx[i] > 0)) {
        vx[i] = -vx[i];
        hit = true;
      }
      if ((y[i] < tp && vy[i] < 0) || (y[i] > b && vy[i] > 0)) {
        vy[i] = -vy[i];
        hit = true;
      }
      if (!hit || x.length >= GOAL) continue;
      // The new one flies off at its own angle, away from the wall.
      const share = 0.25 + rand() * 0.5;
      const other = 1 - share;
      const long = 1 / Math.sqrt(share * share + other * other);
      const sx = Math.abs(vx[i]) < 1 || rand() < 0.5 ? -Math.sign(vx[i] || 1) : Math.sign(vx[i]);
      const sy = rand() < 0.5 ? -Math.sign(vy[i] || 1) : Math.sign(vy[i]);
      const inX = x[i] < l + 2 ? 1 : x[i] > rt - 2 ? -1 : sx;
      const inY = y[i] < tp + 2 ? 1 : y[i] > b - 2 ? -1 : sy;
      x.push(x[i]);
      y.push(y[i]);
      vx.push(inX * share * long * SPEED);
      vy.push(inY * other * long * SPEED);
      born.push(world.t);
      bounce?.(x[i], y[i], x.length);
    }
    if (x.length >= GOAL) world.full = world.t;
  };
  return world;
}
export const isDog = (i) => i === DOG_AT;

/** Only what the sound needs; the picture runs the world again. */
export function cats(seed) {
  const world = crowd(seed);
  const events = [];
  const counts = [];
  while (world.full === null && world.t < 60) {
    if (Math.round(world.t * 120) % 12 === 0) counts.push(world.x.length);
    const t = world.t;
    let loud = 0;
    world.step((x, y, count) => {
      // Later hundreds are born in one step: three of them are enough for the ear.
      if (loud++ < (count < 60 ? 9 : 1)) events.push({ t, kind: 'wall', x: x - 540, y, count });
    });
  }
  const t = world.full;
  events.push({ t, kind: 'win', x: 0, y: 0 });
  return { seconds: Math.round((t + 3.4) * 60) / 60, seedOfWorld: seed, events, counts, winner: 0 };
}
