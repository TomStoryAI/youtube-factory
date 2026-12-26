// The giant spider: eight planted legs, a furry body, two big eyes and two fangs. Runs towards +z.
import * as THREE from 'three';
import { ball, clamp, eyes, mat, mesh, mix, node, smooth, TAU, Tube } from './kit.js';

const P = (x, y, z) => new THREE.Vector3(x, y, z);
/** From the middle of the body to the tips of the fangs. */
export const SNOUT = 1.75;
const FEET = [
  [2.75, 2.7],
  [3.6, 0.95],
  [3.7, -1.1],
  [3.05, -3.3],
];

export function spider(parent) {
  const root = node(parent);
  const fur = '#3a2358';
  const band = '#ff8a2b';
  const body = node(root);
  const skin = mat(fur, { roughness: 0.85 });
  mesh(ball, skin, body, [0, 0, 0], [1.12, 0.92, 1.15]);
  const back = node(body, 0, 0.55, -1.0);
  const abdomen = new Tube(
    back,
    46,
    (k, up) => {
      if (up > 0.35 && k > 0.2 && k < 0.9 && Math.sin(k * 24) > 0.45) return band;
      return Math.sin(k * 90) > 0.8 ? '#4c3070' : fur;
    },
    40,
  );
  abdomen.shape(
    [P(0, -0.3, 0.3), P(0, 0.1, -0.5), P(0, 0.5, -1.7), P(0, 0.45, -2.9), P(0, 0.2, -3.6)],
    [
      [0.35, 0.35],
      [1.15, 1.05],
      [1.75, 1.6],
      [1.3, 1.2],
      [0.12, 0.12],
    ],
  );
  // Short stiff hairs make the outline furry.
  const hair = new THREE.ConeGeometry(0.035, 0.34, 6);
  const up = P(0, 1, 0);
  for (let i = 0; i < 90; i++) {
    const y = 1 - (i / 89) * 1.1;
    const r = Math.sqrt(1 - y * y);
    const a = i * 2.39996;
    const dir = P(Math.cos(a) * r, y, Math.sin(a) * r);
    if (dir.z > 0.45 && dir.y < 0.75) continue;
    const h = mesh(hair, skin, body, [dir.x * 1.16, dir.y * 0.98, dir.z * 1.18]);
    h.quaternion.setFromUnitVectors(up, dir);
    h.castShadow = false;
  }

  const face = node(body, 0, 0.12, 0.72);
  const big = eyes(face, { size: 0.42, gap: 0.43, y: 0.3, z: 0.28, pupil: 0.42 });
  const shine = mat('#120a1c', { roughness: 0.08 });
  for (const s of [-1, 1]) {
    mesh(ball, shine, face, [s * 0.93, 0.32, 0.02], [0.17, 0.18, 0.15]);
    mesh(ball, shine, face, [s * 0.3, 0.86, 0.02], [0.15, 0.16, 0.13]);
    const brow = mesh(ball, mat(band), face, [s * 0.46, 0.8, 0.36], [0.36, 0.085, 0.13]);
    brow.rotation.z = s * 0.38;
  }
  const mouth = node(face, 0, -0.42, 0.26);
  mesh(ball, mat('#5b1026', { roughness: 0.5 }), mouth, [0, 0, 0], [0.42, 0.3, 0.2]);
  const tongue = mesh(
    ball,
    mat('#ff7f9a', { roughness: 0.4 }),
    mouth,
    [0, -0.1, 0.1],
    [0.2, 0.1, 0.14],
  );
  const fangs = [-1, 1].map((s) => {
    const f = node(face, s * 0.4, -0.35, 0.42);
    mesh(ball, mat('#54347c', { roughness: 0.8 }), f, [0, -0.06, 0.06], [0.23, 0.33, 0.25]);
    const tooth = new Tube(f, 14, () => '#fff3dc', 14);
    tooth.shape(
      [
        P(0, -0.25, 0.1),
        P(s * 0.06, -0.52, 0.22),
        P(-s * 0.05, -0.8, 0.2),
        P(-s * 0.17, -0.98, 0.08),
      ],
      [
        [0.13, 0.13],
        [0.11, 0.11],
        [0.07, 0.07],
        [0.012, 0.012],
      ],
    );
    return { f, s };
  });
  const legs = FEET.flatMap(([x, z], i) =>
    [-1, 1].map((s) => ({
      s,
      i,
      x,
      z,
      phase: (i + (s > 0 ? 1 : 0)) % 2 ? 0.5 : 0,
      tube: new Tube(root, 44, (k) => (Math.sin(k * 21 + 0.6) > 0.5 ? band : fur), 16),
      foot: P(0, 0, 0),
    })),
  );
  const stride = 2.6;
  return {
    root,
    body,
    legs,
    stride,
    mouth: () => face.localToWorld(P(0, -0.55, 0.55)),
    /** ph: step phase; run 0..1; at: middle of the body; feet: how far the feet moved along; wall: no foot behind this z. */
    pose(ph, run, { at = [0, 2.5, 0], open = 0.2, feet = 0, look = 0, rear = 0, wall = 1e3 } = {}) {
      const bob = run * 0.09 * Math.sin(ph * 2);
      body.position.set(at[0], at[1] + bob, at[2]);
      body.rotation.set(-rear * 0.3, 0, run * 0.035 * Math.sin(ph));
      back.rotation.x = 0.05 * run * Math.sin(ph * 2 + 1) + rear * 0.25;
      mouth.scale.set(1 + open * 0.15, 0.35 + open * 0.95, 1);
      tongue.position.y = -0.1 - open * 0.06;
      for (const { f, s } of fangs) f.rotation.set(-open * 0.55, 0, s * open * 0.42);
      big.look(look, -0.25);
      for (const leg of legs) {
        const p = (((ph / TAU + leg.phase + leg.i * 0.07) % 1) + 1) % 1;
        const stand = p < 0.6;
        const k = stand ? p / 0.6 : (p - 0.6) / 0.4;
        const half = stride * 0.3;
        const slide = stand ? mix(half, -half, k) : mix(-half, half, smooth(0, 1, k));
        const lift = stand ? 0 : Math.sin(k * Math.PI) * 0.75;
        const front = leg.i === 0 ? rear : 0;
        const foot = leg.foot.set(
          leg.s * (leg.x + front * 0.2),
          0.06 + run * lift + front * 2.6,
          Math.min(wall, leg.z + feet + run * slide + front * 0.5),
        );
        const hip = P(at[0] + leg.s * 0.8, at[1] + bob - 0.1, at[2] + 0.75 - leg.i * 0.5);
        const knee = hip
          .clone()
          .lerp(foot, 0.45)
          .add(P(leg.s * 0.35, 0, 0));
        knee.y = Math.max(hip.y, foot.y) + 1.55 + 0.2 * leg.i * (leg.i < 3 ? 1 : 0.4);
        const shin = knee
          .clone()
          .lerp(foot, 0.55)
          .add(P(leg.s * 0.32, 0.1, 0));
        leg.tube.shape(
          [
            hip,
            hip
              .clone()
              .lerp(knee, 0.55)
              .add(P(0, 0.2, 0)),
            knee,
            shin,
            foot,
          ],
          [
            [0.3, 0.3],
            [0.27, 0.27],
            [0.2, 0.2],
            [0.14, 0.14],
            [0.06, 0.06],
          ],
        );
      }
    },
  };
}

/** Somebody wrapped in silk: only the eyes look out. */
export function cocoon(parent, bandColor) {
  const root = node(parent);
  const silk = mat('#f6f1ff', { roughness: 0.75 });
  mesh(ball, silk, root, [0, 0, 0], [0.4, 0.78, 0.4]);
  for (let i = 0; i < 9; i++) {
    const y = -0.6 + i * 0.15;
    const r = 0.4 * Math.sqrt(Math.max(0.02, 1 - (y / 0.78) ** 2));
    const ring = mesh(new THREE.TorusGeometry(r, 0.03, 8, 30), silk, root, [0, y, 0]);
    ring.rotation.set(Math.PI / 2 + 0.28 * (i % 2 ? 1 : -1), 0, 0);
  }
  mesh(
    new THREE.TorusGeometry(0.33, 0.045, 10, 30),
    mat(bandColor),
    root,
    [0, 0.48, 0],
  ).rotation.x = Math.PI / 2;
  const look = eyes(root, { size: 0.1, gap: 0.12, y: 0.28, z: 0.36 });
  return {
    root,
    look: (t) => {
      look.look(Math.sin(t * 5), 0.2);
      look.open(1.2 * (1 - clamp(Math.sin(t * 2.1) * 20 - 19)));
    },
  };
}
