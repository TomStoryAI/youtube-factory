/** A cat that hangs by its front paws. One unit is her height when she sits; the paws hold on at the origin, she looks along +z. */
import * as THREE from 'three';
import { furry } from '/domino/cat.js';
import { groom } from '/kit/groom.js';
import { clamp, v } from '/kit/studio.js';
import { sleeper } from '/nap/cat.js';
import { bowed, isFree, limb, NECK, neckOf, pads, sleeve, arm as thickness } from './body.mjs';
import { DROP } from './model.mjs';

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

/** fine: how many times finer her hair is than that of a kitten. */
export function hanger(coat, { fine = 1, rough = false } = {}) {
  const [base, stripe, white] = coat;
  const few = rough ? 0.5 : 1;
  const model = sleeper(coat, fine, rough);
  const { neck, look, eyes } = model;
  const all = new THREE.Group();
  // Everything but her arms, lower than it would hang by stretched ones.
  const rump = new THREE.Group();
  rump.position.y = -DROP;
  all.add(rump);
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

  // ---- Arms: round the outside of her head (body.mjs says where), each with a paw that can open.
  const HOLD = { hold: 1 };
  const pink = new THREE.MeshStandardMaterial({ color: '#f09a8c', roughness: 0.7 });
  const bean = (x, y, z, sx, sy) => {
    const o = new THREE.Mesh(spheres(sx, sy, 0.009, 24), pink);
    o.position.set(x, y, z);
    return o;
  };
  const arms = [-1, 1].map((side) => {
    // Two sleeves, and only one of them is there: the long one up behind her head, and the short one of a free arm.
    const sewn = (shares, thick, white_, marks, long) =>
      tailOf(
        limb(shares, side).points,
        // It ends inside her, round and closed.
        (u) => thick(u) * Math.sqrt(Math.min(1, (1.0001 - u) * 9)),
        // Plain, with two soft stripes near the shoulder: nobody may take it for a tail.
        (u) =>
          base
            .clone()
            .lerp(
              stripe,
              0.45 * Math.max(...marks.map((x) => Math.exp(-(((u - x) / (0.2 * white_)) ** 2)))),
            )
            .lerp(white, near(1.17 * white_, 0.83 * white_, u)),
        {
          long: size(long),
          around: size(24),
          hair: 0.02 / fine,
          dense: 240 * fine,
          layers: rough ? 7 : 16,
          root: 0.7,
        },
      );
    const up = sewn(HOLD, thickness, 0.145, [0.66, 0.82], 90);
    const free = sewn({ wide: 1 }, sleeve, 0.29, [0.6, 0.78], 60);
    all.add(up.skin, free.skin);
    const paw = new THREE.Group();
    all.add(paw);
    const parts = pads(side).map(({ size: s }, i) => {
      const part = new THREE.Group();
      add(
        part,
        spheres(...s, size(i ? 30 : 48)),
        () => white.clone(),
        i ? { ...short, long: 0.007 } : short,
      );
      const pad = i ? bean(0, 0.004, 0.0165, 0.0125, 0.017) : bean(0, -0.012, 0.0405, 0.026, 0.02);
      part.add(pad);
      paw.add(part);
      return { part, pad, s };
    });
    return {
      paw,
      skins: [up.skin, free.skin],
      pose(shares, open, stance) {
        const { points, turn } = limb(shares, side, stance);
        const does = isFree(shares);
        up.skin.visible = !does;
        free.skin.visible = does;
        (does ? free : up).lay(points);
        paw.position.copy(points[0]);
        paw.rotation.set(...turn);
        for (const [i, { at, size: s, tilt }] of pads(side, open).entries()) {
          const { part, pad, s: was } = parts[i];
          part.position.set(...at);
          part.rotation.z = -tilt;
          part.scale.set(...s.map((x, j) => x / was[j]));
          // Only an open paw shows what is under it.
          pad.visible = open > 0.02;
          pad.scale.set(
            1 / part.scale.x,
            1 / part.scale.y,
            clamp((open - 0.3) / 0.5, 0.01) / part.scale.z,
          );
        }
      },
    };
  });

  // ---- Trunk, legs.
  const trunk = add(rump, spheres(0.205, 0.37, 0.19, size(84)), (p) =>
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
    rump.add(hip);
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
      root: 0.7,
    },
  );
  rump.add(tail.skin);

  neck.position.set(...NECK);
  // Her hair is shorter than that of a kitten, so the nose has to come closer.
  if (fine > 1)
    neck.children[0].children.find((o) => o.material?.color?.getHexString() === NOSE).position.z =
      -0.0068 * (1 - 1 / fine);
  all.add(neck);
  for (const { children } of model.shells) {
    const [lid, smile] = children;
    // The line of a shut eye lies over her longer hair.
    smile.scale.y = 1.4;
    // Short straight hairs on a ball show the grid they are sown in.
    const old = lid.children[1];
    const hair = furry(old.children[0].geometry, () => base.clone().lerp(stripe, 0.12), {
      long: 0.0027 / fine,
      dense: 1700 * fine,
      layers: rough ? 5 : 14,
      droop: 0.5,
      root: 0.62,
    });
    lid.remove(old);
    lid.children.splice(1, 0, hair);
    hair.parent = lid;
  }
  // The ball is black beside the iris, which shows as a rim when she looks up or down: an iris as big as the eye.
  for (const eye of eyes) {
    const size = 0.01125;
    const cap = new THREE.SphereGeometry(size, 64, 40, 0, Math.PI * 2, 0, 1.75);
    const at = cap.attributes.position;
    for (let i = 0; i < at.count; i++) {
      const [x, z] = [at.getX(i), at.getZ(i)];
      const r = Math.hypot(x, z) || 1;
      const k = at.getY(i) < 0 ? 0.4 : Math.min(0.4, (r / (size * Math.sin(1.05))) * 0.5);
      cap.attributes.uv.setXY(i, 0.5 + (x / r) * k, 0.5 - (z / r) * k);
    }
    eye.children[0].geometry = cap.rotateX(Math.PI / 2);
  }
  const bent = HANGS.map((p) => p.clone());
  /**
   * lid: 0 wide open, 1 shut. head: [turn, nod, tilt]. kick: what each leg does, 1 pulled up. swish: how far the tail swings.
   * stance: { bow } how far she leans to the right, over her right foot, and lift: how far the other one is off the street.
   * up: 0 the tail hangs, 1 it stands up beside her. arms, open: what each arm does and how far its toes are spread (body.mjs).
   */
  const pose = ({
    lid = 0.3,
    head = [0, 0, 0],
    kick = [0, 0],
    gaze = [0, 0],
    swish = 0,
    up = 0,
    arms: does = [HOLD, HOLD],
    open = [0, 0],
    toes = 0.55,
    stance = {},
  }) => {
    const { bow = 0, lift = 0 } = stance;
    rump.position.set(...bowed([0, -DROP, 0], bow));
    rump.rotation.z = -bow;
    neck.position.copy(neckOf(head));
    look(lid);
    for (const o of model.shells) o.children[1].visible = lid > 0.66;
    // A shut lid must not look like an egg that somebody has glued on.
    for (const o of [...eyes, ...model.shells]) o.scale.z *= 1 - 0.4 * lid * lid;
    // The ball turns below the flat lid, so it has to be as small as the lid is flat, or it comes out at the corner.
    for (const o of eyes) o.scale.x = o.scale.y = 1 - 0.36 * lid * lid;
    neck.rotation.set(head[1], head[0], head[2], 'YXZ');
    for (const [i, { hip, shin, foot }] of legs.entries()) {
      hip.rotation.x = -1.1 * kick[i];
      shin.rotation.x = kick[i] > 0 ? 1.2 * kick[i] : 0.4 * kick[i];
      foot.rotation.x = toes;
      // The foot she stands on stays flat, the other one goes out to the side.
      hip.rotation.z = i ? 0 : -0.75 * lift;
      foot.rotation.z = i ? bow : 0.3 * lift;
    }
    for (const [i, e] of eyes.entries())
      e.rotation.set(0.1 + gaze[1], (i ? 1 : -1) * 0.13 + gaze[0], 0);
    for (const [i, a] of arms.entries()) a.pose(does[i], open[i], stance);
    HANGS.forEach((p, i) => {
      const k = i / 4;
      bent[i].set(
        // Beside her, where everybody can see it, not behind her and not between her legs.
        p.x + swish * k * k - up * 0.5 * Math.sin(Math.PI * 0.62 * k),
        p.y + up * k * 0.78,
        p.z - up * 0.34 * Math.sin(Math.PI * 0.72 * k),
      );
    });
    tail.lay(bent);
  };
  pose({});
  groom(
    all,
    neck.children[0].children[0],
    eyes.map((o) => o.position),
  );
  return { all, neck, pose, arms, tail, trunk, legs, eyes };
}
