// @ts-expect-error three has no types in this repository
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
// @ts-expect-error plain JavaScript shared with the browser
import { timeOf } from '../tools/three/beat.js';
// @ts-expect-error plain JavaScript shared with the browser
import { film } from '../tools/three/e001.js';

type Any = any;
const V = THREE.Vector3;

/** Everything that touches at one beat although it should not. */
function touching(pose: Any, scene: Any, beat: number): string[] {
  pose(timeOf(beat));
  scene.updateMatrixWorld(true);
  const { drinkers, dj, straws, glass, scale, lift } = pose.rave;
  const found: string[] = [];
  const world = (o: Any) => o.getWorldPosition(new V());
  const size = (o: Any) => o.getWorldScale(new V()).x;
  const eyesOf = (c: Any) =>
    [...c.eyes, ...c.extra].filter((e: Any) => e.node.visible).map((e: Any) => e.node);
  /** How deep a ball sits in the body; the outline is a stack of rings. */
  const inBody = (c: Any, at: Any, r: number) => {
    const p = c.body.worldToLocal(at.clone());
    const s = c.root.scale.x;
    return c.rings.some(
      ([y, radius]: number[]) =>
        Math.hypot(Math.max(0, Math.hypot(p.x, p.z) - radius), p.y - y) * s < r * 0.95,
    );
  };
  const glassRadius = (y: number) => {
    const local = (y - lift) / scale;
    return local < 0 || local > 4.6 ? 0 : (1.35 + 0.4 * (local / 4.6)) * scale;
  };

  drinkers.forEach((c: Any, n: number) => {
    const points = straws[n].position;
    const { rings, sides } = straws[n];
    for (let r = 0; r < rings; r++) {
      const at = new V();
      for (let s = 0; s < sides; s++) at.add(new V().fromBufferAttribute(points, r * sides + s));
      at.divideScalar(sides);
      const thick = at.distanceTo(new V().fromBufferAttribute(points, r * sides));
      for (const eye of [...eyesOf(c), ...glass.eyes.map((e: Any) => e.eye)])
        if (at.distanceTo(world(eye)) < size(eye) + thick) found.push(`straw ${n} in an eye`);
      if (r < rings - 3 && inBody(c, at, thick)) found.push(`straw ${n} in its onion`);
      const wall = glassRadius(at.y);
      const out = Math.hypot(at.x, at.z);
      if (wall && out > wall - 0.1 - thick && out < wall + thick)
        found.push(`straw ${n} in the glass`);
    }
    for (const hand of c.hands) {
      const at = world(hand);
      if (inBody(c, at, 0.15)) found.push(`hand of ${n} in its body`);
      if (Math.hypot(at.x, at.z) < glassRadius(at.y) + 0.2) found.push(`hand of ${n} in the glass`);
      for (const eye of eyesOf(c))
        if (at.distanceTo(world(eye)) < size(eye) + 0.2) found.push(`hand of ${n} in an eye`);
    }
    for (const [y, radius] of c.rings) {
      const at = c.body.localToWorld(new V(0, y, 0));
      if (Math.hypot(at.x, at.z) < radius * c.root.scale.x + glassRadius(at.y))
        found.push(`onion ${n} in the glass`);
    }
    for (const eye of eyesOf(c)) {
      const at = world(eye);
      if (Math.hypot(at.x, at.z) < size(eye) + glassRadius(at.y))
        found.push(`eye of ${n} in the glass`);
    }
  });
  for (const c of [...drinkers, dj]) {
    const eyes = eyesOf(c);
    eyes.forEach((a: Any, i: number) => {
      for (const b of eyes.slice(i + 1))
        if (world(a).distanceTo(world(b)) < (size(a) + size(b)) * 0.97) found.push('eye in an eye');
    });
  }
  const floating = glass.eyes.map((e: Any) => e.eye);
  floating.forEach((a: Any, i: number) => {
    for (const b of floating.slice(i + 1))
      if (world(a).distanceTo(world(b)) < size(a) + size(b)) found.push('floating eyes');
  });
  return [...new Set(found)];
}

describe('while they drink', () => {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(44, 9 / 16);
  const pose = film(scene, camera);

  it('nothing passes through anything else', () => {
    const problems = new Map<string, string>();
    for (let beat = 48; beat < 66; beat += 0.125)
      for (const p of touching(pose, scene, beat))
        if (!problems.has(p)) problems.set(p, `from beat ${beat}`);
    expect(Object.fromEntries(problems)).toEqual({});
  });

  it('no straw runs across a face in the close-ups', () => {
    const found = new Set<string>();
    for (const [from, to, n] of [
      [52.05, 54, 0],
      [54.05, 56, 1],
      [63.05, 64, 0],
      [64.05, 65, 1],
    ]) {
      for (let beat = from; beat < to; beat += 0.1) {
        pose(timeOf(beat));
        scene.updateMatrixWorld(true);
        const flat = (p: Any) => {
          const q = p.clone().project(camera);
          return [q.x * (9 / 16), q.y];
        };
        const { position, rings, sides } = pose.rave.straws[n];
        for (const eye of pose.rave.drinkers[n].eyes) {
          const at = eye.node.getWorldPosition(new V());
          const wide =
            eye.node.scale.x /
            (at.distanceTo(camera.position) * Math.tan((camera.fov * Math.PI) / 360));
          const [ex, ey] = flat(at);
          for (let i = 0; i < rings * sides; i++) {
            const [x, y] = flat(new V().fromBufferAttribute(position, i));
            if (Math.hypot(x - ex, y - ey) < wide)
              found.add(`onion ${n} at beat ${beat.toFixed(1)}`);
          }
        }
      }
    }
    expect([...found]).toEqual([]);
  });

  it('the crowd has room', () => {
    const { seat, CROWD } = pose.rave;
    const seats = Array.from({ length: CROWD }, (_, i) => seat(i));
    seats.forEach((a, i) => {
      for (const b of seats.slice(i + 1))
        expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeGreaterThan(2 * 1.14 * 1.05);
    });
  });
});
