/** A cat that hangs by its front paws. One unit is her height when she sits; the paws hold on at the origin, she looks along +z. */
import * as THREE from 'three';
import { furry } from '/domino/cat.js';
import { clamp, v } from '/kit/studio.js';
import { sleeper } from '/nap/cat.js';

const NOSE = 'e8707a';
const near = (a, b, k) => clamp((k - a) / (b - a));
const spheres = (sx, sy, sz, n) =>
  new THREE.SphereGeometry(1, n, Math.round(n * 0.7)).scale(sx, sy, sz);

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

/**
 * fine: how many times finer her hair is than that of a kitten. grip: how far each paw is from the middle of what it holds.
 */
export function hanger(coat, { fine = 1, rough = false, grip = 0.098 } = {}) {
  const [base, stripe, white] = coat;
  const few = rough ? 0.5 : 1;
  const model = sleeper(coat, fine, rough);
  const { neck, look, eyes } = model;
  const all = new THREE.Group();
  const stripes = (k) => base.clone().lerp(stripe, near(0.1, 0.7, Math.sin(k)) * 0.8);
  const fur = { long: 0.034, dense: 165, layers: 16 };
  const short = { long: 0.013, dense: 330, layers: 12, root: 0.7 };
  const add = (to, g, paint, more = fur) => {
    const m = furry(g, paint, {
      ...more,
      long: more.long / fine,
      dense: more.dense * fine,
      layers: rough ? 7 : more.layers,
    });
    to.add(m);
    return m;
  };
  const size = (n) => Math.round(n * few);

  // ---- Arms: up behind the head, the paws close round what they hold. Each arm is its own group, so that one can let go.
  const arms = [-1, 1].map((k) => {
    const arm = new THREE.Group();
    const sleeve = hose(
      [
        v(k * (grip + 0.004), -0.03, 0),
        v(k * (grip + 0.035), -0.2, -0.05),
        v(k * 0.14, -0.42, -0.06),
        v(k * 0.07, -0.7, 0.03),
      ],
      // It ends inside her, round and closed.
      (u) => (0.043 + 0.03 * u) * Math.sqrt(Math.min(1, (1.0001 - u) * 9)),
      size(44),
      size(20),
    );
    add(arm, sleeve.g, (p) => stripes(p.y * 30).lerp(white, near(-0.16, -0.1, p.y)), {
      ...fur,
      long: 0.02,
      dense: 240,
    });
    const paw = add(arm, spheres(0.05, 0.062, 0.066, size(48)), () => white.clone(), short);
    paw.position.set(k * grip, 0, 0.004);
    for (const y of [-0.03, 0.002, 0.034]) {
      const toe = add(arm, spheres(0.031, 0.0175, 0.026, size(28)), () => white.clone(), {
        ...short,
        long: 0.007,
      });
      // The toes of both paws close in front of what she holds, like the teeth of a zip.
      toe.position.set(k * (grip - 0.021), y - (k > 0 ? 0.017 : 0), 0.054);
      toe.rotation.y = -k * 0.12;
    }
    // It turns about the shoulder.
    const shoulder = new THREE.Group();
    shoulder.position.set(k * 0.1, -0.66, 0);
    arm.position.set(-k * 0.1, 0.66, 0);
    shoulder.add(arm);
    all.add(shoulder);
    return shoulder;
  });

  // ---- Trunk, legs.
  const trunk = add(all, spheres(0.185, 0.37, 0.17, size(84)), (p) =>
    stripes(p.y * 32 + Math.sin(p.x * 13) * 1.3).lerp(
      white,
      near(0.04, 0.1, p.z) * (1 - near(0.07, 0.13, Math.abs(p.x))),
    ),
  );
  trunk.position.set(0, -0.84, 0.05);
  const legs = [-1, 1].map((k) => {
    const hip = new THREE.Group();
    hip.position.set(k * 0.115, -1.04, 0.07);
    const thigh = add(hip, spheres(0.092, 0.145, 0.115, size(48)), (p) => stripes(p.y * 34));
    thigh.position.set(0, -0.03, 0.025);
    const shin = new THREE.Group();
    shin.position.set(0, -0.13, 0.05);
    const bone = add(
      shin,
      spheres(0.05, 0.09, 0.052, size(36)),
      (p) => stripes(p.y * 40).lerp(white, near(0, -0.05, p.y)),
      { ...fur, long: 0.018, dense: 260 },
    );
    bone.position.y = -0.05;
    const foot = add(shin, spheres(0.053, 0.042, 0.085, size(36)), () => white.clone(), short);
    foot.position.set(0, -0.125, 0.04);
    hip.add(shin);
    all.add(hip);
    return { hip, shin, foot };
  });

  // ---- Her own tail.
  const HANGS = [
    v(0, -1.08, -0.06),
    v(0, -1.26, -0.15),
    v(0.03, -1.45, -0.16),
    v(0.02, -1.63, -0.08),
    v(-0.03, -1.77, 0.02),
  ];
  const tail = tailOf(
    HANGS,
    (u) => 0.043 * Math.sqrt(Math.min(1, (1.0001 - u) * 14)),
    (u) => stripes(u * 21).lerp(white, near(0.8, 0.86, u)),
    {
      long: size(80),
      around: size(18),
      hair: 0.03 / fine,
      dense: 200 * fine,
      layers: rough ? 7 : 16,
    },
  );
  all.add(tail.skin);

  neck.position.set(0, -0.5, 0.235);
  // Her hair is shorter than that of a kitten, so the nose has to come closer.
  if (fine > 1)
    neck.children[0].children.find((o) => o.material?.color?.getHexString() === NOSE).position.z =
      -0.0042;
  all.add(neck);
  const bent = HANGS.map((p) => p.clone());
  /**
   * lid: 0 wide open, 1 shut. head: [turn, nod, tilt]. kick: what each leg does, 1 pulled up. swish: how far the tail swings.
   * up: 0 the tail hangs, 1 it stands up behind her. let: how far each paw is off.
   */
  const pose = ({
    lid = 0.3,
    head = [0, 0, 0],
    kick = [0, 0],
    gaze = [0, 0],
    swish = 0,
    up = 0,
    let: off = [0, 0],
    toes = 0.55,
  }) => {
    look(lid);
    // A shut lid must not look like an egg that somebody has glued on.
    for (const o of [...eyes, ...model.shells]) o.scale.z *= 1 - 0.4 * lid * lid;
    neck.rotation.set(head[1], head[0], head[2], 'YXZ');
    for (const [i, { hip, shin, foot }] of legs.entries()) {
      hip.rotation.x = -1.1 * kick[i];
      shin.rotation.x = kick[i] > 0 ? 1.2 * kick[i] : 0.4 * kick[i];
      foot.rotation.x = toes;
    }
    for (const [i, e] of eyes.entries())
      e.rotation.set(0.1 + gaze[1], (i ? 1 : -1) * 0.13 + gaze[0], 0);
    for (const [i, a] of arms.entries()) {
      const k = i ? 1 : -1;
      a.rotation.set(0.1 * off[i], 0, -k * 0.34 * off[i]);
    }
    HANGS.forEach((p, i) => {
      const k = i / 4;
      bent[i].set(
        p.x + swish * k * k,
        p.y + up * k * 0.78,
        p.z - up * 0.34 * Math.sin(Math.PI * 0.72 * k),
      );
    });
    tail.lay(bent);
  };
  pose({});
  return { all, neck, pose, arms, tail, trunk, legs, eyes };
}
