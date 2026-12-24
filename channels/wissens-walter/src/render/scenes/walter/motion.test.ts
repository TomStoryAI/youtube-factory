import { expect, it } from 'vitest';
import { armVector, H, ramp, W, walterHands } from './motion';

it('ramps and clamps between frames', () => {
  expect(ramp(0, 5, 15)).toBe(0);
  expect(ramp(10, 5, 15)).toBeCloseTo(0.5);
  expect(ramp(20, 5, 15)).toBe(1);
  expect(ramp(5, 5, 15, 10, 20)).toBe(10);
  expect(ramp(15, 5, 15, 10, 20)).toBe(20);
});

it('points the arm from down (0) over out (90) to up (180)', () => {
  const down = armVector(0);
  const out = armVector(90);
  const up = armVector(180);
  expect(down.x).toBeCloseTo(0);
  expect(down.y).toBeCloseTo(250);
  expect(out.x).toBeCloseTo(250);
  expect(out.y).toBeCloseTo(0);
  expect(up.x).toBeCloseTo(0);
  expect(up.y).toBeCloseTo(-250);
});

it('places the flipper hands from the pose, with scale, flip and tilt', () => {
  const rest = walterHands({ x: 0, y: 0, armL: 0, armR: 0 });
  expect(rest.left.x).toBeCloseTo(-250);
  expect(rest.left.y).toBeCloseTo(650);
  expect(rest.right.x).toBeCloseTo(250);
  expect(rest.right.y).toBeCloseTo(650);

  const scaled = walterHands({ x: 100, y: 200, scale: 2, armL: 90, armR: 90 });
  expect(scaled.left.x).toBeCloseTo(100);
  expect(scaled.left.y).toBeCloseTo(1000);
  expect(scaled.right.x).toBeCloseTo(1100);
  expect(scaled.right.y).toBeCloseTo(1000);

  const flipped = walterHands({ x: 0, y: 0, flip: true, armL: 0, armR: 0 });
  expect(flipped.left.x).toBeCloseTo(250);
  expect(flipped.right.x).toBeCloseTo(-250);

  const tilted = walterHands({ x: 0, y: 0, tilt: 90, armL: 90, armR: 90 });
  expect(tilted.left.x).toBeCloseTo(-400);
  expect(tilted.left.y).toBeCloseTo(0);
});

it('uses the vertical 1080x1920 frame', () => {
  expect(W).toBe(1080);
  expect(H).toBe(1920);
});
