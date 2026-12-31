/** Animals from clay. Each looks along +z and is about one unit big; what moves is named. */
import * as THREE from 'three';
import { furry, wet } from '/domino/cat.js';
import { clay, limb, lump, own } from '/kit/clay.js';
import { at, ball, cone, group, mesh, one, pipe, std, TAU } from '/kit/solids.js';

export const vinyl = (more) =>
  std('#ffffff', {
    vertexColors: true,
    roughness: 0.42,
    clearcoat: 0.35,
    clearcoatRoughness: 0.4,
    ...more,
  });
/** An eye that can look about: white ball, iris, pupil and a painted gleam. */
export function eye(r, iris = '#ffb020', { slit = false, white = '#fffdf6' } = {}) {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = iris;
  g.fillRect(0, 0, 512, 512);
  const s = g.createRadialGradient(256, 256, 60, 256, 256, 256);
  s.addColorStop(0, 'rgba(255,255,255,.35)');
  s.addColorStop(0.8, 'rgba(0,0,0,.12)');
  s.addColorStop(1, 'rgba(0,0,0,.75)');
  g.fillStyle = s;
  g.fillRect(0, 0, 512, 512);
  g.fillStyle = '#0c0a10';
  g.beginPath();
  g.ellipse(256, 256, slit ? 46 : 140, slit ? 190 : 140, 0, 0, 7);
  g.fill();
  g.fillStyle = '#ffffff';
  g.beginPath();
  g.arc(176, 168, 46, 0, 7);
  g.arc(330, 340, 20, 0, 7);
  g.fill();
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const cap = new THREE.SphereGeometry(r * 1.012, 48, 24, 0, TAU, 0, 0.72);
  const [uv, p] = [cap.attributes.uv, cap.attributes.position];
  const rim = r * 1.012 * Math.sin(0.72);
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, 0.5 + (p.getX(i) / rim) * 0.5, 0.5 - (p.getZ(i) / rim) * 0.5);
  cap.rotateX(Math.PI / 2);
  const o = group(
    new THREE.Mesh(new THREE.SphereGeometry(r, 48, 32), wet({ color: white, roughness: 0.15 })),
    new THREE.Mesh(
      cap,
      wet({ map, roughness: 0.2, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.18 }),
    ),
  );
  return o;
}
/** Two eyes with lids of the skin: lid 0 open, 1 shut; look [right, up]. */
export function pair(holder, r, [x, y, z], skin, iris, more = {}) {
  const balls = [-1, 1].map((k) => at(eye(r, iris, more), k * x, y, z));
  const lids = [-1, 1].map((k) =>
    at(
      mesh(
        new THREE.SphereGeometry(r * 1.09, 40, 20, 0, TAU, 0, Math.PI / 2),
        std(skin, { roughness: 0.5, side: THREE.DoubleSide }),
      ),
      k * x,
      y,
      z,
    ),
  );
  holder.add(...balls, ...lids);
  const out = more.out ?? 0.25;
  return ({ lid = 0.2, look = [0, 0], anger = 0 }) => {
    balls.forEach((b, i) => {
      b.rotation.set(-look[1], look[0] + (i ? 1 : -1) * out, 0, 'YXZ');
    });
    lids.forEach((l, i) => {
      l.rotation.set(-1.25 + 2.6 * lid, (i ? 1 : -1) * out, (i ? 1 : -1) * anger, 'YXZ');
    });
  };
}
const teeth = (list, r, h, down) => {
  const all = list.map(([x, y, z, k = 1]) => {
    const g = new THREE.ConeGeometry(r * k, h * k, 14).translate(0, (h * k) / 2, 0);
    if (down) g.rotateX(Math.PI);
    return g.translate(x, y, z);
  });
  return mesh(one(all), std('#fffbea', { roughness: 0.25, clearcoat: 0.8 }));
};
/** Points on a mouth: a horse shoe from the left corner over the front to the right one. */
const shoe = (n, wide, deep, y, from = 0, rise = 0) =>
  Array.from({ length: n }, (_, i) => {
    const a = Math.PI * (0.02 + (0.96 * i) / (n - 1));
    const z = Math.sin(a) ** 0.75;
    return [-Math.cos(a) * wide, y + rise * (1 - z), from + z * deep, 0.75 + 0.45 * hashy(i)];
  });
const hashy = (i) => Math.abs(Math.sin(i * 91.7) * 47.3) % 1;

/** A dinosaur: its head on a neck. jaw 0 shut, 1 wide open. */
export function rex() {
  const [skin, dark, light] = ['#6fae3d', '#3f7a2c', '#e4d59a'];
  const spots = (p, c) => {
    const s = Math.sin(p.x * 9) * Math.sin(p.z * 7 + 1) * Math.sin(p.y * 8 + 2);
    if (p.y > 0.12) c.lerp(new THREE.Color(dark), clampy((s - 0.12) * 5) * 0.75);
  };
  const top = mesh(
    clay(
      [
        lump([0, 0.32, -0.25], [0.44, 0.36, 0.5], skin),
        lump([0, 0.2, 0.45], [0.36, 0.22, 0.62], skin, { melt: 0.2 }),
        lump([0, 0.24, 0.95], [0.27, 0.19, 0.2], skin, { melt: 0.16 }),
        lump([-0.25, 0.55, 0.06], [0.15, 0.1, 0.24], dark, { turn: [0.25, 0, 0.2] }),
        lump([0.25, 0.55, 0.06], [0.15, 0.1, 0.24], dark, { turn: [0.25, 0, -0.2] }),
        limb([0, 0.2, -0.45], [0, -1.7, -1.35], 0.4, 0.78, skin, { melt: 0.3 }),
        limb([0, -1.7, -1.35], [0, -3.4, -1.6], 0.78, 0.95, skin, { melt: 0.3 }),
        ...[0, 1, 2, 3, 4].map((i) =>
          lump([0, 0.62 - 0.27 * i - 0.05 * i * i, -0.56 - 0.24 * i], [0.05, 0.16, 0.15], dark, {
            turn: [-0.5, 0, 0],
          }),
        ),
        lump([-0.11, 0.39, 1.08], [0.035, 0.03, 0.04], '#22381a', { cut: true, melt: 0.02 }),
        lump([0.11, 0.39, 1.08], [0.035, 0.03, 0.04], '#22381a', { cut: true, melt: 0.02 }),
        lump([0, -0.03, 0.55], [0.3, 0.12, 0.62], '#b8323c', { cut: true, melt: 0.03 }),
      ],
      {
        step: 0.032,
        melt: 0.13,
        paint: (p, c) => {
          if (p.y < -0.1 && p.z > -0.9 - p.y * -0.3)
            c.lerp(
              new THREE.Color(light),
              // Only the belly is light; his sides are green, so that one sees where the arms begin.
              0.75 *
                clampy((-0.1 - p.y) * 3) *
                clampy((p.z + 0.65 - p.y * 0.55) * 4) *
                clampy((0.36 - 0.1 * p.y - Math.abs(p.x)) * 5),
            );
          spots(p, c);
        },
      },
    ),
    vinyl(),
  );
  const low = new THREE.Group();
  low.add(
    mesh(
      clay(
        [
          lump([0, -0.08, 0.5], [0.31, 0.13, 0.62], skin),
          lump([0, -0.12, 0.15], [0.33, 0.15, 0.32], skin),
          lump([0, 0.05, 0.52], [0.23, 0.11, 0.5], '#b8323c', { cut: true, melt: 0.03 }),
        ],
        {
          step: 0.032,
          melt: 0.1,
          paint: (p, c) => {
            if (p.y < -0.1) c.lerp(new THREE.Color(light), 0.8 * clampy((-0.1 - p.y) * 9));
          },
        },
      ),
      vinyl(),
    ),
    mesh(
      ball(0.15, 0, -0.02, 0.5, 1, 0.42, 2.6),
      std('#ff7f8c', { roughness: 0.25, clearcoat: 1 }),
    ),
    teeth(shoe(13, 0.255, 0.56, 0.0, 0.48), 0.036, 0.15, false),
  );
  low.position.set(0, -0.02, -0.08);
  const o = group(top, low, teeth(shoe(15, 0.285, 0.58, 0.075, 0.48), 0.042, 0.19, true));
  const eyes = pair(o, 0.125, [0.265, 0.45, 0.2], dark, '#ffc21f', { slit: true, out: 0.42 });
  // Two arms that are no use to anybody.
  const arms = [-1, 1].map((k) =>
    at(
      mesh(
        clay(
          [
            // The shoulder starts deep in the body: before, the arm hung in the air beside it.
            limb([-k * 0.16, 0.1, -0.34], [k * 0.02, -0.02, 0], 0.17, 0.115, skin),
            limb([k * 0.02, -0.02, 0], [k * 0.07, -0.2, 0.17], 0.115, 0.07, skin),
            limb([k * 0.07, -0.2, 0.17], [0, -0.14, 0.38], 0.065, 0.045, skin),
            limb([0, -0.14, 0.38], [-0.05, -0.2, 0.47], 0.025, 0.012, light),
            limb([0, -0.14, 0.38], [0.05, -0.2, 0.47], 0.025, 0.012, light),
          ],
          { step: 0.016, melt: 0.05 },
        ),
        vinyl(),
      ),
      k * 0.42,
      -1.0,
      -0.5,
    ),
  );
  o.add(...arms);
  return Object.assign(o, {
    act({ jaw = 0, ...more }) {
      low.rotation.x = 0.06 + 0.62 * jaw;
      eyes(more);
      arms.forEach((a, i) => {
        a.rotation.set(-0.5 * (more.wave ?? 0), 0, (i ? 1 : -1) * 0.3 * (more.wave ?? 0));
      });
    },
  });
}
export const clampy = (x) => Math.min(1, Math.max(0, x));

/** A shark that stands upright out of the water; the mouth is always ready. */
export function shark() {
  const [blue, white] = ['#5f86a6', '#f4f7f8'];
  const belly = (p, c) => {
    if (p.z > 0.02)
      c.lerp(
        new THREE.Color(white),
        clampy((p.z - 0.05 - Math.max(0, p.y - 0.62) * 0.55 - Math.abs(p.x) * 0.25) * 14),
      );
  };
  const body = mesh(
    clay(
      [
        lump([0, 0.05, 0], [0.5, 1.15, 0.44], blue),
        lump([0, 0.82, 0.16], [0.33, 0.42, 0.33], blue, { turn: [0.42, 0, 0], melt: 0.25 }),
        lump([0, 0.42, 0.34], [0.36, 0.3, 0.26], white, { melt: 0.2 }),
        lump([0, 0.48, 0.52], [0.285, 0.2, 0.3], '#7a1626', { cut: true, melt: 0.04 }),
        limb([0, 0.25, -0.36], [0, 0.3, -0.86], 0.17, 0.03, blue),
        limb([0.4, -0.12, 0.08], [0.98, -0.42, 0.16], 0.15, 0.04, blue),
        limb([-0.4, -0.12, 0.08], [-0.98, -0.42, 0.16], 0.15, 0.04, blue),
        ...[0, 1, 2].flatMap((i) =>
          [-1, 1].map((k) =>
            lump([k * 0.44, 0.12 - 0.09 * i, 0.2], [0.06, 0.016, 0.11], '#33506a', {
              cut: true,
              melt: 0.01,
              turn: [0, 0, k * 0.25],
            }),
          ),
        ),
      ],
      { step: 0.03, melt: 0.12, paint: belly },
    ),
    vinyl({ roughness: 0.25, clearcoat: 0.8 }),
  );
  const o = group(body);
  const mouth = (n, up, k) =>
    Array.from({ length: n }, (_, i) => {
      const a = (0.12 + (0.76 * i) / (n - 1)) * Math.PI;
      return [
        Math.cos(a) * 0.255,
        0.48 + (up ? 1 : -1) * Math.sin(a) * 0.168,
        0.585 + 0.055 * Math.sin(a),
        k,
      ];
    });
  o.add(
    teeth(mouth(11, true, 1), 0.034, 0.11, true),
    teeth(mouth(9, false, 0.9), 0.034, 0.11, false),
  );
  o.add(mesh(ball(0.12, 0, 0.36, 0.42, 1.3, 0.5, 1), std('#ff8f9c', { roughness: 0.3 })));
  const eyes = pair(o, 0.085, [0.27, 0.86, 0.34], blue, '#1a2230', { out: 0.4 });
  return Object.assign(o, { act: (m) => eyes(m) });
}

/** A giant with one horn too many: only its face and its hands are ever seen. */
export function giant() {
  const [skin, dark] = ['#8a5fd0', '#5a349c'];
  const face = mesh(
    clay(
      [
        lump([0, 0, 0], [1, 0.86, 0.72], skin),
        lump([0, -0.32, 0.3], [0.78, 0.42, 0.52], skin, { melt: 0.3 }),
        lump([0, 0.42, 0.42], [0.72, 0.15, 0.26], dark, { melt: 0.12 }),
        lump([0, -0.02, 0.76], [0.15, 0.11, 0.12], dark, { melt: 0.1 }),
        limb([-0.95, 0.05, -0.1], [-1.35, 0.3, -0.15], 0.2, 0.09, skin),
        limb([0.95, 0.05, -0.1], [1.35, 0.3, -0.15], 0.2, 0.09, skin),
        lump([0, -0.44, 0.72], [0.5, 0.15, 0.3], '#4a1030', { cut: true, melt: 0.05 }),
      ],
      {
        step: 0.045,
        melt: 0.16,
        paint: (p, c) => {
          const s = Math.sin(p.x * 8 + 2) * Math.sin(p.y * 9) * Math.sin(p.z * 7);
          if (p.y > 0) c.lerp(new THREE.Color(dark), clampy((s - 0.25) * 6) * 0.7);
        },
      },
    ),
    vinyl({ roughness: 0.5 }),
  );
  const horn = (k) =>
    mesh(
      clay(
        [
          limb([k * 0.52, 0.62, 0], [k * 0.86, 1.02, 0.05], 0.17, 0.1, '#f2e2bb'),
          limb([k * 0.86, 1.02, 0.05], [k * 0.8, 1.4, 0.12], 0.1, 0.02, '#f2e2bb'),
        ],
        { step: 0.035, melt: 0.08 },
      ),
      vinyl(),
    );
  // Shoulders, a belly and two arms in the air, so that nobody takes it for a balloon.
  const body = mesh(
    clay(
      [
        lump([0, -2.1, -0.35], [1.35, 1.5, 0.8], skin),
        limb([-1.05, -1.35, -0.3], [-1.75, -0.75, 0.05], 0.36, 0.27, skin),
        limb([-1.75, -0.75, 0.05], [-1.62, -0.1, 0.3], 0.27, 0.24, skin),
        limb([1.05, -1.35, -0.3], [1.75, -0.75, 0.05], 0.36, 0.27, skin),
        limb([1.75, -0.75, 0.05], [1.62, -0.1, 0.3], 0.27, 0.24, skin),
        lump([0, -2.0, 0.2], [0.85, 1.1, 0.5], '#c9a8f2', { melt: 0.12 }),
        ...[-1, 1].flatMap((k) =>
          [-0.2, 0, 0.2].map((x) =>
            limb(
              [k * 1.62 + x, 0.05, 0.32],
              [k * 1.62 + x * 1.5, 0.3, 0.46],
              0.1,
              0.03,
              '#f2e2bb',
              { melt: 0.05 },
            ),
          ),
        ),
      ],
      { step: 0.055, melt: 0.18 },
    ),
    vinyl({ roughness: 0.5 }),
  );
  const o = group(
    face,
    body,
    horn(-1),
    horn(1),
    teeth(
      [
        [-0.36, -0.55, 0.8],
        [-0.13, -0.58, 0.87, 0.8],
        [0.13, -0.58, 0.87, 0.8],
        [0.36, -0.55, 0.8],
      ],
      0.07,
      0.22,
      false,
    ),
    teeth(
      [
        [-0.25, -0.33, 0.9, 0.7],
        [0.25, -0.33, 0.9, 0.7],
      ],
      0.07,
      0.22,
      true,
    ),
  );
  const eyes = pair(o, 0.24, [0.36, 0.22, 0.56], dark, '#ff5f3f', { out: 0.12 });
  return Object.assign(o, { act: (m) => eyes(m) });
}
const FUR = { long: 0.03, dense: 95, layers: 18, root: 0.55 };
/** Fur over clay in its own colours. */
export const coat = (lumps, more = {}, fur = {}) => {
  const g = clay(lumps, { step: 0.03, melt: 0.1, ...more });
  return furry(g, own(g), { ...FUR, ...fur });
};
/** A big dog with a bad mood that is not meant badly. */
export function dog({ tan = '#b9793e', cream = '#f6e3c4', dark = '#4a2c1a' } = {}) {
  const top = coat([
    lump([0, 0.28, 0], [0.4, 0.36, 0.36], tan),
    lump([0, 0.08, 0.3], [0.29, 0.2, 0.26], cream, { melt: 0.14 }),
    lump([-0.15, -0.02, 0.36], [0.16, 0.16, 0.18], cream),
    lump([0.15, -0.02, 0.36], [0.16, 0.16, 0.18], cream),
    lump([0, 0.4, 0.28], [0.05, 0.2, 0.1], cream, { melt: 0.05 }),
    lump([-0.17, 0.47, 0.25], [0.1, 0.05, 0.08], tan, { turn: [0, 0, 0.35] }),
    lump([0.17, 0.47, 0.25], [0.1, 0.05, 0.08], tan, { turn: [0, 0, -0.35] }),
  ]);
  const jaw = group(
    coat([
      lump([0, -0.13, 0.2], [0.22, 0.09, 0.24], cream),
      lump([0, -0.02, 0.24], [0.15, 0.09, 0.2], '#7a1626', { cut: true, melt: 0.03 }),
    ]),
    mesh(ball(0.09, 0, -0.07, 0.3, 1, 0.4, 1.7), std('#ff7f8c', { roughness: 0.25 })),
  );
  const ears = [-1, 1].map((k) =>
    at(
      coat([
        limb([0, 0, 0], [k * 0.16, -0.12, 0.03], 0.1, 0.12, dark),
        limb([k * 0.16, -0.12, 0.03], [k * 0.17, -0.36, 0.08], 0.12, 0.07, dark),
      ]),
      k * 0.31,
      0.5,
      0,
    ),
  );
  const body = coat(
    [
      lump([0, -0.62, -0.18], [0.52, 0.62, 0.45], tan),
      lump([0, -0.5, 0.1], [0.32, 0.5, 0.24], cream),
      lump([-0.3, -0.72, 0.16], [0.17, 0.5, 0.18], tan),
      lump([0.3, -0.72, 0.16], [0.17, 0.5, 0.18], tan),
    ],
    { step: 0.04 },
  );
  // Round the neck, only where one can see them, each pointing outwards.
  const spikes = Array.from({ length: 9 }, (_, i) =>
    cone(0.036, 0.12, 0, 0, 0, 16)
      .rotateX(Math.PI / 2)
      .translate(0, 0, 0.48)
      .rotateY(((i - 4) / 9) * TAU * 0.52),
  );
  const collar = at(
    group(
      mesh(
        new THREE.TorusGeometry(0.385, 0.055, 14, 60).rotateX(Math.PI / 2),
        std('#d8283c', { roughness: 0.35 }),
      ),
      mesh(one(spikes), std('#e8ecf2', { metalness: 1, roughness: 0.2 })),
    ),
    0,
    -0.17,
    -0.03,
  );
  const nose = mesh(
    ball(0.075, 0, 0.17, 0.545, 1.25, 0.85, 0.7),
    std('#17110f', { roughness: 0.18, clearcoat: 1 }),
  );
  const head = group(top, jaw, ...ears, nose);
  const eyes = pair(head, 0.092, [0.165, 0.33, 0.275], '#8a5628', '#6a3a18', { out: 0.16 });
  const o = group(body, collar, head);
  return Object.assign(o, {
    head,
    act({ open = 0, flop = 0, ...m }) {
      jaw.rotation.x = 0.75 * open;
      jaw.position.y = -0.09 * open;
      ears.forEach((e, i) => {
        e.rotation.set(0, 0, (i ? 1 : -1) * 0.8 * flop);
      });
      eyes(m);
    },
  });
}
/** horns: false for a cow somebody has to sit on. */
export function cow({ horns = true } = {}) {
  const [white, black, pink] = ['#fbf7f0', '#2a2628', '#f2a7a0'];
  const o = group(
    coat(
      [
        lump([0, 0.24, 0], [0.33, 0.38, 0.32], white),
        lump([0, -0.08, 0.2], [0.27, 0.21, 0.27], pink, { melt: 0.16 }),
        lump([0, 0.6, 0.02], [0.15, 0.09, 0.14], white),
        limb([0, 0.05, -0.15], [0, -0.75, -0.3], 0.27, 0.4, white, { melt: 0.2 }),
        lump([-0.1, -0.03, 0.46], [0.035, 0.045, 0.05], '#8a4a4a', { cut: true, melt: 0.02 }),
        lump([0.1, -0.03, 0.46], [0.035, 0.045, 0.05], '#8a4a4a', { cut: true, melt: 0.02 }),
      ],
      {
        paint: (p, c) => {
          const s =
            Math.sin(p.x * 5.2 + 1.1) * Math.sin(p.y * 4.6 + 0.6) + 0.35 * Math.sin(p.z * 7);
          if (p.y > 0.12 || p.z < 0) c.lerp(new THREE.Color(black), clampy((s - 0.32) * 12));
        },
      },
      { long: 0.016, dense: 150 },
    ),
    ...[-1, 1].map((k) =>
      at(
        coat(
          [
            limb([0, 0, 0], [k * 0.27, -0.03, 0.02], 0.055, 0.09, black),
            lump([k * 0.33, -0.05, 0.02], [0.08, 0.07, 0.05], black),
          ],
          {},
          { long: 0.018 },
        ),
        k * 0.3,
        0.43,
        -0.03,
      ),
    ),
    horns &&
      mesh(
        clay(
          [-1, 1].flatMap((k) => [
            limb([k * 0.17, 0.57, -0.02], [k * 0.29, 0.7, 0], 0.055, 0.045, '#f0dfb8'),
            limb([k * 0.29, 0.7, 0], [k * 0.27, 0.84, 0.03], 0.045, 0.012, '#f0dfb8'),
          ]),
          { step: 0.016, melt: 0.03 },
        ),
        vinyl(),
      ),
    mesh(
      new THREE.TorusGeometry(0.33, 0.03, 12, 48).rotateX(1.35).translate(0, -0.42, -0.16),
      std('#7a4a24'),
    ),
    mesh(pipe(0.05, 0.1, 0.15, 0, -0.56, 0.2), std('#e8b84a', { metalness: 1, roughness: 0.25 })),
  );
  const eyes = pair(o, 0.07, [0.2, 0.27, 0.255], '#d8cfc4', '#3a2418', { out: 0.35 });
  return Object.assign(o, { act: (m) => eyes(m) });
}
export function elephant() {
  const [grey, pink] = ['#93a0ae', '#e8a9a8'];
  const skin = vinyl({ roughness: 0.75, clearcoat: 0 });
  const trunk = [
    [0, 0.1, 0.32],
    [0, -0.16, 0.5],
    [0, -0.42, 0.5],
    [0, -0.62, 0.55],
    [0.02, -0.68, 0.72],
  ];
  const o = group(
    mesh(
      clay(
        [
          lump([0, 0.3, 0], [0.4, 0.42, 0.38], grey),
          ...trunk
            .slice(1)
            .map((p, i) =>
              limb(trunk[i], p, 0.16 - 0.028 * i, 0.135 - 0.024 * i, grey, { melt: 0.07 }),
            ),
          limb([0, 0.05, -0.15], [0, -0.75, -0.3], 0.32, 0.44, grey, { melt: 0.2 }),
        ],
        {
          step: 0.03,
          melt: 0.12,
          paint: (p, c) => {
            if (p.z > 0.4 && Math.sin(p.y * 46) > 0.82) c.multiplyScalar(0.86);
          },
        },
      ),
      skin,
    ),
    mesh(
      clay(
        [-1, 1].map((k) =>
          limb([k * 0.2, -0.02, 0.33], [k * 0.27, -0.24, 0.55], 0.05, 0.022, '#fff6e0'),
        ),
        { step: 0.016, melt: 0.02 },
      ),
      vinyl(),
    ),
  );
  const ears = [-1, 1].map((k) =>
    at(
      mesh(
        clay(
          [
            lump([k * 0.3, -0.02, 0], [0.34, 0.42, 0.055], grey),
            lump([k * 0.31, -0.03, 0.045], [0.24, 0.31, 0.03], pink),
          ],
          { step: 0.026, melt: 0.03 },
        ),
        skin,
      ),
      k * 0.33,
      0.33,
      -0.05,
    ),
  );
  o.add(...ears);
  const eyes = pair(o, 0.062, [0.2, 0.3, 0.315], '#7f8b98', '#3a2a20', { out: 0.3 });
  return Object.assign(o, {
    act({ flap = 0, ...m }) {
      eyes(m);
      ears.forEach((e, i) => {
        e.rotation.y = (i ? 1 : -1) * (-0.35 + 0.5 * flap);
      });
    },
  });
}
