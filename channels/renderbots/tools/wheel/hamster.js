/** The hamster: a ball of fur with eyes. About 1 high, stands at the origin, runs along +z. */
import * as THREE from 'three';
import { furry, wet } from '/domino/cat.js';

const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const near = (a, b, k) => {
  const x = Math.min(1, Math.max(0, (k - a) / (b - a)));
  return x * x * (3 - 2 * x);
};
const GOLD = new THREE.Color('#e2904c');
const DARK = new THREE.Color('#a9562a');
const CREAM = new THREE.Color('#fff4e4');
const BLUSH = new THREE.Color('#ff9f96');
const PINK = '#f7a59c';
const FUR = { long: 0.07, dense: 105, layers: 24, droop: 0.35, root: 0.62 };

/** Big, dark and wet: a brown glow at the bottom, two painted gleams, because many lamps would leave many dots. */
function eyeTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#120804';
  g.fillRect(0, 0, 512, 512);
  const glow = g.createRadialGradient(256, 390, 10, 256, 330, 210);
  glow.addColorStop(0, '#a8541e');
  glow.addColorStop(0.55, '#5a260c');
  glow.addColorStop(1, 'rgba(18,8,4,0)');
  g.fillStyle = glow;
  g.fillRect(0, 0, 512, 512);
  g.fillStyle = '#080302';
  g.beginPath();
  g.arc(256, 246, 128, 0, 7);
  g.fill();
  g.fillStyle = '#fff';
  for (const [x, y, r] of [
    [176, 158, 58],
    [330, 356, 26],
    [262, 118, 17],
  ]) {
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

const R = 0.43;
const EYE = 0.098;
/** Where things sit on the head: side and height as angles, `out` in units of the skull. */
const on = (side, up, out = 1) =>
  v(Math.sin(side) * Math.cos(up), Math.sin(up), Math.cos(side) * Math.cos(up)).multiplyScalar(
    R * out,
  );

function makeHead() {
  const group = new THREE.Group();
  const skull = new THREE.SphereGeometry(1, 140, 100);
  const at = skull.attributes.position;
  for (let i = 0; i < at.count; i++) {
    const p = v().fromBufferAttribute(at, i);
    const front = Math.max(0, p.z);
    const muzzle = Math.exp(-((p.x / 0.3) ** 2) - ((p.y + 0.2) / 0.2) ** 2) * front;
    // Hamster cheeks: full of seeds, low and wide.
    const cheeks =
      Math.exp(-(((Math.abs(p.x) - 0.66) / 0.36) ** 2) - ((p.y + 0.36) / 0.34) ** 2) *
      (0.3 + 0.7 * front);
    const hollow =
      Math.exp(-(((Math.abs(p.x) - 0.56) / 0.2) ** 2) - ((p.y - 0.1) / 0.2) ** 2) * front;
    p.multiplyScalar(R * (1 + 0.1 * muzzle + 0.2 * cheeks - 0.1 * hollow));
    at.setXYZ(i, p.x * 1.06, p.y * 0.94, p.z * 0.95);
  }
  skull.computeVertexNormals();
  group.add(
    furry(
      skull,
      (p) => {
        const x = Math.abs(p.x) / R;
        const y = p.y / R;
        const front = near(-0.1, 0.45, p.z / R);
        // Cream mask with a blaze up to the forehead, gold around it.
        const mask = front * Math.max(near(0.16, -0.16, y), near(0.3, 0.1, x) * near(0.75, 0.3, y));
        const rosy = Math.exp(-(((x - 0.72) / 0.17) ** 2) - ((y + 0.26) / 0.13) ** 2) * front;
        const line = near(0.16, 0.04, x) * near(0.35, 0.8, y) * near(0.5, -0.2, p.z / R);
        return GOLD.clone()
          .lerp(DARK, line * 0.7)
          .lerp(CREAM, mask)
          .lerp(BLUSH, rosy * 0.75);
      },
      { ...FUR, long: 0.052, dense: 125 },
    ),
  );
  const map = eyeTexture();
  const eyes = [];
  for (const side of [-1, 1]) {
    const eye = new THREE.Group();
    const cap = new THREE.SphereGeometry(EYE, 64, 40, 0, Math.PI * 2, 0, 1.35);
    const uv = cap.attributes.uv;
    const pos = cap.attributes.position;
    const rim = EYE * Math.sin(1.35);
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, 0.5 + (pos.getX(i) / rim) * 0.5, 0.5 - (pos.getZ(i) / rim) * 0.5);
    cap.rotateX(Math.PI / 2);
    eye.add(
      new THREE.Mesh(new THREE.SphereGeometry(EYE * 0.99, 48, 32), wet({ color: '#0a0402' })),
      new THREE.Mesh(
        cap,
        wet({ map, roughness: 0.2, emissiveMap: map, emissive: '#fff', emissiveIntensity: 0.3 }),
      ),
    );
    eye.position.copy(on(side * 0.56, 0.1, 0.9));
    eye.rotation.set(-0.06, side * 0.36, 0, 'YXZ');
    group.add(eye);
    // Shut, an eye is a happy little bow.
    const bow = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.QuadraticBezierCurve3(
          v(-0.075, -0.02, 0.1),
          v(0, 0.075, 0.125),
          v(0.075, -0.02, 0.1),
        ),
        24,
        0.011,
        8,
      ),
      new THREE.MeshStandardMaterial({ color: '#2a120a', roughness: 0.6 }),
    );
    bow.position.copy(eye.position);
    bow.rotation.copy(eye.rotation);
    group.add(bow);
    eyes.push({ eye, bow });

    const cup = new THREE.SphereGeometry(0.135, 48, 32).scale(1, 1.02, 0.34);
    const ear = furry(
      cup,
      (p) =>
        GOLD.clone().lerp(
          new THREE.Color(PINK),
          p.z > 0.012 && Math.hypot(p.x, p.y) < 0.092 ? 1 : 0,
        ),
      { ...FUR, long: 0.02, dense: 190, layers: 12, root: 0.75 },
    );
    ear.position.set(side * 0.29, 0.355, -0.02);
    ear.rotation.set(-0.1, side * 0.35, -side * 0.42, 'YXZ');
    group.add(ear);
    const wire = new THREE.MeshStandardMaterial({ color: '#fffaf0', roughness: 0.4 });
    for (let i = 0; i < 3; i++)
      group.add(
        new THREE.Mesh(
          new THREE.TubeGeometry(
            new THREE.QuadraticBezierCurve3(
              v(side * 0.09, -0.1 - i * 0.02, 0.42),
              v(side * 0.27, -0.07 - i * 0.035, 0.48),
              v(side * 0.44, -0.1 - i * 0.065, 0.38),
            ),
            16,
            0.0024,
            5,
          ),
          wire,
        ),
      );
  }
  const nose = new THREE.Mesh(
    new THREE.SphereGeometry(1, 32, 24).scale(0.036, 0.026, 0.024),
    new THREE.MeshPhysicalMaterial({ color: '#f0747e', roughness: 0.35, clearcoat: 0.7 }),
  );
  nose.position.set(0, -0.045, 0.468);
  const lip = new THREE.MeshStandardMaterial({ color: '#8a4038', roughness: 0.7 });
  const mouth = new THREE.Group();
  for (const side of [-1, 1])
    mouth.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(
          new THREE.QuadraticBezierCurve3(
            v(0, -0.092, 0.487),
            v(side * 0.03, -0.138, 0.488),
            v(side * 0.062, -0.1, 0.468),
          ),
          16,
          0.0058,
          6,
        ),
        lip,
      ),
    );
  group.add(nose, mouth);
  return { group, eyes, nose };
}

/** A tiny pink hand or foot; the toes point along +z. */
function paw(size) {
  const skin = new THREE.MeshPhysicalMaterial({
    color: PINK,
    roughness: 0.5,
    clearcoat: 0.25,
    clearcoatRoughness: 0.5,
  });
  const g = new THREE.Group();
  const ball = (x, y, z, a, b, c) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20).scale(a, b, c), skin);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    g.add(m);
  };
  ball(0, 0, 0, 0.055, 0.036, 0.06);
  for (const x of [-0.042, -0.014, 0.014, 0.042])
    ball(x, -0.004, 0.055 - Math.abs(x) * 0.35, 0.0155, 0.017, 0.034);
  g.scale.setScalar(size);
  return g;
}

export function makeHamster() {
  const holder = new THREE.Group();
  const trunk = new THREE.Group();
  const egg = new THREE.SphereGeometry(1, 120, 84).scale(0.43, 0.4, 0.5);
  trunk.add(
    furry(
      egg,
      (p) => {
        const line = near(0.07, 0.02, Math.abs(p.x)) * near(0.2, 0.36, p.y);
        return GOLD.clone()
          .lerp(DARK, line * 0.7)
          .lerp(CREAM, near(0.02, -0.12, p.y + 0.05 * Math.sin(p.z * 14)));
      },
      FUR,
    ),
  );
  const stub = furry(new THREE.SphereGeometry(0.06, 24, 18), () => CREAM.clone(), {
    ...FUR,
    long: 0.03,
    dense: 170,
    layers: 12,
  });
  stub.position.set(0, -0.02, -0.51);
  trunk.add(stub);
  const { group: head, eyes, nose } = makeHead();
  holder.add(trunk, head);
  // Front left, front right, back left, back right.
  const legs = [
    [-0.17, 0.27, 0.85],
    [0.17, 0.27, 0.85],
    [-0.23, -0.27, 1.25],
    [0.23, -0.27, 1.25],
  ].map(([x, z, size]) => {
    const foot = paw(size);
    const sleeve = furry(
      new THREE.SphereGeometry(1, 36, 26).scale(0.1 * size, 0.15, 0.115 * size),
      () => CREAM.clone(),
      { ...FUR, long: 0.045, dense: 125, layers: 18, root: 0.72 },
    );
    holder.add(foot, sleeve);
    return { x, z, foot, sleeve, size };
  });

  // The arm he uses: wide at the shoulder, slim at the wrist.
  const bone = new THREE.SphereGeometry(1, 44, 40);
  {
    const at = bone.attributes.position;
    for (let i = 0; i < at.count; i++) {
      const y = at.getY(i);
      // Blunt ends, not the points of a spindle.
      const wide = (0.09 - 0.03 * y) * Math.max(0.02, 1 - y * y) ** -0.24;
      at.setXYZ(i, at.getX(i) * wide, y * 0.24, at.getZ(i) * wide);
    }
    bone.computeVertexNormals();
  }
  const arm = furry(bone, () => CREAM.clone(), {
    ...FUR,
    long: 0.034,
    dense: 140,
    layers: 18,
    root: 0.72,
  });
  // The other one only comes out when he pushes something with both.
  const second = arm.clone();
  holder.add(arm, second);

  /**
   * stride: where he is in his step (0 to 1), run: 0 stands, 1 gallops. turn: head to the side and up. shut: 0 open, 1 happily shut.
   * hand: place of his right front paw in his own space, if he uses it. push: places of both, flat against what he pushes. puff: cheeks and fur pressed back by the wind.
   */
  function pose({ stride = 0, run = 0, turn = [0, 0], tilt = 0, shut = 0, hand, push, puff = 0 }) {
    const w = stride * Math.PI * 2;
    const hop = run * 0.035 * Math.abs(Math.sin(w));
    const squash = run * 0.035 * Math.cos(w * 2);
    trunk.position.set(0, 0.45 + hop, -0.1);
    trunk.rotation.x = run * 0.05 * Math.sin(w);
    trunk.scale.set(1 + squash * 0.5, 1 - squash, 1 + squash * 0.5);
    head.position.set(0, 0.64 + hop * 1.3, 0.25 + 0.03 * run);
    head.rotation.set(-turn[1], turn[0], tilt, 'YXZ');
    // The wind comes from the front: cheeks go wide, the face gets flat.
    head.scale.set(1 + puff * 0.13, 1 - puff * 0.05, 1 - puff * 0.09);
    nose.scale.setScalar(1 + 0.07 * Math.sin(w * 3));
    for (const { eye, bow } of eyes) {
      eye.visible = shut < 0.8;
      bow.visible = !eye.visible;
      eye.scale.y = 1 - shut * 0.8;
    }
    arm.visible = Boolean(hand || push);
    second.visible = Boolean(push);
    legs[0].sleeve.visible = !arm.visible;
    legs[1].sleeve.visible = !push;
    legs.forEach(({ x, z, foot, sleeve, size }, i) => {
      const reach = push?.[i] ?? (i === 0 ? hand : undefined);
      if (reach) {
        const one = i ? second : arm;
        foot.position.set(...reach);
        // Palm to the front, fingers up: stop.
        foot.rotation.set(push ? -0.95 : -1.25, 0, 0);
        foot.scale.setScalar(1.5);
        // From inside the chest to the wrist, as long as it has to be.
        const from = v(x * 0.6, 0.31, z - 0.06);
        const way = foot.position.clone().sub(from);
        one.scale.y = way.length() / 0.47;
        one.position.copy(from).addScaledVector(way, 0.48);
        one.quaternion.setFromUnitVectors(v(0, 1, 0), way.normalize());
        return;
      }
      foot.scale.setScalar(size);
      const at = w + [0, Math.PI, Math.PI, 0][i];
      const swing = run * 0.15 * Math.cos(at);
      const lift = run * 0.09 * Math.max(0, Math.sin(at));
      foot.position.set(x, 0.035 + lift, z + swing + 0.05);
      foot.rotation.set(run * 0.7 * Math.max(0, Math.sin(at)), 0, 0);
      sleeve.rotation.set(0, 0, 0);
      sleeve.scale.setScalar(1);
      sleeve.position.set(x * 0.94, 0.19 + lift * 0.6, z * 0.92 + swing * 0.5);
    });
  }
  return { holder, pose };
}
