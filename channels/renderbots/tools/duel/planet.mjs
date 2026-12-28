/** Four elements share a planet. Whoever takes land gets more sparks, the smallest is out at fixed times. */
import { random } from '../race/physics.mjs';

export const DISC = { x: 540, y: 1030, r: 480 };
export const GRID = 96;
export const CELL = (DISC.r * 2) / GRID;
export const ELEMENTS = ['FIRE', 'OCEAN', 'JUNGLE', 'ICE'];
/** Every few seconds one of them, drawn by lot, gets its disaster and takes a whole circle of land. */
export const SURGES = ['ERUPTION!', 'TSUNAMI!', 'OVERGROWTH!', 'BLIZZARD!'];
/** At these seconds the smallest one is swallowed by its neighbours. */
export const DEADLINES = [8, 15, 22];
export const SURGE = { every: 2.6, seconds: 0.55 };
export const FPS = 60;
const STEPS = 6;

const inside = (n) => {
  const [x, y] = [(n % GRID) + 0.5 - GRID / 2, Math.floor(n / GRID) + 0.5 - GRID / 2];
  return Math.hypot(x, y) < GRID / 2 - 0.4;
};
export const LAND = Array.from({ length: GRID * GRID }, (_, n) => n).filter(inside);
/** Quarters at the start: top right, bottom right, bottom left, top left. */
export const firstOwner = (n) => {
  const [right, low] = [n % GRID >= GRID / 2, Math.floor(n / GRID) >= GRID / 2];
  return right ? (low ? 1 : 0) : low ? 2 : 3;
};

export function war(seed, limit = 45) {
  const rand = random(seed);
  const land = new Int8Array(GRID * GRID).fill(-1);
  for (const n of LAND) land[n] = firstOwner(n);
  const size = [0, 0, 0, 0];
  for (const n of LAND) size[land[n]]++;
  const out = [null, null, null, null];
  const flips = [];
  const events = [];
  const frames = [];
  const shares = [];
  let sparks = [];
  const spawn = (who) => {
    const own = LAND.filter((n) => land[n] === who);
    const n = own[Math.floor(rand() * own.length)];
    const way = rand() * Math.PI * 2;
    sparks.push({
      who,
      x: ((n % GRID) + 0.5) * CELL - DISC.r,
      y: (Math.floor(n / GRID) + 0.5) * CELL - DISC.r,
      vx: Math.cos(way),
      vy: Math.sin(way),
    });
  };
  for (const who of [0, 1, 2, 3]) {
    spawn(who);
    spawn(who);
    spawn(who);
  }
  const cellAt = (x, y) => Math.floor((y + DISC.r) / CELL) * GRID + Math.floor((x + DISC.r) / CELL);
  let winner = null;
  let surge = null;
  let end = limit;
  for (let f = 0; f / FPS < end; f++) {
    const t = f / FPS;
    frames.push(sparks.flatMap((s) => [s.who, Math.round(s.x), Math.round(s.y)]));
    if (f % 6 === 0) shares.push(size.map((s) => s / LAND.length));
    const take = (n, who) => {
      const old = land[n];
      if (old < 0 || old === who) return false;
      land[n] = who;
      size[old]--;
      size[who]++;
      flips.push(f, n, who);
      return true;
    };
    if (f % Math.round(SURGE.every * FPS) === 0 && f > 0 && winner === null) {
      const alive = [0, 1, 2, 3].filter((who) => out[who] === null);
      const who = alive[Math.floor(rand() * alive.length)];
      const own = sparks.filter((s) => s.who === who);
      const { x, y } = own[Math.floor(rand() * own.length)];
      surge = { t, who, x, y, r: 150 + t * 4 };
      events.push({ ...surge, kind: 'surge' });
    }
    if (surge && t < surge.t + SURGE.seconds + 0.02) {
      const r = surge.r * Math.min(1, (t - surge.t) / SURGE.seconds);
      for (const n of LAND) {
        const x = ((n % GRID) + 0.5) * CELL - DISC.r - surge.x;
        const y = (Math.floor(n / GRID) + 0.5) * CELL - DISC.r - surge.y;
        const edge = Math.sin(Math.atan2(y, x) * 7 + surge.t) * 12;
        if (Math.hypot(x, y) < r + edge) take(n, surge.who);
      }
    }
    const speed = (430 + t * 16) / FPS / STEPS;
    for (let k = 0; k < STEPS; k++)
      for (const s of sparks) {
        const [nx, ny] = [s.x + s.vx * speed, s.y + s.vy * speed];
        if (Math.hypot(nx, ny) > DISC.r - CELL) {
          const d = Math.hypot(s.x, s.y);
          const vn = (s.vx * s.x + s.vy * s.y) / d;
          if (vn > 0) {
            s.vx -= (2 * vn * s.x) / d;
            s.vy -= (2 * vn * s.y) / d;
          }
          continue;
        }
        const n = cellAt(nx, ny);
        if (land[n] === s.who || land[n] < 0) {
          s.x = nx;
          s.y = ny;
          continue;
        }
        // Enemy land: take a bite of it and bounce off.
        for (const step of [0, 1, -1, GRID, -GRID]) take(n + step, s.who);
        events.push({ t, kind: 'bite', x: s.x, y: s.y, who: s.who });
        const sideways = cellAt(nx, s.y) !== cellAt(s.x, s.y);
        if (sideways) s.vx = -s.vx;
        else s.vy = -s.vy;
        const way = Math.atan2(s.vy, s.vx) + (rand() - 0.5) * 0.9;
        s.vx = Math.cos(way);
        s.vy = Math.sin(way);
      }
    for (const who of [0, 1, 2, 3]) {
      if (out[who] !== null) continue;
      const smallest = [0, 1, 2, 3].every(
        (o) => o === who || out[o] !== null || size[o] >= size[who],
      );
      if (smallest && winner === null && t >= DEADLINES[out.filter((o) => o !== null).length]) {
        // The rest falls to whoever is next to it, from the edge inwards.
        out[who] = t;
        if (surge?.who === who) surge = null;
        events.push({ t, kind: 'out', x: 0, y: 0, who });
        sparks = sparks.filter((s) => s.who !== who);
        for (let rest = LAND.filter((n) => land[n] === who); rest.length; ) {
          const next = rest.map((n) =>
            [n + 1, n - 1, n + GRID, n - GRID].map((o) => land[o]).find((o) => o >= 0 && o !== who),
          );
          rest.forEach((n, i) => {
            if (next[i] !== undefined) take(n, next[i]);
          });
          rest = rest.filter((n) => land[n] === who);
        }
        continue;
      }
      if (f % 20 !== 0) continue;
      const want = Math.max(1, Math.round(3 * (size[who] / LAND.length / 0.25) ** 1.8));
      const have = sparks.filter((s) => s.who === who).length;
      if (have < want) spawn(who);
      else if (have > want + 1)
        sparks.splice(
          sparks.findIndex((s) => s.who === who),
          1,
        );
    }
    const alive = [0, 1, 2, 3].filter((who) => out[who] === null);
    if (winner === null && alive.length === 1) {
      winner = alive[0];
      end = Math.min(limit, t + 2.9);
      events.push({ t, kind: 'win', x: 0, y: 0, who: winner });
    }
  }
  return { seconds: frames.length / FPS, frames, flips, shares, out, events, winner };
}
