/** One cat that can sit and lie, with the same face both times. One unit is her height without ears when she sits; she looks along +z. */
import * as THREE from 'three';
import { furry, ORANGE, STRIPE, WHITE } from '/domino/cat.js';
import { group } from '/kit/solids.js';
import { clamp, lerp, v } from '/kit/studio.js';
import { bun } from '/loaf/props.js';
import { COATS, sleeper } from '/nap/cat.js';

const near = (a, b, k) => clamp((k - a) / (b - a));
/** How wide she is when she lies. */
export const WIDE = 0.92;

/** `fine`: how many times finer her hair is than that of a kitten. */
export function anyCat(fine = 1) {
  const sits = sleeper(COATS[0], fine);
  const body = sits.all.children.filter((o) => o !== sits.neck);
  const lies = new THREE.Group();
  const fur = { long: 0.034 / fine, dense: 140 * fine, layers: 18, root: 0.5 };
  const back = (p) =>
    ORANGE.clone()
      .lerp(
        STRIPE,
        near(0.15, 0.75, Math.sin(p.x * 17.5 + 1.57 + Math.sin(p.y * 9) * 0.5)) *
          0.85 *
          near(0.12, 0.3, p.y),
      )
      .lerp(WHITE, near(0.27, 0.36, p.z) * near(0.15, 0.09, Math.abs(p.x)) * near(0.5, 0.36, p.y));
  const trunk = furry(bun(120), back, fur);
  lies.add(trunk);
  for (const k of [-1, 1]) {
    const paw = furry(
      new THREE.SphereGeometry(1, 40, 28).scale(0.085, 0.05, 0.08),
      () => WHITE.clone(),
      { long: 0.013 / fine, dense: 330 * fine, layers: 12, root: 0.7 },
    );
    paw.position.set(k * 0.12, 0.05, 0.42);
    lies.add(paw);
  }
  const curve = new THREE.CatmullRomCurve3([
    v(0.12, 0.09, -0.4),
    v(-0.3, 0.09, -0.4),
    v(-0.52, 0.09, -0.12),
    v(-0.5, 0.085, 0.2),
    v(-0.34, 0.08, 0.4),
  ]);
  const tail = furry(
    new THREE.TubeGeometry(curve, 70, 0.062, 20),
    (p) =>
      ORANGE.clone()
        .lerp(STRIPE, near(0.1, 0.7, Math.sin(p.x * 26 + p.z * 20)) * 0.8)
        .lerp(WHITE, near(0.3, 0.36, p.z)),
    { ...fur, long: 0.03 / fine },
  );
  const tip = furry(new THREE.SphereGeometry(0.066, 28, 20), () => WHITE.clone(), {
    ...fur,
    long: 0.03 / fine,
  });
  tip.position.copy(curve.getPoint(1));
  lies.add(tail, tip);
  lies.scale.setScalar(WIDE);
  const all = group(sits.all, lies);
  const holder = group(all);
  return {
    holder,
    neck: sits.neck,
    /** down: 0 sits, 1 lies; head: [turn, nod, tilt]; low: how far the head sinks while she lies; flat: squash of a landing. */
    pose({
      down = 0,
      lid = 0.5,
      head = [0, 0, 0],
      low = 0,
      flat = 0,
      breath = 0,
      neck = null,
      k = 0,
    }) {
      const loaf = down > 0.5;
      for (const o of body) o.visible = !loaf;
      lies.visible = loaf;
      // On the way from one to the other she is as flat as a cushion, so that nobody sees the change.
      const way = 1 - Math.abs(2 * down - 1);
      const tall = (1 - 0.3 * way) * (1 - 0.2 * flat) * (1 + 0.012 * breath);
      // Lying she keeps her width: the stands of the stadium are close.
      const wide = loaf ? 1 : 1 / Math.sqrt(tall);
      all.scale.set(wide, tall, wide);
      sits.neck.position.set(
        0,
        loaf ? lerp(0.55, 0.32, low) + 0.012 * breath : lerp(0.66, 0.55, clamp(2 * down)),
        loaf ? lerp(0.24, 0.36, low) : lerp(0.03, 0.24, clamp(2 * down)),
      );
      // `neck`: where it is to be instead, `k` of the way.
      if (neck) sits.neck.position.lerp(v(...neck), k);
      sits.neck.rotation.set(-head[1], head[0], head[2], 'YXZ');
      sits.look(lid);
      // Flat eyes: a shut lid must not look like an egg that somebody has glued on.
      for (const o of [...sits.eyes, ...sits.shells]) o.scale.z *= 0.72;
    },
  };
}
