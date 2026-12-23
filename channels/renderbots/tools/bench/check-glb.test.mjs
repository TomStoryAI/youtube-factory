import { describe, expect, it } from 'vitest';
import { checkParts, isClosed, measure, SPEC } from './check-glb.mjs';

/** A closed box as 12 outward triangles. */
function boxOf([x0, y0, z0], [x1, y1, z1]) {
  const p = (i) => [i & 1 ? x1 : x0, i & 2 ? y1 : y0, i & 4 ? z1 : z0];
  const quads = [
    [0, 2, 3, 1],
    [4, 5, 7, 6],
    [0, 1, 5, 4],
    [2, 6, 7, 3],
    [0, 4, 6, 2],
    [1, 3, 7, 5],
  ];
  return quads.flatMap(([a, b, c, d]) => [
    [p(a), p(b), p(c)],
    [p(a), p(c), p(d)],
  ]);
}

describe('check-glb', () => {
  const base = boxOf(SPEC.base.min, SPEC.base.max);

  it('measures a closed box', () => {
    expect(isClosed(base)).toBe(true);
    expect(measure(base).volume).toBeCloseTo(SPEC.base.volume);
  });

  it('gives a right part four points and names what is missing', () => {
    const result = checkParts({ base });
    expect(result.pass).toBe(4);
    expect(result.total).toBe(44);
    expect(result.failed).toContain('wheel: missing');
  });

  it('notices a hole, a wrong place and an uncut wheel', () => {
    expect(checkParts({ base: base.slice(1) }).failed).toContain('base: not closed');
    const moved = base.map((t) => t.map(([x, y, z]) => [x + 0.1, y, z]));
    expect(checkParts({ base: moved }).failed).toContain('base: size or place off by 0.100');
    const solid = boxOf(SPEC.wheel.min, SPEC.wheel.max);
    expect(checkParts({ wheel: solid }).failed.join()).toMatch(/wheel: volume/);
  });
});
