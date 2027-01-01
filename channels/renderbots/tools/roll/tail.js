/** A furry tail that can be laid along any way. */
import * as THREE from 'three';
import { furry } from '/domino/cat.js';
import { v } from '/kit/studio.js';

/** A tube of changing thickness through some points. `lay(points)` bends it again; the hairs keep their places. */
export function hose(points, radius, long = 60, around = 18) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => p.clone()));
  const g = new THREE.TubeGeometry(curve, long, 1, around);
  const at = g.attributes.position;
  const nor = g.attributes.normal;
  const [c, way, side, up] = [v(), v(), v(), v()];
  const lay = (to) => {
    for (const [i, p] of to.entries()) curve.points[i].copy(p);
    curve.updateArcLengths();
    side.set(0, 0, 1);
    for (let i = 0; i <= long; i++) {
      curve.getPointAt(i / long, c);
      curve.getTangentAt(i / long, way);
      up.crossVectors(side, way).normalize();
      side.crossVectors(way, up).normalize();
      const r = radius(i / long);
      for (let j = 0; j <= around; j++) {
        const a = (j / around) * Math.PI * 2;
        const [x, y] = [Math.cos(a), -Math.sin(a)];
        const n = i * (around + 1) + j;
        const [nx, ny, nz] = [0, 1, 2].map(
          (k) => up.getComponent(k) * x + side.getComponent(k) * y,
        );
        nor.setXYZ(n, nx, ny, nz);
        at.setXYZ(n, c.x + nx * r, c.y + ny * r, c.z + nz * r);
      }
    }
    at.needsUpdate = nor.needsUpdate = true;
  };
  lay(points);
  return { g, curve, lay, rows: long + 1, around: around + 1 };
}
/** A tail out of a hose. paint(u): colour along the way. */
export function tailOf(
  points,
  radius,
  paint,
  { long = 90, around = 18, hair = 0.02, dense = 240, layers = 16, root = 0.5 } = {},
) {
  const h = hose(points, radius, long, around);
  h.g.setAttribute('rest', h.g.attributes.position.clone());
  const coat = new Float32Array(h.g.attributes.position.count * 2);
  for (let i = 0; i < coat.length; i += 2) [coat[i], coat[i + 1]] = [1, root];
  h.g.setAttribute('coat', new THREE.BufferAttribute(coat, 2));
  let n = 0;
  const skin = furry(h.g, () => paint(Math.floor(n++ / h.around) / long), {
    long: hair,
    dense,
    layers,
    bends: true,
  });
  for (const m of skin.children) m.frustumCulled = false;
  return { skin, lay: h.lay, curve: h.curve };
}
