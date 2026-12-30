import assert from 'node:assert/strict';
import { it as test, vi } from 'vitest';
import { HOLE, LONG, trunk } from './model.mjs';
import { act, FILM, HOLES, PASSES, ring, words } from './show.mjs';
import { compose, score } from './sound.mjs';
import { view } from './view.mjs';

vi.setConfig({ testTimeout: 60_000 });
const frames = Array.from({ length: Math.round(FILM * 60) + 1 }, (_, i) => i / 60);
/** Where a point of hers is in the room: `x` to her side, `s` along her. */
const world = (p, x, z) => {
  const [mx, mz] = p.free ? [p.x, p.z] : [0, p.at * Math.cos(p.yaw)];
  return [
    mx + x * Math.cos(p.yaw) + z * Math.sin(p.yaw),
    mz - x * Math.sin(p.yaw) + z * Math.cos(p.yaw),
  ];
};

test('the last picture is the first one', () => {
  const [a, b] = [act(0), act(FILM)];
  for (const key of ['at', 'yaw', 'lid', 'tilt', 'flat', 'hole', 'tail'])
    assert.ok(Math.abs(a[key] - b[key]) < 1e-6, key);
  assert.deepEqual(view(0), view(FILM));
  assert.deepEqual(words(0).slice(0, 2), words(FILM - 0.01).slice(0, 2));
});
test('every hole is smaller than the one before and closed before she gets there', () => {
  for (const [i, h] of HOLES.entries()) {
    assert.ok(Math.abs(ring(Math.max(0, PASSES[i].start)) - h.r) < 1e-9);
    if (i) assert.ok(h.r < HOLES[i - 1].r && h.from >= PASSES[i - 1].pop + 0.4);
  }
});
test('nothing jumps, no paw is under the floor', () => {
  let before;
  for (const t of frames) {
    const p = act(t);
    const points = [...p.paws, ...p.feet].map((q) => {
      assert.ok(q.y >= -1e-9, `under the floor at ${t}`);
      return [...world(p, q.x, p.body.place(q.z)), q.y];
    });
    // Out like a cork is fast; everything else is not.
    const fast = PASSES.some((q) => t > q.pop - 0.05 && t < q.clear);
    before?.forEach((q, k) => {
      const way = Math.hypot(...q.map((x, i) => x - points[k][i]));
      assert.ok(way < (fast ? 0.5 : 0.33), `${t.toFixed(2)} limb ${k} jumps ${way.toFixed(2)}`);
    });
    before = points;
  }
});
test('while she turns she touches neither the wall nor the open door', () => {
  // The leaf of the door stands in the room behind, from the hinge to its edge.
  const leaf = Array.from({ length: 12 }, (_, i) => [
    1.68 + 0.16 * (i / 11),
    -0.15 - 1.05 * (i / 11),
  ]);
  for (const t of frames) {
    const p = act(t);
    if (!p.free) continue;
    const parts = Array.from({ length: 21 }, (_, i) => {
      const s = -1 + i / 10;
      return [...world(p, 0, s * LONG), trunk(s)];
    });
    parts.push([...world(p, p.head[0], LONG + p.head[2]), 0.42]);
    for (const [x, z, r] of parts) {
      const wall = x < 0.55 ? HOLE.half : 0.09;
      if (x < 0.6)
        assert.ok(
          Math.abs(z) - r > wall - 0.02,
          `wall at ${t.toFixed(2)}: ${(Math.abs(z) - r).toFixed(2)}`,
        );
      for (const [lx, lz] of leaf)
        assert.ok(Math.hypot(x - lx, z - lz) > r + 0.03, `door at ${t.toFixed(2)}`);
    }
  }
});
test('the sound is made of tones: a slice of it is a few lines and not a cloud', () => {
  const [left] = score();
  // Two samples in a row say how rough a wave is; noise turns round all the time, a tone hardly ever.
  let [turns, count] = [0, 0];
  for (let i = 2; i < left.length; i++) {
    if (Math.abs(left[i]) < 0.02) continue;
    count++;
    if ((left[i] - left[i - 1]) * (left[i - 1] - left[i - 2]) < 0) turns++;
  }
  assert.ok(turns / count < 0.06, `${turns / count}`);
  assert.equal(compose(0.9)[0].length, Math.round(2.2 * 48000));
});
test('the tune never stops for longer than a breath', () => {
  const [left] = score();
  let [quiet, longest, level] = [0, 0, 0];
  for (const x of left) {
    level = Math.max(Math.abs(x), level * 0.9998);
    quiet = level < 0.03 ? quiet + 1 : 0;
    longest = Math.max(longest, quiet);
  }
  assert.ok(longest / 48000 < 0.9, `${longest / 48000} s`);
});
test('the sound is soft and runs round', () => {
  const [left] = score();
  let [peak, low, all, high] = [0, 0, 0, 0];
  const k = 1 - Math.exp((-2 * Math.PI * 5000) / 48000);
  for (const x of left) {
    peak = Math.max(peak, Math.abs(x));
    low += (x - low) * k;
    all += x * x;
    high += (x - low) ** 2;
  }
  assert.ok(peak < 0.97 && high / all < 0.05, `${peak} ${high / all}`);
  assert.ok(Math.abs(left[0] - left.at(-1)) < 0.05);
});
