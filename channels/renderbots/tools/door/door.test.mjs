import assert from 'node:assert/strict';
import { it as test } from 'vitest';
import { bulgeAt, HOLE, pose, SECONDS, squeezed, volume } from './model.mjs';
import { compose } from './sound.mjs';

test('inside the wall nothing of her is wider than the hole', () => {
  for (let z = -HOLE.half; z <= HOLE.half; z += 0.01)
    for (let rho = 0; rho < 2; rho += 0.05)
      for (const bulge of [0, 0.2]) assert.ok(squeezed(rho, z, bulge) <= HOLE.r + 1e-9);
});
test('she never loses weight', () => {
  for (let at = -1.6; at <= 1; at += 0.1)
    assert.ok(Math.abs(volume(at, bulgeAt(at)) / volume(at) - 1) < 0.005, `at ${at.toFixed(1)}`);
});
test('no paw is under the floor and nothing jumps', () => {
  for (const id of ['a', 'b', 'c', 'd', 'e', 'f']) {
    let before;
    for (let i = 0; i <= SECONDS * 60; i++) {
      const p = pose(id, i / 60);
      const points = [...p.paws, ...p.feet];
      for (const q of points) assert.ok(q.y >= -1e-9, `${id} ${i}`);
      if (before)
        points.forEach((q, k) => {
          const way = Math.hypot(q.x - before[k].x, q.y - before[k].y, q.z - before[k].z);
          assert.ok(way < 0.2, `${id} ${(i / 60).toFixed(2)} paw ${k} jumps ${way.toFixed(2)}`);
        });
      before = points;
    }
  }
});
test('the sound is soft: no clipping and little above 5 kHz', () => {
  for (const id of ['a', 'b', 'c', 'd', 'e', 'f']) {
    const [left] = compose(id);
    let [peak, low, all, high] = [0, 0, 0, 0];
    const k = 1 - Math.exp((-2 * Math.PI * 5000) / 48000);
    for (const x of left) {
      peak = Math.max(peak, Math.abs(x));
      low += (x - low) * k;
      all += x * x;
      high += (x - low) ** 2;
    }
    assert.ok(peak < 0.95 && high / all < 0.05, `${id} ${peak} ${high / all}`);
  }
});
