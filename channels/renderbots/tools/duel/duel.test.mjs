import { describe, expect, it } from 'vitest';
import { BOX, crowd, GOAL, isDog } from './crowd.mjs';
import { shell } from './cups.mjs';
import { FLOOR, survive } from './floor.mjs';
import { DEADLINES, firstOwner, LAND, war } from './planet.mjs';
import { apart, battle, DUELS, flee, PLATE, RINGS } from './sim.mjs';

describe('angles', () => {
  it('stay right after many turns, in both directions', () => {
    expect(apart(0.1, 20 * Math.PI)).toBeCloseTo(0.1);
    expect(apart(-0.1, -20 * Math.PI)).toBeCloseTo(0.1);
    expect(apart(0, Math.PI)).toBeCloseTo(Math.PI);
  });
});

describe('battle', () => {
  const film = battle(1);
  it('is the same for the same seed', () => {
    expect(battle(1).events).toEqual(film.events);
  });
  it('ends with one kind alive, and the win is announced once', () => {
    expect(new Set(film.frames.at(-1).map((b) => b.kind))).toEqual(new Set([film.winner]));
    expect(film.events.filter((e) => e.kind === 'win')).toHaveLength(1);
    expect(film.events.filter((e) => e.kind === 'dead')).toHaveLength(3);
  });
  it('keeps everybody on the plate', () => {
    for (const frame of film.frames)
      for (const b of frame) expect(Math.hypot(b.x, b.y) + b.r).toBeLessThan(PLATE.r + 25);
  });
  it('lets every fighter win sometimes', () => {
    const winners = new Set();
    for (let seed = 1; seed <= 40; seed++) winners.add(battle(seed).winner);
    for (const kind of [0, 1, 2, 3]) expect(winners).toContain(kind);
  }, 30_000);
});

describe('rings', () => {
  it('break one after another from the inside, and the last one names the winner', () => {
    const film = DUELS.catdog();
    const breaks = film.events.filter((e) => e.kind === 'break');
    expect(breaks.map((e) => e.r)).toEqual(
      Array.from({ length: RINGS.many }, (_, i) => RINGS.first + i * RINGS.step),
    );
    expect(breaks.at(-1).who).toBe(film.winner);
  });
  it('favour neither the cat nor the dog', () => {
    const wins = [0, 0];
    for (let seed = 1; seed <= 60; seed++) {
      const { winner } = flee(seed);
      if (winner !== null) wins[winner]++;
    }
    expect(Math.min(...wins)).toBeGreaterThan(15);
  }, 30_000);
});

describe('planet', () => {
  const film = war(1);
  it('loses the smallest at every deadline and names the last one', () => {
    expect(film.out.filter((t) => t !== null).sort((a, b) => a - b)).toEqual(DEADLINES);
    expect(film.out[film.winner]).toBeNull();
  });
  it('gives no land to those who are out', () => {
    const last = film.shares.at(-1);
    expect(last[film.winner]).toBe(1);
    const land = new Map(LAND.map((n) => [n, firstOwner(n)]));
    for (let i = 0; i < film.flips.length; i += 3) land.set(film.flips[i + 1], film.flips[i + 2]);
    expect(new Set(land.values())).toEqual(new Set([film.winner]));
  });
  it('lets every element win sometimes', () => {
    const winners = new Set();
    for (let seed = 1; seed <= 25 && winners.size < 4; seed++) winners.add(war(seed).winner);
    expect(winners.size).toBe(4);
  }, 60_000);
});

describe('cats', () => {
  it('grow by one per bounce to exactly the goal, all inside the box', () => {
    const world = crowd(1);
    let bounces = 0;
    while (world.full === null) world.step(() => bounces++);
    expect(world.x).toHaveLength(GOAL);
    expect(bounces).toBe(GOAL - 1);
    for (const x of world.x) expect(x > BOX.left - 10 && x < BOX.right + 10).toBe(true);
    expect(world.x.filter((_, i) => isDog(i))).toHaveLength(1);
  });
});

describe('cups', () => {
  it('end where the swaps lead', () => {
    for (let seed = 1; seed < 30; seed++)
      for (const { first, cat, swaps, cups } of shell(seed).rounds) {
        let at = first;
        for (const { a, b } of swaps) at = at === a ? b : at === b ? a : at;
        expect(at).toBe(cat);
        expect(cat).toBeLessThan(cups);
      }
  });
});

describe('floor', () => {
  const film = survive(1);
  it('lets 99 of 100 cats fall, one by one counted', () => {
    expect(film.cats.filter((o) => o.fell !== null)).toHaveLength(99);
    expect(film.cats[film.winner].fell).toBeNull();
    expect(film.events.filter((e) => e.kind === 'fall').at(-1).left).toBe(1);
  });
  it('keeps the winner on the plate and warns before every tile', () => {
    const [x, y] = film.frames.at(-1).slice(film.winner * 2);
    expect(Math.hypot(x, y)).toBeLessThan(FLOOR.r + FLOOR.tile);
    for (const at of Object.values(film.gone)) expect(at).toBeGreaterThan(2);
  });
});
