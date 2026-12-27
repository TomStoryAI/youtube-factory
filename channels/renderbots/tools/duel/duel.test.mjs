import { describe, expect, it } from 'vitest';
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
