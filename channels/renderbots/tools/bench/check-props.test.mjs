import { describe, expect, it } from 'vitest';
import { checkProps, PROPS, TOTAL } from './check-props.mjs';

/** Closed box as triangles. */
function box([x0, y0, z0, x1, y1, z1]) {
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
const good = () =>
  Object.fromEntries(
    Object.entries(PROPS).flatMap(([prop, { box: b, parts }]) =>
      parts.map((part) => [`${prop}_${part}`, box(b)]),
    ),
  );

describe('checkProps', () => {
  it('accepts complete, closed props in their boxes', () => {
    expect(checkProps(good())).toEqual({ pass: TOTAL, total: TOTAL, failed: [], extra: [] });
  });
  it('reports missing, open, misplaced and extra parts', () => {
    const parts = good();
    delete parts.drill_bit;
    parts.pie_dish = parts.pie_dish.slice(1);
    parts.stand_foot = box([9, -0.35, 0, 10.35, 0.35, 0.45]);
    parts.surprise = box([0, 0, 0, 1, 1, 1]);
    const result = checkProps(parts);
    expect(result.failed).toEqual([
      'drill_bit: missing',
      'drill_bit: not closed',
      'pie_dish: not closed',
      'stand: size or place off by 0.650',
    ]);
    expect(result.extra).toEqual(['surprise']);
  });
});
