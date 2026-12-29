/** The kitten sitting on its table, staring. Built once per size of the world. */
import * as THREE from 'three';
import { furry, head, makeCat, ORANGE, STRIPE, WHITE } from '/domino/cat.js';
import { foreleg } from './leg.js';
import { SECONDS } from './model.mjs';

const v = (x, y, z) => new THREE.Vector3(x, y, z);
const near = (a, b, k) => Math.min(1, Math.max(0, (k - a) / (b - a)));
const egg = (sx, sy, sz, n = 64) =>
  new THREE.SphereGeometry(1, n, Math.round(n * 0.7)).scale(sx, sy, sz);
const SIZE = 14.5;
const PLACE = v(-0.34, 0, -0.92);
/** The elbow goes outwards; the further the paw crosses the chest, the more it goes to the front. */
const elbowSide = (x) => v(0.8 - 0.6 * near(0.2, -0.5, x), 0.3, 0.55 + 0.75 * near(0.2, -0.5, x));

/** A tail: a tube whose end is round instead of cut off. */
function roundTip(curve, r) {
  const [rings, round] = [80, 20];
  const g = new THREE.TubeGeometry(curve, rings, r, round);
  const [at, normal] = [g.attributes.position, g.attributes.normal];
  const long = curve.getLength();
  const [p, n] = [v(), v()];
  for (let i = 0; i <= rings; i++) {
    const left = ((1 - i / rings) * long) / (r * 1.3);
    if (left >= 1) continue;
    const thin = Math.sqrt(Math.max(0, 1 - (1 - left) ** 2));
    const middle = curve.getPointAt(i / rings);
    const way = curve.getTangentAt(i / rings);
    for (let j = 0; j <= round; j++) {
      const k = i * (round + 1) + j;
      p.fromBufferAttribute(at, k).sub(middle).multiplyScalar(thin).add(middle);
      n.fromBufferAttribute(normal, k)
        .multiplyScalar(thin)
        .addScaledVector(way, 1 - left)
        .normalize();
      at.setXYZ(k, p.x, p.y, p.z);
      normal.setXYZ(k, n.x, n.y, n.z);
    }
  }
  return g;
}

/** `seconds`: length of the film, for breaths that fit into it. */
export function sittingCat(seconds = SECONDS) {
  // Whole breaths fit into the film, so that it can start again.
  const BREATH = (Math.PI * 2) / seconds;
  const all = new THREE.Group();
  const stripes = (p) =>
    ORANGE.clone().lerp(STRIPE, near(0.1, 0.7, Math.sin(p.y * 17 + Math.sin(p.x * 6) * 1.3)) * 0.8);
  const fur = { long: 0.075, dense: 78, layers: 20 };
  const chest = furry(
    egg(0.43, 0.66, 0.4, 96),
    (p) => stripes(p).lerp(WHITE, near(0.1, 0.24, p.z) * (1 - near(0.13, 0.25, Math.abs(p.x)))),
    fur,
  );
  chest.position.set(0, 0.62, -0.05);
  chest.rotation.x = -0.1;
  all.add(chest);
  for (const side of [-1, 1]) {
    const thigh = furry(egg(0.26, 0.34, 0.42), stripes, fur);
    thigh.position.set(side * 0.4, 0.3, -0.05);
    const foot = furry(egg(0.13, 0.09, 0.2, 40), () => WHITE.clone(), {
      long: 0.03,
      dense: 150,
      layers: 14,
      root: 0.7,
    });
    foot.position.set(side * 0.46, 0.09, 0.36);
    all.add(thigh, foot);
  }
  // The leg it sits on.
  const leg = foreleg(0.72);
  leg.reach(v(-0.25, 0.82, 0.09), v(-0.17, 0.1, 0.41), v(-0.5, 0, 0.6));
  const sole = furry(egg(0.155, 0.1, 0.19, 40), () => WHITE.clone(), {
    long: 0.03,
    dense: 150,
    layers: 14,
    root: 0.7,
  });
  sole.position.set(-0.17, 0.09, 0.43);
  const sitsOn = new THREE.Group();
  sitsOn.add(leg.group, sole);
  all.add(sitsOn);
  const tail = new THREE.Group();
  tail.add(
    furry(
      roundTip(
        new THREE.CatmullRomCurve3([
          v(0, 0, 0),
          v(-0.35, 0.02, 0.05),
          v(-0.52, 0.32, 0),
          v(-0.42, 0.72, -0.06),
          v(-0.6, 1.02, 0),
        ]),
        0.095,
      ),
      (p) => stripes(p).lerp(WHITE, near(0.86, 0.96, p.y)),
      { long: 0.06, dense: 90, layers: 16 },
    ),
  );
  tail.position.set(-0.32, 0.14, -0.35);
  all.add(tail);

  const { group: face, eyes } = head();
  face.scale.setScalar(SIZE);
  const neck = new THREE.Group();
  neck.position.set(0, 1.42, 0.12);
  neck.add(face);
  all.add(neck);
  // Lids: a half ball over each eye that turns down like a visor.
  const skin = new THREE.MeshStandardMaterial({ color: '#d9782a', roughness: 0.95 });
  const lids = eyes.map((eye) => {
    const lid = new THREE.Mesh(
      new THREE.SphereGeometry(0.0123, 48, 20, 0, Math.PI * 2, 0, Math.PI / 2),
      skin,
    );
    lid.position.copy(eye.position);
    skin.side = THREE.DoubleSide;
    face.add(lid);
    return lid;
  });
  all.position.copy(PLACE);

  const { paw } = makeCat();
  const arm = foreleg();
  const holder = new THREE.Group();
  const strikes = new THREE.Group();
  strikes.add(paw, arm.group);
  holder.add(all, strikes);
  // Inside the chest, so that the leg grows out of the body.
  const shoulder = v(PLACE.x + 0.25, 0.82, PLACE.z + 0.09);
  const thick = 25;

  /**
   * at: place of the paw; look: where the head turns (right, up); lid: 0 wide open, 1 shut; sly: lids slant to the nose; claw: 0 to 1 pressing.
   */
  function pose({ at, press, look = [0, 0], tilt = 0, lid = 0.35, t = 0, bob = 0, sly = 0 }) {
    paw.scale.setScalar(thick);
    paw.position.set(...at);
    // The toes point where the lower leg points.
    const yaw = Math.atan2(at[0] - shoulder.x, at[2] - shoulder.z);
    paw.rotation.set(0.25 + 0.25 * press, 0.85 * yaw, 0, 'YXZ');
    const wrist = v(0, 0.0012, -0.004)
      .multiplyScalar(thick)
      .applyEuler(paw.rotation)
      .add(paw.position);
    arm.reach(shoulder, wrist, elbowSide(at[0]));
    neck.rotation.set(-look[1], look[0], tilt, 'YXZ');
    neck.position.y = 1.42 + bob + 0.008 * Math.sin(t * BREATH * 8);
    chest.scale.setScalar(1 + 0.008 * Math.sin(t * BREATH * 8));
    tail.rotation.set(0, 0, 0.14 * Math.sin(t * BREATH * 7));
    lids.forEach((l, i) => {
      l.rotation.set(-1.15 + 2.5 * lid, 0, (i ? 1 : -1) * sly, 'ZXY');
    });
  }
  return { holder, pose, eyes, sitsOn, strikes, tail };
}
