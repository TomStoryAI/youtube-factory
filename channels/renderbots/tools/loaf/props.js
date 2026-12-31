/** Bread that looks like a cat, and a cat that looks like bread. One unit wide, standing on y = 0. */
import * as THREE from 'three';
import { furry, head, ORANGE, STRIPE, WHITE } from '/domino/cat.js';
import { lid, turned } from '/kit/lid.js';
import { group, mesh, one, std, TAU } from '/kit/solids.js';
import { clamp, hash, lerp, smooth, v } from '/kit/studio.js';

const near = (a, b, k) => clamp((k - a) / (b - a));
/** The shape both of them have: a bun with a flat bottom. */
export const bun = (n = 110, [sx, sy, sz] = [0.5, 0.37, 0.43]) => {
  const g = new THREE.SphereGeometry(1, n, Math.round(n * 0.7));
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    // A little square, like something that has sat in a tin.
    const k = (Math.abs(x) ** 2.5 + Math.abs(y) ** 2.5 + Math.abs(z) ** 2.5) ** (-1 / 2.5);
    [x, y, z] = [x * k, y * k, z * k];
    p.setXYZ(i, x * sx, Math.max(-0.93, y) * sy + sy * 0.93, z * sz);
  }
  g.computeVertexNormals();
  return g;
};
const CRUST = ['#b8611f', '#a95619', '#bf6b27', '#9f4f18'].map((c) => new THREE.Color(c));
const DARK = new THREE.Color('#5f2a0c');
const CRUMB = new THREE.Color('#e9bd7c');
const FLOUR = new THREE.Color('#fff4e2');

/** kind: 0 cuts across like stripes, 1 a cross, 2 with seeds, 3 two tips like ears, 4 one long cut, 5 burnt stripes like her coat. */
export function bread(kind, seed = 1, fine = 1) {
  const g = bun(Math.round(190 * fine));
  const p = g.attributes.position;
  const colour = new Float32Array(p.count * 3);
  const c = new THREE.Color();
  const crust = CRUST[Math.floor(hash(seed, 1) * CRUST.length)];
  // How deep the baker's knife went here: 1 in the middle of a cut.
  const cut = (x, y, z) => {
    const line = (d, wide) => Math.exp(-((d / wide) ** 2));
    const high = near(0.3, 0.5, y);
    if (kind === 0 || kind === 3)
      return (
        Math.max(
          ...[-0.27, -0.09, 0.09, 0.27].map((a) =>
            line(x - a - z * 0.25 - 0.03 * Math.sin(y * 9 + seed), 0.021),
          ),
        ) * near(0.26, 0.42, y)
      );
    if (kind === 1)
      return (
        Math.max(line(x + z * 0.15, 0.024), line(z + 0.02 - x * 0.1, 0.024) * near(0.42, 0.52, y)) *
        high
      );
    if (kind === 4)
      return (
        line(z * 0.55 - 0.06 + y * 0.35 - 0.1 - 0.06 * Math.sin(x * 5 + seed), 0.034) *
        near(0.45, 0.32, Math.abs(x))
      );
    return 0;
  };
  const bump = (x, y, z) =>
    0.006 * Math.sin(x * 23 + seed) * Math.sin(y * 19 + 2 * seed) * Math.sin(z * 21) +
    0.003 * Math.sin(x * 61) * Math.sin(y * 57 + seed) * Math.sin(z * 53);
  for (let i = 0; i < p.count; i++) {
    let [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const k = cut(x, y, z);
    const top = near(0.02, 0.6, y);
    // Baked darker on top, with soft patches as an oven makes them.
    const patch =
      0.5 +
      0.5 *
        Math.sin(x * 6 + seed * 3 + 1.3 * Math.sin(z * 5 + seed)) *
        Math.sin(y * 7 + 2 * Math.sin(x * 4 + seed));
    c.copy(CRUMB)
      .lerp(crust, near(-0.02, 0.13, y))
      .lerp(DARK, top * (0.12 + 0.32 * patch));
    if (kind === 5)
      c.lerp(
        DARK,
        0.62 *
          near(0.1, 0.8, Math.sin(x * 17.5 + 1.57 + Math.sin(y * 9 + seed) * 0.5)) *
          near(0.12, 0.3, y),
      );
    c.lerp(DARK, 0.55 * near(0.05, 0.3, k) * (1 - near(0.3, 0.6, k))).lerp(
      CRUMB,
      0.9 * near(0.35, 0.8, k),
    );
    if (kind === 1 || kind === 4) {
      // A dusting of flour, thick where it fell and gone where a hand was.
      const dust =
        Math.sin(x * 47 + 3 * Math.sin(z * 19 + seed)) *
        Math.sin(z * 53 + seed) *
        Math.sin(y * 41 + 2 * Math.sin(x * 23));
      c.lerp(FLOUR, 0.42 * top * near(-0.1, 0.8, dust) * (1 - k));
    }
    const size = 1 + bump(x, y, z) * 2 - 0.045 * k;
    [x, z] = [x * size, z * size];
    y = y * size;
    if (kind === 3) {
      // Two tips of dough, exactly where one would look for ears.
      for (const side of [-1, 1]) {
        const d = Math.hypot(x - side * 0.25, (z + 0.02) * 1.2);
        y += 0.17 * Math.max(0, 1 - d / 0.13) ** 1.25 * near(0.4, 0.55, y);
      }
    }
    p.setXYZ(i, x, y, z);
    colour.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(colour, 3));
  g.computeVertexNormals();
  const o = group(
    mesh(
      g,
      std('#ffffff', {
        vertexColors: true,
        roughness: 0.62,
        clearcoat: 0.18,
        clearcoatRoughness: 0.5,
      }),
    ),
  );
  if (kind === 2) {
    const seeds = [];
    const up = v(0, 1, 0);
    for (let i = 0; i < 90; i++) {
      const j = Math.floor(hash(i, seed) * p.count);
      if (p.getY(j) < 0.42) continue;
      const n = v().fromBufferAttribute(g.attributes.normal, j);
      seeds.push(
        new THREE.SphereGeometry(0.014, 10, 8)
          .scale(0.7, 0.4, 1.3)
          .rotateY(hash(i, 3) * TAU)
          .applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, n))
          .translate(p.getX(j), p.getY(j), p.getZ(j)),
      );
    }
    o.add(mesh(one(seeds), std('#fff0cf', { roughness: 0.5 })));
  }
  return o;
}

/** She as a loaf: paws under, tail around. pose({ out }): 0 a bun seen from behind, 1 she has turned round and looks at you. */
export function loafCat(fine = 1) {
  const rough = fine < 0.75;
  const fur = { long: 0.032, dense: 135, layers: rough ? 14 : 20, root: 0.5 };
  const all = new THREE.Group();
  const paint = (p) =>
    ORANGE.clone()
      .lerp(
        STRIPE,
        near(0.15, 0.75, Math.sin(p.x * 17.5 + 1.57 + Math.sin(p.y * 9) * 0.5)) *
          0.85 *
          near(0.12, 0.3, p.y),
      )
      .lerp(WHITE, near(0.27, 0.36, p.z) * near(0.15, 0.09, Math.abs(p.x)) * near(0.5, 0.36, p.y));
  const trunk = furry(bun(Math.round(100 * Math.max(0.6, fine))), paint, fur);
  all.add(trunk);
  const paws = [-1, 1].map((k) => {
    const m = furry(
      new THREE.SphereGeometry(1, 32, 22).scale(0.085, 0.05, 0.07),
      () => WHITE.clone(),
      { long: 0.012, dense: 330, layers: 10, root: 0.7 },
    );
    m.position.set(k * 0.11, 0.05, 0.4);
    all.add(m);
    return m;
  });
  const curve = new THREE.CatmullRomCurve3([
    v(0.12, 0.09, -0.4),
    v(-0.3, 0.09, -0.4),
    v(-0.52, 0.09, -0.12),
    v(-0.5, 0.085, 0.2),
    v(-0.34, 0.08, 0.4),
  ]);
  const tube = new THREE.TubeGeometry(curve, 60, 0.062, 18);
  const tail = furry(
    tube,
    (p) =>
      ORANGE.clone()
        .lerp(STRIPE, near(0.1, 0.7, Math.sin(p.x * 26 + p.z * 20)) * 0.8)
        .lerp(WHITE, near(0.3, 0.36, p.z)),
    { ...fur, long: 0.03 },
  );
  const tip = furry(new THREE.SphereGeometry(0.066, 24, 18), () => WHITE.clone(), {
    ...fur,
    long: 0.03,
  });
  tip.position.copy(curve.getPoint(1));
  all.add(tail, tip);
  const { group: face, eyes } = head(rough ? 0.8 : 1, rough);
  const neck = new THREE.Group();
  neck.add(face);
  all.add(neck);
  const lids = eyes.map((eye) => lid(eye, { rough }));
  const holder = group(all);
  return {
    holder,
    /** ears: they look over the back; peep: the tail lies outside where one can see it; breath: 0 to 1. */
    pose({ out = 0, ears = 0, peep = 0, breath = 0, lid: shut = 0.4, look = [0, 0], tilt = 0 }) {
      const turn = smooth(0, 0.75, out);
      const pop =
        smooth(0.35, 1, out) +
        0.25 * Math.sin(Math.PI * clamp((out - 0.5) / 0.5)) * (out < 1 ? 1 : 0);
      all.rotation.y = Math.PI * (1 - turn);
      trunk.scale.set(1 + 0.012 * breath, 1 + 0.03 * breath, 1 + 0.012 * breath);
      // Inside the bun while she is bread; only the ears come out if they have to.
      const up = Math.max(pop, 0);
      neck.position.set(
        0,
        lerp(0.3 + 0.17 * ears, 0.63, up) + 0.012 * breath,
        lerp(0.02, 0.24, up),
      );
      neck.scale.setScalar(lerp(0.72 + 0.2 * ears, 1, clamp(up)));
      face.scale.setScalar(8.1);
      neck.visible = ears > 0 || up > 0.01;
      neck.rotation.set(-look[1], look[0], tilt, 'YXZ');
      tail.visible = tip.visible = peep > 0 || turn > 0.3;
      for (const p of paws) p.visible = turn > 0.3;
      for (const l of lids) l.rotation.set(turned(shut), 0, 0);
    },
  };
}
