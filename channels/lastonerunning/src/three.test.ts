import { expect, it } from 'vitest';
// @ts-expect-error plain JavaScript without types
import { seconds, speed } from '../tools/three/e001.js';
// @ts-expect-error plain JavaScript without types
import * as mindsets from '../tools/three/e002.js';
// @ts-expect-error plain JavaScript without types
import * as bridge from '../tools/three/e003.js';
// @ts-expect-error plain JavaScript without types
import * as painting from '../tools/three/e004.js';
// @ts-expect-error plain JavaScript without types
import { hits } from '../tools/three/hits.mjs';

it('never lets the T. rex run faster than the study says', () => {
  const all = Array.from({ length: seconds * 30 }, (_, i) => speed(i / 30));
  expect(Math.max(...all)).toBe(11);
  expect(speed(seconds)).toBe(speed(0));
});

it('catches everyone only after the radar has passed their speed', () => {
  for (const [when, own] of [
    [0.85, 3],
    [3.1, 7],
    [5.0, 9],
  ])
    expect(speed(when)).toBeGreaterThan(own);
});

it('film 002: LAZY is first through the door, after OBSESSION has hit the pillar', () => {
  expect(mindsets.CRASH).toBeLessThan(mindsets.DOOR.lazy);
  expect(mindsets.DOOR.lazy).toBeLessThan(mindsets.DOOR.discipline);
  expect(mindsets.seconds - mindsets.DOOR.lazy).toBeLessThanOrEqual(3.1);
});

it('film 002: the way to the cave only gets shorter, and starts again at the end', () => {
  const all = Array.from({ length: Math.round(mindsets.CUT.again * 30) }, (_, i) =>
    mindsets.left(i / 30),
  );
  expect(all.every((v, i) => i === 0 || v <= all[i - 1])).toBe(true);
  expect(mindsets.left(0)).toBe(99);
  expect(mindsets.left(mindsets.seconds)).toBe(99);
  expect(all.at(-1)).toBe(0);
});

it('film 002: cuts fall exactly between two pictures', () => {
  for (const cut of Object.values(mindsets.CUT) as number[])
    expect(Math.abs(cut * 30 - Math.round(cut * 30))).toBeLessThan(1e-6);
});

it('film 002: nobody runs through anybody, only OBSESSION hits things', () => {
  const found = hits(mindsets.film, mindsets.seconds);
  expect(found.filter((line: string) => !/^obsession x (rock-\d|pillar):/.test(line))).toEqual([]);
});

it('sees two bodies that overlap', () => {
  const film = () => () => ({ a: [[0, 0, 0, 1]], b: [[1, 0, 0, 1]] });
  expect(hits(film, 1)).toEqual(['a x b: 0.00-0.98 s, 1.00 m']);
});

it('film 003: one more each time, the butterfly is the last, then none', () => {
  const all = Array.from({ length: bridge.seconds * 30 }, (_, i) => bridge.count(i / 30));
  expect(Math.max(...all)).toBe(7);
  expect(bridge.count(bridge.LAND.butterfly + 0.1)).toBe(7);
  expect(bridge.SNAP).toBeGreaterThan(bridge.LAND.butterfly);
  expect(bridge.count(bridge.SNAP + 1)).toBe(0);
  expect(bridge.count(bridge.seconds - 0.01)).toBe(bridge.count(0));
});

it('film 003: the bridge hangs lower with each one and starts again where it ended', () => {
  expect(bridge.sag(17)).toBeGreaterThan(bridge.sag(3.5));
  expect(bridge.sag(3.5)).toBeGreaterThan(bridge.sag(0.5));
  expect(Math.abs(bridge.sag(bridge.seconds) - bridge.sag(0))).toBeLessThan(0.05);
});

it('film 003: nobody sticks in anybody', () => {
  expect(hits(bridge.film, bridge.seconds)).toEqual([]);
});

it('film 004: the picture stays flat until the frame has been seen, then it opens once', () => {
  const all = Array.from({ length: painting.PAINTED * 60 }, (_, i) => painting.open(i / 60));
  expect(painting.open(2.3)).toBe(0);
  expect(all.at(-1)).toBe(1);
  expect(all.every((v, i) => i === 0 || v >= all[i - 1])).toBe(true);
});

it('film 004: he leaps, lands and is free before the gallery turns to paint and tears', () => {
  const order = [painting.CUT.out, painting.LEAP, painting.LAND, painting.PAINTED, painting.TORN];
  expect(order).toEqual([...order].sort((a, b) => a - b));
  expect(painting.TORN + 2).toBeLessThan(painting.seconds);
});

it('film 004: cuts fall exactly between two pictures', () => {
  for (const cut of Object.values(painting.CUT) as number[])
    expect(Math.abs(cut * 60 - Math.round(cut * 60))).toBeLessThan(1e-6);
});

it('film 004: the torn edge only comes closer, and the painter leaps before the film ends', () => {
  const all = Array.from({ length: painting.seconds * 30 }, (_, i) => painting.edge(i / 30));
  expect(all.every((v, i) => i === 0 || v >= all[i - 1])).toBe(true);
  expect(painting.LEAP).toBeLessThan(painting.seconds);
});

it('film 004: the painter never runs through the cypress', () => {
  expect(hits(painting.film, painting.seconds, { perSecond: 30 })).toEqual([]);
});
