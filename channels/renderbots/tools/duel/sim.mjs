/**
 * Two small worlds seen from above, 1080 wide. Same seed, same fight: nothing here knows who should win.
 * Both return { seconds, frames, events, winner }. An event is { t, kind, x, y, ... } and drives sound and sparks.
 */
import { random } from '../race/physics.mjs';
import { cats } from './crowd.mjs';
import { shell } from './cups.mjs';
import { survive } from './floor.mjs';
import { war } from './planet.mjs';

export const FPS = 60;
const STEPS = 8;
const TAU = Math.PI * 2;

/** Angle between two directions, 0 to pi, however often one of them has turned. */
export const apart = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

/** Rings that turn, each with one gap. Whoever finds the gap of the inner ring breaks it for both. */
export const RINGS = { x: 540, y: 1000, ball: 40, first: 150, step: 31, many: 12, gap: 0.72 };

export function flee(seed, limit = 60) {
  const rand = random(seed);
  const { ball, first, step, many, gap } = RINGS;
  const rings = Array.from({ length: many }, (_, i) => ({
    r: first + i * step,
    angle: rand() * TAU,
    speed: (i % 2 ? -1 : 1) * (0.75 + rand() * 0.5),
    broken: null,
  }));
  const balls = [-1, 1].map((side) => ({
    x: side * 55,
    y: -30 + rand() * 20,
    vx: side * (150 + rand() * 60),
    vy: -200 - rand() * 80,
    out: null,
    a: 0,
  }));
  const frames = [];
  const events = [];
  const dt = 1 / FPS / STEPS;
  let winner = null;
  let end = limit;
  for (let f = 0; f / FPS < end; f++) {
    frames.push({
      balls: balls.map(({ x, y, a, vx, vy }) => ({ x, y, a, vx, vy })),
      rings: rings.map((r) => ({ angle: r.angle, broken: r.broken })),
    });
    for (let s = 0; s < STEPS; s++) {
      const t = f / FPS + s * dt;
      for (const r of rings) r.angle += r.speed * dt;
      const inner = rings.find((r) => r.broken === null);
      balls.forEach((b, i) => {
        b.vy += 620 * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.a += b.vx * 0.004 * dt * 10;
        const d = Math.hypot(b.x, b.y);
        if (!inner) return;
        if (d + ball < inner.r - 5) return;
        const at = Math.atan2(b.y, b.x);
        const off = apart(at, inner.angle);
        if (off < gap / 2) {
          if (d < inner.r + 6) return;
          inner.broken = t;
          events.push({ t, kind: 'break', x: b.x, y: b.y, r: inner.r, who: i });
          if (rings.every((r) => r.broken !== null)) {
            winner = i;
            b.out = t;
            end = Math.min(limit, t + 2.8);
            events.push({ t, kind: 'win', x: b.x, y: b.y, who: i });
          }
          return;
        }
        const [nx, ny] = [b.x / d, b.y / d];
        const vn = b.vx * nx + b.vy * ny;
        b.x -= nx * (d + ball - (inner.r - 5));
        b.y -= ny * (d + ball - (inner.r - 5));
        if (vn <= 0) return;
        b.vx -= 2 * vn * nx;
        b.vy -= 2 * vn * ny;
        // Every wall gives a little push, so nobody ever lies still.
        const v = Math.hypot(b.vx, b.vy);
        const want = Math.max(520, Math.min(900, v * 1.01));
        const turn = (rand() - 0.5) * 0.24;
        const way = Math.atan2(b.vy, b.vx) + turn;
        b.vx = Math.cos(way) * want;
        b.vy = Math.sin(way) * want;
        events.push({ t, kind: 'wall', x: b.x + nx * ball, y: b.y + ny * ball, who: i });
      });
      const [a, b] = balls;
      const [dx, dy] = [a.x - b.x, a.y - b.y];
      const d = Math.hypot(dx, dy);
      if (d < ball * 2 && d > 0) {
        const [nx, ny] = [dx / d, dy / d];
        const push = (ball * 2 - d) / 2;
        a.x += nx * push;
        a.y += ny * push;
        b.x -= nx * push;
        b.y -= ny * push;
        const vn = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
        if (vn < 0) {
          a.vx -= vn * nx;
          a.vy -= vn * ny;
          b.vx += vn * nx;
          b.vy += vn * ny;
          events.push({ t, kind: 'clash', x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
        }
      }
    }
  }
  return { seconds: frames.length / FPS, frames, events, winner };
}

/** The plate and its four fighters. Life is 100 for each; every power is one simple rule. */
export const PLATE = { x: 540, y: 960, r: 455 };
export const FIGHTERS = [
  { name: 'MEDUSA', power: 'her look turns you to stone', r: 62 },
  { name: 'HYDRA', power: 'hit it and it doubles', r: 60 },
  { name: 'MINOTAUR', power: 'faster with every wall', r: 72 },
  { name: 'ACHILLES', power: 'the spear never stops', r: 58 },
];
const LIFE = 100;
export const SPEAR = 118;
export const LOOK = 260; // length of Medusa's look

export function battle(seed, limit = 75) {
  const rand = random(seed);
  let id = 0;
  const born = (kind, x, y, vx, vy, life, r) => ({
    id: id++,
    kind,
    x,
    y,
    vx,
    vy,
    life,
    r,
    a: rand() * TAU,
    stone: 0,
    safe: 0,
    charge: 0,
  });
  let all = FIGHTERS.map((fighter, i) => {
    const at = (i / 4) * TAU + Math.PI / 4;
    const way = rand() * TAU;
    return born(
      i,
      Math.cos(at) * 270,
      Math.sin(at) * 270,
      Math.cos(way) * 330,
      Math.sin(way) * 330,
      LIFE,
      fighter.r,
    );
  });
  const frames = [];
  const events = [];
  const dt = 1 / FPS / STEPS;
  let winner = null;
  let end = limit;
  const hurt = (b, amount, t, by, x, y) => {
    if (t < b.safe || b.life <= 0) return;
    b.life -= amount;
    b.safe = t + 0.32;
    events.push({ t, kind: 'hit', x, y, who: b.kind, by, amount });
    if (b.life <= 0) {
      const more = all.some((o) => o !== b && o.kind === b.kind && o.life > 0);
      events.push({ t, kind: more ? 'head' : 'dead', x: b.x, y: b.y, who: b.kind, by });
      return;
    }
    if (b.kind === 1 && all.filter((o) => o.kind === 1 && o.life > 0).length < 7 && b.life > 5) {
      // Each half keeps a bit more than half the life: growing heads must be worth something.
      b.life *= 0.72;
      b.r = Math.max(34, b.r * 0.84);
      const way = rand() * TAU;
      const twin = born(1, b.x + Math.cos(way) * b.r, b.y + Math.sin(way) * b.r, 0, 0, b.life, b.r);
      twin.vx = Math.cos(way) * 380;
      twin.vy = Math.sin(way) * 380;
      twin.safe = t + 0.5;
      all.push(twin);
      events.push({ t, kind: 'split', x: b.x, y: b.y, who: 1 });
    }
  };
  for (let f = 0; f / FPS < end; f++) {
    frames.push(
      all.map(({ id: n, kind, x, y, vx, vy, life, r, a, stone, safe, charge }) => ({
        id: n,
        kind,
        x,
        y,
        vx,
        vy,
        life,
        r,
        a,
        stone,
        safe,
        charge,
      })),
    );
    for (let s = 0; s < STEPS; s++) {
      const t = f / FPS + s * dt;
      for (const b of all) {
        const still = t < b.stone;
        if (!still) {
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          if (b.kind === 0) b.a += 1.7 * dt;
          if (b.kind === 3) b.a += 4.4 * dt;
        }
        const d = Math.hypot(b.x, b.y);
        const room = PLATE.r - b.r;
        if (d > room) {
          const [nx, ny] = [b.x / d, b.y / d];
          b.x = nx * room;
          b.y = ny * room;
          const vn = b.vx * nx + b.vy * ny;
          if (vn > 0) {
            b.vx -= 2 * vn * nx;
            b.vy -= 2 * vn * ny;
            const want = b.kind === 2 ? Math.min(980, 330 + ++b.charge * 90) : 330 + t * 5;
            const way = Math.atan2(b.vy, b.vx) + (rand() - 0.5) * 0.7;
            b.vx = Math.cos(way) * want;
            b.vy = Math.sin(way) * want;
            if (!still)
              events.push({ t, kind: 'wall', x: nx * PLATE.r, y: ny * PLATE.r, who: b.kind });
          }
        }
      }
      for (let i = 0; i < all.length; i++)
        for (let j = i + 1; j < all.length; j++) {
          const [a, b] = [all[i], all[j]];
          const [dx, dy] = [a.x - b.x, a.y - b.y];
          const d = Math.hypot(dx, dy);
          if (d >= a.r + b.r || d === 0) continue;
          const [nx, ny] = [dx / d, dy / d];
          const push = (a.r + b.r - d) / 2;
          a.x += nx * push;
          a.y += ny * push;
          b.x -= nx * push;
          b.y -= ny * push;
          const vn = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
          if (vn >= 0) continue;
          a.vx -= vn * nx;
          a.vy -= vn * ny;
          b.vx += vn * nx;
          b.vy += vn * ny;
          if (a.kind === b.kind) continue;
          const [x, y] = [b.x + nx * b.r, b.y + ny * b.r];
          for (const [one, two] of [
            [a, b],
            [b, a],
          ]) {
            if (t < one.stone) continue;
            const power = one.kind === 2 ? 5 + one.charge * 5 : 5;
            hurt(two, power, t, one.kind, x, y);
            if (one.kind === 2) one.charge = 0;
          }
        }
      for (const b of all) {
        if (b.life <= 0 || t < b.stone) continue;
        if (b.kind === 3)
          for (const o of all) {
            if (o.kind === 3 || o.life <= 0) continue;
            const [ux, uy] = [Math.cos(b.a), Math.sin(b.a)];
            const k = Math.max(0, Math.min(b.r + SPEAR, (o.x - b.x) * ux + (o.y - b.y) * uy));
            const [px, py] = [b.x + ux * k, b.y + uy * k];
            if (k > b.r && Math.hypot(o.x - px, o.y - py) < o.r) hurt(o, 5, t, 3, px, py);
          }
        if (b.kind === 0)
          for (const o of all) {
            if (o.kind === 0 || o.life <= 0 || t < o.stone + 1.6) continue;
            const [dx, dy] = [o.x - b.x, o.y - b.y];
            const d = Math.hypot(dx, dy);
            const off = apart(Math.atan2(dy, dx), b.a);
            if (d < LOOK && off < 0.2) {
              o.stone = t + 0.95;
              hurt(o, 8, t, 0, o.x, o.y);
              events.push({ t, kind: 'stone', x: o.x, y: o.y, who: o.kind });
            }
          }
      }
      all = all.filter((b) => b.life > 0);
      const kinds = new Set(all.map((b) => b.kind));
      if (winner === null && kinds.size === 1) {
        winner = [...kinds][0];
        end = Math.min(limit, t + 3);
        events.push({ t, kind: 'win', x: 0, y: 0, who: winner });
      }
    }
  }
  return { seconds: frames.length / FPS, frames, events, winner };
}

/**
 * The first seed whose film has the right length. Who wins is never looked at.
 */
export function pick(play, from, [shortest, longest]) {
  for (let seed = from; seed < from + 500; seed++) {
    const film = play(seed);
    if (film.winner !== null && film.seconds >= shortest && film.seconds <= longest)
      return { seed, ...film };
  }
  throw new Error('no seed gives a film of this length');
}

export const DUELS = {
  monsters: () => pick(battle, 1, [24, 34]),
  catdog: () => pick(flee, 1, [22, 32]),
  cats: () => ({ seed: 1, ...cats(1) }),
  planet: () => pick(war, 1, [20, 32]),
  cups: () => ({ seed: 1, ...shell(1) }),
  floor: () => pick(survive, 1, [20, 28]),
};
