/** Her tail, as it lies round her in every film, but it can move: the same hairs on a tube that is bent anew for every picture. */
import * as THREE from 'three';
import { furry, ORANGE, STRIPE, WHITE } from '/domino/cat.js';
import { clamp, v } from '/kit/studio.js';
import { ROOT } from './groom.js';

const near = (a, b, k) => clamp((k - a) / (b - a));
const [LONG, ROUND, WIDE] = [70, 20, 0.062];

export function steering(rest) {
  const curve = new THREE.CatmullRomCurve3(rest.map((p) => v(...p)));
  const g = new THREE.TubeGeometry(curve, LONG, WIDE, ROUND);
  const [at, nor] = [g.attributes.position, g.attributes.normal];
  const [c, way, side, up] = [v(), v(), v(), v()];
  const lay = (points) => {
    for (const [i, p] of points.entries()) curve.points[i].set(...p);
    curve.updateArcLengths();
    side.set(0, 0, 1);
    for (let i = 0; i <= LONG; i++) {
      curve.getPointAt(i / LONG, c);
      curve.getTangentAt(i / LONG, way);
      up.crossVectors(side, way).normalize();
      side.crossVectors(way, up).normalize();
      for (let j = 0; j <= ROUND; j++) {
        const a = (j / ROUND) * Math.PI * 2;
        const [p, q] = [Math.cos(a), -Math.sin(a)];
        const n = i * (ROUND + 1) + j;
        const [x, y, z] = [up.x * p + side.x * q, up.y * p + side.y * q, up.z * p + side.z * q];
        nor.setXYZ(n, x, y, z);
        at.setXYZ(n, c.x + x * WIDE, c.y + y * WIDE, c.z + z * WIDE);
      }
    }
    at.needsUpdate = nor.needsUpdate = true;
  };
  lay(rest);
  g.setAttribute('rest', at.clone());
  const coat = new Float32Array(at.count * 2);
  for (let i = 0; i < coat.length; i += 2) [coat[i], coat[i + 1]] = [1, ROOT];
  g.setAttribute('coat', new THREE.BufferAttribute(coat, 2));
  const tube = furry(
    g,
    (p) =>
      ORANGE.clone()
        .lerp(STRIPE, near(0.1, 0.7, Math.sin(p.x * 26 + p.z * 20)) * 0.8)
        .lerp(WHITE, near(0.3, 0.36, p.z)),
    { long: 0.03, dense: 140, layers: 18, bends: true },
  );
  const tip = furry(new THREE.SphereGeometry(0.066, 28, 20), () => WHITE.clone(), {
    long: 0.03,
    dense: 140,
    layers: 18,
    root: 0.5,
  });
  const all = new THREE.Group().add(tube, tip);
  all.traverse((o) => {
    o.frustumCulled = false;
  });
  return {
    all,
    lay(points) {
      lay(points);
      tip.position.set(...points.at(-1));
    },
  };
}
