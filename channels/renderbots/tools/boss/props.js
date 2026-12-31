/** Six ages and the internet: their people, their cups and what stands behind the cat. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { EDGE, FLOOR, hash, lerp } from './model.mjs';

const TAU = Math.PI * 2;
export const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const std = (color, more = {}) =>
  new THREE.MeshPhysicalMaterial({ color, roughness: 0.65, ...more });
export const mesh = (g, m) => {
  const o = new THREE.Mesh(g, m);
  o.castShadow = o.receiveShadow = true;
  return o;
};
export const group = (...parts) => new THREE.Group().add(...parts.filter(Boolean));
export const round = (w, h, d, r, x = 0, y = 0, z = 0) =>
  new RoundedBoxGeometry(w, h, d, 5, r).translate(x, y, z);
export const pipe = (a, b, h, x = 0, y = 0, z = 0, n = 36) =>
  new THREE.CylinderGeometry(a, b, h, n).translate(x, y, z);
export const ball = (r, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) =>
  new THREE.SphereGeometry(r, 40, 28).scale(sx, sy, sz).translate(x, y, z);
const ring = (r, a, x = 0, y = 0, z = 0) =>
  new THREE.TorusGeometry(r, a, 14, 56).rotateX(Math.PI / 2).translate(x, y, z);
const lathe = (list, n = 56) =>
  new THREE.LatheGeometry(
    list.map(([x, y]) => new THREE.Vector2(Math.max(0.0001, x), y)),
    n,
  );
const one = (list) => mergeGeometries(list.map((g) => (g.index ? g.toNonIndexed() : g)));
const glow = (color, k = 1.6) =>
  new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k) });
/** Signs are painted twice as fine as they are planned: the film is 4K. */
const FINE = 2;
const easel = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w * FINE;
  c.height = h * FINE;
  c.getContext('2d').scale(FINE, FINE);
  return c;
};
export const paint = (w, h, draw) => {
  const c = easel(w, h);
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 16;
  return t;
};
const speckle = (g, w, h, n, dark, light, k = 0) => {
  for (let i = 0; i < n; i++) {
    g.fillStyle = i % 2 ? dark : light;
    const r = 1 + 5 * hash(i, k + 3);
    g.beginPath();
    g.ellipse(hash(i, k + 1) * w, hash(i, k + 2) * h, r * 1.6, r, hash(i, k + 4) * 3, 0, 7);
    g.fill();
  }
};
/** She as a sign: how every age draws her. */
export function sign(g, x, y, s, colour) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.fillStyle = colour;
  g.beginPath();
  g.ellipse(0, 34, 30, 42, 0, 0, 7);
  g.fill();
  g.beginPath();
  g.ellipse(0, -28, 27, 23, 0, 0, 7);
  g.fill();
  for (const k of [-1, 1]) {
    g.beginPath();
    g.moveTo(k * 26, -30);
    g.lineTo(k * 25, -66);
    g.lineTo(k * 4, -47);
    g.fill();
  }
  g.lineWidth = 9;
  g.lineCap = 'round';
  g.strokeStyle = colour;
  g.beginPath();
  g.moveTo(24, 66);
  g.bezierCurveTo(74, 66, 40, 14, 62, -2);
  g.stroke();
  g.restore();
}
const pawPrint = (g, x, y, s, colour) => {
  g.fillStyle = colour;
  g.beginPath();
  g.ellipse(x, y + 12 * s, 24 * s, 19 * s, 0, 0, 7);
  g.fill();
  for (const [a, b] of [
    [-27, -12],
    [-10, -27],
    [10, -27],
    [27, -12],
  ]) {
    g.beginPath();
    g.ellipse(x + a * s, y + b * s, 8.5 * s, 11 * s, 0, 0, 7);
    g.fill();
  }
};
const GOLD = () => std('#ffc233', { metalness: 1, roughness: 0.2, envMapIntensity: 1.6 });

// ---- People: little round figures that kneel. They look along +z.
const SKIN = ['#f2c29b', '#c98a5e', '#8f5a3a', '#e9b088', '#a86d45'];
/** pose(k): 0 upright, 1 forehead on the ground. */
export function person({ skin = SKIN[0], cloth = '#fff', more = {}, bare = false, dress }) {
  const flesh = std(skin, { roughness: 0.55, sheen: 0.4 });
  const robe = std(cloth, { roughness: 0.85, ...more });
  const low = mesh(
    lathe([
      [0, 0],
      [0.3, 0],
      [0.335, 0.05],
      [0.32, 0.16],
      [0.26, 0.3],
      [0.2, 0.38],
      [0, 0.42],
    ]).scale(1, 1, 1.12),
    robe,
  );
  const top = new THREE.Group();
  top.position.set(0, 0.28, -0.03);
  top.add(
    mesh(
      lathe([
        [0, -0.08],
        [0.2, -0.04],
        [0.235, 0.12],
        [0.22, 0.3],
        [0.15, 0.41],
        [0.075, 0.45],
        [0, 0.46],
      ]).scale(1, 1, 0.82),
      bare ? flesh : robe,
    ),
  );
  const head = new THREE.Group();
  head.position.set(0, 0.64, 0.02);
  const dark = std('#1a1210', { roughness: 0.2 });
  head.add(
    mesh(ball(0.235, 0, 0, 0, 1, 1.02, 0.97), flesh),
    mesh(ball(0.036, 0, -0.02, 0.232), flesh),
    ...[-1, 1].map((k) => mesh(ball(0.028, k * 0.085, 0.035, 0.215, 1, 1.35, 0.6), dark)),
    ...[-1, 1].map((k) => mesh(ball(0.05, k * 0.235, -0.01, 0, 0.5, 1, 0.8), flesh)),
  );
  top.add(head);
  const arms = [-1, 1].map((k) => {
    const a = new THREE.Group();
    a.position.set(k * 0.215, 0.31, 0);
    a.add(
      mesh(
        new THREE.CapsuleGeometry(0.062, 0.2, 8, 20).translate(0, -0.12, 0),
        bare ? flesh : robe,
      ),
      mesh(new THREE.CapsuleGeometry(0.05, 0.16, 8, 20).translate(0, -0.3, 0), flesh),
      mesh(ball(0.066, 0, -0.42, 0), flesh),
    );
    top.add(a);
    return { a, k };
  });
  const all = group(low, top);
  dress?.({ low, top, head, arms, flesh, robe });
  all.pose = (k) => {
    top.rotation.x = lerp(-0.06, 1.32, k);
    head.rotation.x = lerp(-0.32, 0.15, k);
    for (const { a, k: side } of arms)
      a.rotation.set(lerp(-0.5, -2.75, k), 0, side * lerp(0.16, 0.1, k));
  };
  all.pose(0);
  return all;
}
const hairCap = (colour, more = {}) => {
  const g = new THREE.SphereGeometry(0.252, 40, 24, 0, TAU, 0, 1.75).rotateX(-0.42);
  return mesh(g, std(colour, { roughness: 0.9, side: THREE.DoubleSide, ...more }));
};
const shaggy = (colour, n, seed) => {
  const list = [];
  for (let i = 0; i < n; i++) {
    const a = hash(i, seed) * TAU;
    const b = hash(i, seed + 1) * 1.6;
    const p = v(Math.sin(b) * Math.sin(a), Math.cos(b), Math.sin(b) * Math.cos(a) - 0.25);
    if (p.z > 0.45 && p.y < 0.55) continue;
    p.normalize().multiplyScalar(0.235);
    list.push(ball(0.075 + 0.04 * hash(i, seed + 2), p.x, p.y, p.z));
  }
  return mesh(one(list), std(colour, { roughness: 1 }));
};

const caveman = (i) =>
  person({
    skin: SKIN[i % 5],
    cloth: ['#b8793a', '#8a5a30', '#c99a56'][i % 3],
    bare: true,
    dress({ top, head, low }) {
      const spots = paint(256, 128, (g) => {
        g.fillStyle = ['#c98a42', '#9a6536', '#d8ab66'][i % 3];
        g.fillRect(0, 0, 256, 128);
        speckle(g, 256, 128, 60, 'rgba(60,30,10,.75)', 'rgba(60,30,10,.6)', i);
      });
      low.material = std('#fff', { map: spots, roughness: 1 });
      const strap = mesh(
        new THREE.TorusGeometry(0.225, 0.045, 10, 40)
          .rotateX(Math.PI / 2)
          .rotateZ(0.75)
          .translate(0, 0.18, 0),
        low.material,
      );
      strap.scale.z = 0.86;
      top.add(strap);
      head.add(shaggy(['#3a2212', '#5a3318', '#1e130c', '#7a4a22'][i % 4], 46, i * 7));
      if (i % 2) {
        const beard = shaggy(['#5a3318', '#3a2212'][i % 2], 22, i + 40);
        beard.scale.set(0.8, 0.55, 0.7);
        beard.rotation.x = 2.5;
        beard.position.set(0, -0.12, 0.09);
        head.add(beard);
      }
      if (i === 2)
        head.add(
          mesh(
            one([
              new THREE.CapsuleGeometry(0.022, 0.32, 6, 12)
                .rotateZ(Math.PI / 2)
                .translate(0, 0.25, 0.02),
              ...[-1, 1].flatMap((k) => [
                ball(0.036, k * 0.19, 0.27, 0.02),
                ball(0.036, k * 0.19, 0.23, 0.02),
              ]),
            ]),
            std('#f5ecd8'),
          ),
        );
    },
  });
const egyptian = (i) =>
  person({
    skin: SKIN[[1, 4, 2, 1, 4][i]],
    cloth: '#fbf5e6',
    bare: true,
    dress({ top, head, low }) {
      low.add(mesh(ring(0.225, 0.03, 0, 0.35), GOLD()));
      const collar = mesh(
        lathe([
          [0.09, 0.45],
          [0.17, 0.42],
          [0.245, 0.3],
          [0.25, 0.27],
        ]).scale(1, 1, 0.85),
        std('#fff', {
          side: THREE.DoubleSide,
          roughness: 0.4,
          map: paint(256, 64, (g) => {
            ['#ffc233', '#1f6fd0', '#ffc233', '#12a59a', '#ffc233', '#d0452f'].forEach((c, j) => {
              g.fillStyle = c;
              g.fillRect(0, j * 11, 256, 11);
            });
          }),
        }),
      );
      top.add(collar);
      if (i === 2) {
        // The pharaoh, on his knees like everybody else.
        const cloth = std('#fff', {
          side: THREE.DoubleSide,
          map: paint(64, 512, (g) => {
            for (let j = 0; j < 16; j++) {
              g.fillStyle = j % 2 ? '#1c56c8' : '#ffc233';
              g.fillRect(0, j * 32, 64, 32);
            }
          }),
          roughness: 0.5,
        });
        const cap = new THREE.SphereGeometry(0.27, 40, 30, 0, TAU, 0, 1.75).rotateX(-0.4);
        head.add(mesh(cap, cloth));
        for (const k of [-1, 1])
          head.add(
            mesh(round(0.13, 0.42, 0.09, 0.04, k * 0.235, -0.17, 0.06).rotateZ(k * 0.12), cloth),
          );
        head.add(
          mesh(
            new THREE.CapsuleGeometry(0.028, 0.12, 6, 12).translate(0, -0.27, 0.17),
            std('#1b1b22'),
          ),
        );
      } else {
        const wig = std('#15131a', { roughness: 0.5 });
        head.add(hairCap('#15131a', { roughness: 0.5 }));
        for (const k of [-1, 1])
          head.add(mesh(round(0.09, 0.3, 0.26, 0.04, k * 0.225, -0.1, -0.05), wig));
        head.add(mesh(ring(0.25, 0.014, 0, 0.09, 0), GOLD()));
      }
    },
  });
const roman = (i) =>
  person({
    skin: SKIN[[0, 3, 0, 1, 3][i]],
    cloth: '#fdf8ee',
    dress({ top, head }) {
      const sash = std(i === 2 ? '#8e1f5a' : '#c8283a', { roughness: 0.9 });
      const band = mesh(
        new THREE.TorusGeometry(0.235, 0.055, 12, 44)
          .rotateX(Math.PI / 2)
          .rotateZ(0.7)
          .translate(0, 0.17, 0),
        sash,
      );
      band.scale.z = 0.88;
      top.add(band);
      head.add(hairCap(['#5a3a20', '#c9c2b8', '#7a4d28', '#2a1c14', '#d9d3ca'][i]));
      const leaves = [];
      for (let j = 0; j < 22; j++) {
        const a = 0.35 + (j / 21) * (TAU - 0.7);
        leaves.push(
          new THREE.SphereGeometry(1, 12, 8)
            .scale(0.022, 0.012, 0.055)
            .rotateX(-0.5)
            .rotateY(a + 1.3)
            .translate(Math.sin(a) * 0.255, 0.1 + 0.02 * (j % 2), Math.cos(a) * 0.255),
        );
      }
      head.add(mesh(one(leaves), i === 2 ? GOLD() : std('#4f9a35', { roughness: 0.5 })));
    },
  });
const knight = (i) =>
  i === 2
    ? person({
        skin: SKIN[0],
        cloth: '#b3122c',
        dress({ top, head }) {
          // The king. His crown is somewhere else.
          const ermine = std('#fff', {
            roughness: 1,
            map: paint(256, 128, (g) => {
              g.fillStyle = '#fffaf0';
              g.fillRect(0, 0, 256, 128);
              g.fillStyle = '#1b1720';
              for (let j = 0; j < 14; j++) g.fillRect(j * 18 + 4, 30 + (j % 2) * 40, 6, 18);
            }),
          });
          top.add(
            mesh(
              new THREE.TorusGeometry(0.17, 0.095, 16, 44)
                .rotateX(Math.PI / 2)
                .translate(0, 0.36, 0),
              ermine,
            ),
          );
          const hair = std('#e9e4da', { roughness: 1 });
          for (const k of [-1, 1])
            head.add(mesh(ball(0.1, k * 0.2, -0.02, -0.08, 0.8, 1.3, 1), hair));
          head.add(mesh(ball(0.15, 0, -0.17, 0.12, 1, 0.95, 0.7), hair));
        },
      })
    : person({
        skin: SKIN[i],
        cloth: '#b9c3cf',
        more: { metalness: 1, roughness: 0.28, envMapIntensity: 1.3 },
        dress({ top, head, arms }) {
          const steel = std('#c6d0dc', { metalness: 1, roughness: 0.22, envMapIntensity: 1.4 });
          head.add(
            mesh(
              lathe([
                [0.262, -0.22],
                [0.275, -0.1],
                [0.272, 0.05],
                [0.23, 0.2],
                [0.12, 0.29],
                [0, 0.32],
              ]),
              steel,
            ),
            mesh(round(0.36, 0.045, 0.1, 0.02, 0, 0.035, 0.24), std('#101218')),
            mesh(round(0.03, 0.4, 0.06, 0.012, 0, 0.03, 0.262), GOLD()),
          );
          const plume = [];
          for (let j = 0; j < 7; j++)
            plume.push(
              ball(0.085 - 0.006 * j, 0, 0.36 + 0.05 * Math.sin(j * 0.6), 0.06 - j * 0.062),
            );
          head.add(
            mesh(
              one(plume),
              std(['#e0243c', '#2f6fe0', '', '#f2b01c', '#2fae5a'][i], { roughness: 1 }),
            ),
          );
          for (const { a } of arms) a.add(mesh(ball(0.115, 0, 0.0, 0, 1, 0.9, 1), steel));
          top.add(
            mesh(
              round(0.24, 0.26, 0.03, 0.02, 0, 0.17, 0.19),
              std(['#e0243c', '#2f6fe0', '', '#f2b01c', '#2fae5a'][i]),
            ),
          );
        },
      });
const astronaut = (i) =>
  person({
    skin: '#ffffff',
    cloth: '#c9d0dc',
    dress({ top, head, flesh }) {
      flesh.color.set('#c4ccd8');
      head.clear();
      head.add(
        mesh(ball(0.29), std('#ccd3de', { roughness: 0.35, clearcoat: 0.6 })),
        mesh(
          ball(0.235, 0, 0.0, 0.095, 1.02, 0.86, 0.95),
          std('#ffb52e', { metalness: 1, roughness: 0.08, envMapIntensity: 1.8 }),
        ),
      );
      top.add(
        mesh(round(0.42, 0.46, 0.2, 0.05, 0, 0.2, -0.24), std('#aab4c4')),
        mesh(round(0.17, 0.1, 0.05, 0.02, 0, 0.2, 0.2), std(['#e0243c', '#2f6fe0'][i % 2])),
      );
    },
  });
export function robot(i) {
  const body = std('#b4c2de', { roughness: 0.25, clearcoat: 0.8 });
  const dark = std('#0b1020', { roughness: 0.1, clearcoat: 1 });
  const light = glow(['#38e8ff', '#ff5fd2', '#ffd23c', '#7cff6a', '#38e8ff'][i % 5], 1.5);
  const p = person({ cloth: '#fff' });
  p.children[0].geometry = round(0.5, 0.36, 0.46, 0.12, 0, 0.2, 0);
  p.children[0].material = body;
  p.add(mesh(pipe(0.3, 0.34, 0.08, 0, 0.04, 0), dark));
  const top = p.children[1];
  const [trunk, head, ...arms] = top.children;
  trunk.geometry = round(0.44, 0.38, 0.32, 0.1, 0, 0.18, 0);
  trunk.material = body;
  top.add(mesh(round(0.2, 0.07, 0.03, 0.012, 0, 0.22, 0.158), light));
  head.clear();
  head.add(
    mesh(round(0.54, 0.42, 0.42, 0.14), body),
    mesh(round(0.43, 0.29, 0.06, 0.1, 0, -0.005, 0.195), dark),
    ...[-1, 1].map((k) => mesh(ball(0.042, k * 0.1, 0.01, 0.222, 1, 1.35, 0.4), light)),
    mesh(pipe(0.012, 0.012, 0.13, 0, 0.27, 0), dark),
    mesh(ball(0.04, 0, 0.35, 0), light),
    ...[-1, 1].map((k) =>
      mesh(
        pipe(0.07, 0.07, 0.05, 0, 0, 0)
          .rotateZ(Math.PI / 2)
          .translate(k * 0.29, 0, 0),
        dark,
      ),
    ),
  );
  for (const a of arms.slice(0, 2))
    for (const [j, m] of a.children.entries()) m.material = j === 1 ? dark : body;
  return p;
}
export const PEOPLE = {
  cave: caveman,
  egypt: egyptian,
  rome: roman,
  castle: knight,
  moon: astronaut,
  inside: robot,
};
/** Where they kneel and where they look: always to her. */
export const PLACES = [
  [-1.42, 1.3],
  [1.62, 1.45],
  [0.02, 2.35],
  [-2.15, -0.5],
  [2.2, -0.7],
];

// ---- Cups. They stand on 0.
const cupShape = (list, m) => mesh(lathe(list), m);
export function cups() {
  const clay = std('#b5653a', { roughness: 0.9, side: THREE.DoubleSide });
  const bowl = group(
    cupShape(
      [
        [0, 0],
        [0.12, 0],
        [0.2, 0.1],
        [0.235, 0.22],
        [0.215, 0.225],
        [0.18, 0.11],
        [0, 0.04],
      ],
      clay,
    ),
    mesh(ring(0.226, 0.013, 0, 0.17), std('#5a2a16')),
  );
  const blue = std('#1f63d8', { roughness: 0.25, clearcoat: 0.7, side: THREE.DoubleSide });
  const vase = group(
    cupShape(
      [
        [0, 0],
        [0.1, 0],
        [0.12, 0.03],
        [0.185, 0.2],
        [0.15, 0.34],
        [0.09, 0.4],
        [0.13, 0.46],
        [0.11, 0.46],
        [0.07, 0.4],
        [0, 0.3],
      ],
      blue,
    ),
    mesh(ring(0.183, 0.016, 0, 0.2), GOLD()),
    mesh(ring(0.153, 0.013, 0, 0.33), GOLD()),
    mesh(ring(0.11, 0.013, 0, 0.03), GOLD()),
  );
  const goblet = (m, stones) => {
    const o = group(
      cupShape(
        [
          [0, 0],
          [0.13, 0],
          [0.135, 0.02],
          [0.04, 0.05],
          [0.028, 0.16],
          [0.05, 0.19],
          [0.14, 0.25],
          [0.165, 0.42],
          [0.15, 0.42],
          [0.12, 0.26],
          [0, 0.22],
        ],
        m,
      ),
    );
    if (stones)
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * TAU;
        o.add(
          mesh(
            ball(0.028, Math.sin(a) * 0.16, 0.34, Math.cos(a) * 0.16),
            std(['#e8203c', '#20a0ff', '#23c95a'][i % 3], { roughness: 0.05, clearcoat: 1 }),
          ),
        );
      }
    return o;
  };
  const gold = GOLD();
  gold.side = THREE.DoubleSide;
  const silver = std('#e4e9f0', {
    metalness: 1,
    roughness: 0.16,
    envMapIntensity: 1.5,
    side: THREE.DoubleSide,
  });
  const mugOf = (words, back, ink) => {
    const map = paint(1024, 256, (g) => {
      g.fillStyle = back;
      g.fillRect(0, 0, 1024, 256);
      g.fillStyle = ink;
      g.font = '900 116px "Arial Black", Arial';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      for (const x of [256, 768]) g.fillText(words, x, 136);
    });
    const glaze = std('#ffffff', { map, roughness: 0.15, clearcoat: 1 });
    const plain = std(back, { roughness: 0.15, clearcoat: 1, side: THREE.DoubleSide });
    return group(
      mesh(
        new THREE.CylinderGeometry(0.17, 0.17, 0.36, 60, 1, true)
          .rotateY(-Math.PI / 2)
          .translate(0, 0.18, 0),
        glaze,
      ),
      mesh(
        lathe([
          [0, 0.002],
          [0.17, 0.002],
        ]),
        plain,
      ),
      mesh(
        lathe([
          [0.17, 0.36],
          [0.163, 0.367],
          [0.156, 0.36],
          [0.156, 0.05],
          [0, 0.04],
        ]),
        plain,
      ),
      mesh(ring(0.0, 0.0, 0, 0, 0), plain),
      mesh(pipe(0.155, 0.155, 0.01, 0, 0.29, 0), std('#4a2412', { roughness: 0.1 })),
      mesh(
        new THREE.TorusGeometry(0.095, 0.027, 14, 40, Math.PI * 1.1)
          .rotateZ(-Math.PI * 0.55)
          .translate(0.165, 0.19, 0),
        plain,
      ),
    );
  };
  return {
    cave: bowl,
    egypt: vase,
    rome: goblet(gold),
    castle: goblet(silver, true),
    moon: mugOf('MOON', '#f4f6fa', '#1c3fb0'),
    today: mugOf('BOSS', '#ffffff', '#e0182d'),
  };
}

// ---- What she sits on and what stands behind.
const NEAR = 0.65;
const FAR = -2.05;
const LEFT = -1.72;
const plinth = (map, more = {}, r = 0.05) => {
  const g = round(
    EDGE - LEFT,
    -FLOOR,
    NEAR - FAR,
    r,
    (EDGE + LEFT) / 2,
    FLOOR / 2,
    (NEAR + FAR) / 2,
  );
  return mesh(g, std('#fff', { map, roughness: 0.85, ...more }));
};
function rough(g, k, size, seed) {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const n = (a) =>
      Math.sin(x * a * 1.3 + seed) *
      Math.sin(y * a * 1.7 + seed * 2) *
      Math.cos(z * a * 1.1 + x * a * 0.6);
    const d = k * (n(size) + 0.5 * n(size * 2.3) + 0.25 * n(size * 5.1));
    p.setXYZ(i, x + d * 0.6, y + d * 0.4, z + d);
  }
  g.computeVertexNormals();
  return g;
}
const rockSeat = (colour) => {
  const g = new THREE.BoxGeometry(EDGE - LEFT, -FLOOR, NEAR - FAR, 40, 22, 40);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const top = y / (-FLOOR / 2);
    // Flat on top, where the cup slides; wider and rough below.
    const down = Math.max(0, 0.9 - top) / 1.9;
    const d = down * 0.42;
    const w = 0.5 + 0.5 * Math.sin(x * 5 + y * 3) * Math.cos(z * 4 + y * 5);
    x += Math.sign(x) * d * (0.35 + 0.65 * w);
    z += Math.sign(z) * d * (0.35 + 0.65 * w);
    p.setXYZ(i, x, y, z);
  }
  g.translate((EDGE + LEFT) / 2, FLOOR / 2, (NEAR + FAR) / 2);
  const flat = g.toNonIndexed();
  flat.computeVertexNormals();
  return mesh(flat, std(colour, { roughness: 0.95 }));
};
const ground = (map, times, more = {}) => {
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(times, times);
  const o = new THREE.Mesh(
    new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2),
    std('#fff', { map, roughness: 0.95, ...more }),
  );
  o.position.y = FLOOR;
  o.receiveShadow = true;
  return o;
};
const backdrop = (z, wide, high, y, map, k = 1) => {
  const o = new THREE.Mesh(
    new THREE.PlaneGeometry(wide, high),
    new THREE.MeshBasicMaterial({ map, color: new THREE.Color().setScalar(k) }),
  );
  o.position.set(0, y, z);
  return o;
};
const skyOf = (...stops) =>
  paint(16, 512, (g) => {
    const f = g.createLinearGradient(0, 0, 0, 512);
    for (const [at, c] of stops) f.addColorStop(at, c);
    g.fillStyle = f;
    g.fillRect(0, 0, 16, 512);
  });

function cave() {
  const wall = paint(2048, 1536, (g, w, h) => {
    g.fillStyle = '#c4a27c';
    g.fillRect(0, 0, w, h);
    speckle(g, w, h, 5200, 'rgba(90,50,25,.16)', 'rgba(255,225,180,.16)');
    const ochre = '#7c2413';
    const black = '#2a1510';
    // Who is big and who is small: they knew it already.
    sign(g, w * 0.385, h * 0.53, 2.0, ochre);
    sign(g, w * 0.612, h * 0.53, 1.75, black);
    const man = (x, y, s, c, way) => {
      g.strokeStyle = g.fillStyle = c;
      g.lineWidth = 9 * s;
      g.lineCap = 'round';
      const line = (...p) => {
        g.beginPath();
        p.forEach(([a, b], i) => {
          g[i ? 'lineTo' : 'moveTo'](x + a * s * way, y + b * s);
        });
        g.stroke();
      };
      line([-26, 40], [-30, 8], [6, -8]);
      line([6, -8], [36, 14]);
      line([-26, 40], [2, 40]);
      g.beginPath();
      g.arc(x + 20 * s * way, y - 20 * s, 12 * s, 0, 7);
      g.fill();
    };
    for (const [x, y, s, c, way] of [
      [0.325, 0.6, 1.0, black, 1],
      [0.29, 0.61, 0.9, black, 1],
      [0.675, 0.6, 1.0, ochre, -1],
      [0.71, 0.61, 0.9, ochre, -1],
    ])
      man(w * x, h * y, s, c, way);
    for (const [x, y] of [
      [0.35, 0.36],
      [0.41, 0.34],
      [0.59, 0.35],
      [0.65, 0.37],
    ])
      pawPrint(g, w * x, h * y, 1.5, x > 0.5 ? '#8a3018' : '#3a1c12');
  });
  const back = mesh(
    rough(new THREE.PlaneGeometry(15, 11, 150, 110), 0.16, 1.1, 2),
    std('#fff', { map: wall, roughness: 1 }),
  );
  back.position.set(0, 1.9, -4.3);
  const stones = [];
  for (let i = 0; i < 16; i++) {
    const side = i % 2 ? 1 : -1;
    stones.push(
      rough(new THREE.IcosahedronGeometry(0.5 + 0.5 * hash(i, 1), 5), 0.07, 3, i)
        .scale(1, 0.75, 1)
        .translate(side * (2.9 + 1.4 * hash(i, 2)), FLOOR + 0.2, -3.6 + (i >> 1) * 0.75),
    );
  }
  const soil = paint(512, 512, (g) => {
    g.fillStyle = '#8f6a48';
    g.fillRect(0, 0, 512, 512);
    speckle(g, 512, 512, 1600, 'rgba(60,35,20,.25)', 'rgba(235,205,165,.2)', 9);
  });
  const fire = new THREE.Group();
  const logs = [];
  for (let i = 0; i < 5; i++)
    logs.push(
      new THREE.CylinderGeometry(0.06, 0.07, 0.75, 14)
        .rotateZ(1.25)
        .rotateY((i / 5) * TAU)
        .translate(0, 0.12, 0),
    );
  fire.add(mesh(one(logs), std('#4a2a18', { roughness: 1 })));
  const flames = [];
  for (let i = 0; i < 9; i++) {
    const f = new THREE.Mesh(
      lathe(
        [
          [0, 0],
          [0.1, 0.05],
          [0.13, 0.16],
          [0.08, 0.36],
          [0, 0.6],
        ],
        18,
      ),
      glow(['#ff5a10', '#ff8a18', '#ffc93c'][i % 3], 1.5 + 0.5 * (i % 3)),
    );
    const a = (i / 9) * TAU;
    const r = i < 6 ? 0.14 : 0.04;
    f.position.set(Math.cos(a) * r, 0.1, Math.sin(a) * r);
    flames.push(f);
    fire.add(f);
  }
  fire.position.set(-1.95, FLOOR, 0.55);
  const light = new THREE.PointLight('#ffa560', 8, 7, 1.7);
  light.position.set(-1.95, FLOOR + 0.9, 0.75);
  const o = group(
    back,
    mesh(one(stones), std('#a27a52', { roughness: 1 })),
    ground(soil, 90),
    rockSeat('#a9835d'),
    fire,
    light,
  );
  o.move = (t) => {
    flames.forEach((f, i) => {
      f.scale.set(
        0.9 + 0.2 * Math.sin(t * 13 + i * 2),
        0.85 + 0.35 * Math.sin(t * 17 + i * 1.7) + 0.15 * Math.sin(t * 31 + i),
        0.9,
      );
      f.rotation.z = 0.16 * Math.sin(t * 11 + i * 3);
    });
    light.intensity = 7 + 2 * Math.sin(t * 19) + 2 * Math.sin(t * 33);
  };
  return o;
}
/** A cat of black stone, as they stood in the temples. */
function statue(gold) {
  const black = std('#17171f', { roughness: 0.22, clearcoat: 0.9 });
  return group(
    mesh(
      lathe([
        [0, 0],
        [0.34, 0],
        [0.36, 0.1],
        [0.3, 0.45],
        [0.2, 0.85],
        [0.13, 1.05],
        [0, 1.1],
      ]).scale(1, 1, 1.1),
      black,
    ),
    mesh(new THREE.CapsuleGeometry(0.075, 0.62, 8, 20).translate(-0.12, 0.42, 0.3), black),
    mesh(new THREE.CapsuleGeometry(0.075, 0.62, 8, 20).translate(0.12, 0.42, 0.3), black),
    mesh(ball(0.23, 0, 1.24, 0.08, 1, 0.92, 1.05), black),
    ...[-1, 1].map((k) =>
      mesh(
        new THREE.ConeGeometry(0.1, 0.3, 28)
          .scale(1, 1, 0.5)
          .rotateZ(-k * 0.16)
          .translate(k * 0.14, 1.5, 0.05),
        black,
      ),
    ),
    mesh(ring(0.16, 0.035, 0, 1.0, 0.05), gold),
    ...[-1, 1].map((k) => mesh(ball(0.034, k * 0.085, 1.28, 0.29), gold)),
    mesh(round(0.95, 0.5, 0.95, 0.03, 0, -0.25, 0), std('#d9b070', { roughness: 0.9 })),
  );
}
function egypt() {
  const relief = paint(1024, 512, (g, w, h) => {
    g.fillStyle = '#e3bb7a';
    g.fillRect(0, 0, w, h);
    speckle(g, w, h, 1500, 'rgba(120,80,30,.16)', 'rgba(255,240,200,.2)', 4);
    g.fillStyle = '#1f63b8';
    g.fillRect(0, 26, w, 20);
    g.fillRect(0, h - 46, w, 20);
    g.fillStyle = '#c23c22';
    g.fillRect(0, 52, w, 10);
    g.fillRect(0, h - 62, w, 10);
    for (let i = 0; i < 7; i++) {
      const x = w * ((i + 0.5) / 7);
      if (i % 2 === 0) sign(g, x, h * 0.5, 1.45, '#7a3a18');
      else {
        g.fillStyle = '#7a3a18';
        g.fillRect(x - 5, h * 0.36, 10, 130);
        g.beginPath();
        g.arc(x, h * 0.33, 24, 0, 7);
        g.fill();
        pawPrint(g, x, h * 0.72, 0.8, '#7a3a18');
      }
    }
  });
  const sand = paint(512, 512, (g) => {
    g.fillStyle = '#d9a45c';
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 40; i++) {
      g.strokeStyle = i % 2 ? 'rgba(170,115,55,.2)' : 'rgba(255,240,205,.25)';
      g.lineWidth = 5;
      g.beginPath();
      for (let x = 0; x <= 512; x += 16)
        g.lineTo(x, i * 12.8 + 6 * Math.sin((x / 512) * TAU * 2 + i));
      g.stroke();
    }
  });
  const stone = paint(1024, 1024, (g) => {
    g.fillStyle = '#c98c40';
    g.fillRect(0, 0, 1024, 1024);
    for (let y = 0; y < 34; y++) {
      g.fillStyle = `rgba(110,65,20,${0.12 + 0.16 * hash(y, 1)})`;
      g.fillRect(0, y * 30, 1024, 6);
      for (let x = 0; x < 20; x++)
        if (hash(x, y) > 0.4) g.fillRect(x * 52 + (y % 2) * 26, y * 30, 4, 30);
    }
  });
  const pyramid = (x, z, s) => {
    const o = mesh(
      new THREE.ConeGeometry(s, s * 0.95, 4, 1).rotateY(Math.PI / 4).translate(0, s * 0.475, 0),
      std('#fff', { map: stone, flatShading: true, roughness: 1 }),
    );
    o.position.set(x, FLOOR, z);
    o.rotation.y = 0.35;
    return o;
  };
  const gold = GOLD();
  const stand = [-1, 1].map((k) => {
    const s = statue(gold);
    s.position.set(k * 2.3, FLOOR + 0.5, -3);
    s.scale.setScalar(1.5);
    s.rotation.y = -k * 0.3;
    return s;
  });
  return group(
    backdrop(
      -120,
      200,
      120,
      40,
      skyOf([0, '#1a72dc'], [0.62, '#58b2f2'], [0.9, '#a8dcf8'], [1, '#ffe3b0']),
      0.75,
    ),
    ground(sand, 60),
    pyramid(-10.5, -62, 11),
    pyramid(12, -74, 15),
    pyramid(1.5, -100, 11),
    plinth(relief),
    ...stand,
  );
}
function rome() {
  const marble = paint(1024, 512, (g, w, h) => {
    g.fillStyle = '#f3eee6';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) {
      g.strokeStyle = `rgba(120,110,120,${0.08 + 0.12 * hash(i, 1)})`;
      g.lineWidth = 1 + 4 * hash(i, 2);
      g.beginPath();
      let [x, y] = [hash(i, 3) * w, hash(i, 4) * h];
      g.moveTo(x, y);
      for (let j = 0; j < 14; j++) {
        x += 30 + 30 * hash(i, j + 5);
        y += (hash(i, j + 25) - 0.5) * 60;
        g.lineTo(x, y);
      }
      g.stroke();
    }
  });
  const carved = paint(1024, 512, (g, w, h) => {
    g.drawImage(marble.image, 0, 0);
    g.fillStyle = '#b08a3a';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '900 128px Georgia, serif';
    g.fillText('CATVS', w / 2, h * 0.42);
    g.font = '900 78px Georgia, serif';
    g.fillText('IMPERATOR', w / 2, h * 0.66);
  });
  const white = std('#fff', { map: marble, roughness: 0.45, clearcoat: 0.25 });
  const shaft = (() => {
    const g = new THREE.CylinderGeometry(0.42, 0.5, 6.4, 96, 1);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getZ(i), p.getX(i));
      const k = 1 - 0.07 * Math.abs(Math.sin(a * 10));
      p.setX(i, p.getX(i) * k);
      p.setZ(i, p.getZ(i) * k);
    }
    g.computeVertexNormals();
    return g.translate(0, 3.2, 0);
  })();
  const pillars = [];
  for (const [x, z] of [
    [-3.1, -4.2],
    [3.1, -4.2],
    [-3.1, -8],
    [3.1, -8],
    [-3.1, -12],
    [3.1, -12],
    [-1.05, -14],
    [1.05, -14],
  ]) {
    pillars.push(
      shaft.clone().translate(x, FLOOR, z),
      round(1.3, 0.3, 1.3, 0.04, x, FLOOR + 0.15, z),
      round(1.25, 0.35, 1.25, 0.06, x, FLOOR + 6.4, z),
    );
  }
  const tiles = paint(512, 512, (g) => {
    g.drawImage(marble.image, 0, 0, 512, 512);
    g.fillStyle = '#b7543f';
    g.fillRect(0, 0, 256, 256);
    g.fillRect(256, 256, 256, 256);
  });
  const drape = (() => {
    const g = new THREE.PlaneGeometry(1.7, 5.4, 60, 30);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++)
      p.setZ(i, 0.13 * Math.sin(p.getX(i) * 13) * (0.7 + 0.3 * Math.sin(p.getY(i))));
    g.computeVertexNormals();
    return g;
  })();
  const cloth = [-1, 1].map((k) => {
    const o = mesh(drape, std('#c21f35', { roughness: 0.8, side: THREE.DoubleSide, sheen: 1 }));
    o.position.set(k * 2.25, 2.1, -3.7);
    return o;
  });
  return group(
    backdrop(-60, 110, 70, 18, skyOf([0, '#1f7fe6'], [0.6, '#7cc4fa'], [1, '#d8f0ff']), 0.82),
    ground(tiles, 130, { roughness: 0.3, clearcoat: 0.4 }),
    mesh(one(pillars), white),
    mesh(round(9, 0.8, 1.4, 0.05, 0, FLOOR + 6.95, -4.2), white),
    ...cloth,
    plinth(carved, { roughness: 0.4, clearcoat: 0.3 }),
  );
}
function castle() {
  const stones = paint(1024, 1024, (g) => {
    g.fillStyle = '#5c5a63';
    g.fillRect(0, 0, 1024, 1024);
    for (let y = 0; y < 12; y++)
      for (let x = -1; x < 9; x++) {
        const k = 118 + 50 * hash(x, y);
        g.fillStyle = `rgb(${k + 6},${k},${k - 2})`;
        g.beginPath();
        g.roundRect(x * 128 + (y % 2) * 64 + 5, y * 85.3 + 5, 118, 75, 12);
        g.fill();
      }
    speckle(g, 1024, 1024, 2600, 'rgba(20,20,30,.12)', 'rgba(255,255,255,.1)', 6);
  });
  stones.wrapS = stones.wrapT = THREE.RepeatWrapping;
  stones.repeat.set(2.2, 1.8);
  const wall = mesh(new THREE.PlaneGeometry(16, 13), std('#fff', { map: stones, roughness: 0.95 }));
  wall.position.set(0, 3, -4.4);
  const banner = (x, c) => {
    const map = paint(512, 1024, (g) => {
      g.fillStyle = c;
      g.fillRect(0, 0, 512, 1024);
      g.strokeStyle = '#ffc233';
      g.lineWidth = 26;
      g.strokeRect(30, -40, 452, 1030);
      sign(g, 256, 480, 2.9, '#ffc233');
    });
    const o = mesh(
      new THREE.PlaneGeometry(1.25, 2.9, 20, 20),
      std('#fff', { map, roughness: 0.9, side: THREE.DoubleSide }),
    );
    o.position.set(x, 1.75, -4.15);
    return o;
  };
  const gold = GOLD();
  const red = std('#c01430', { roughness: 0.75, sheen: 1 });
  const throne = new THREE.Group();
  const s = new THREE.Shape();
  s.moveTo(-1.0, 0);
  s.lineTo(1.0, 0);
  s.lineTo(1.0, 2.3);
  s.quadraticCurveTo(0.95, 2.95, 0, 3.15);
  s.quadraticCurveTo(-0.95, 2.95, -1.0, 2.3);
  const flat = {
    depth: 0.16,
    bevelSize: 0.05,
    bevelThickness: 0.05,
    bevelSegments: 5,
    curveSegments: 30,
  };
  throne.add(mesh(new THREE.ExtrudeGeometry(s, flat), gold));
  const cushion = mesh(
    new THREE.ExtrudeGeometry(s, flat).scale(0.8, 0.85, 1).translate(0, 0.15, 0.12),
    red,
  );
  throne.add(cushion);
  for (const k of [-1, 1])
    throne.add(
      mesh(one([ball(0.17, k * 1.0, 2.55, 0.08), pipe(0.09, 0.09, 2.6, k * 1.0, 1.2, 0.08)]), gold),
    );
  throne.add(mesh(ball(0.16, 0, 3.24, 0.08), std('#e8203c', { roughness: 0.05, clearcoat: 1 })));
  throne.position.set(-0.36, 0, -1.95);
  const carpet = paint(256, 256, (g) => {
    g.drawImage(stones.image, 0, 0, 256, 256);
  });
  const run = mesh(round(3.4, 0.03, 14, 0.01, -0.36, FLOOR + 0.015, 4), red);
  const front = paint(1024, 512, (g, w, h) => {
    g.fillStyle = '#7a1024';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#ffc233';
    g.lineWidth = 22;
    g.strokeRect(24, 24, w - 48, h - 48);
    for (const x of [0.2, 0.5, 0.8]) pawPrint(g, w * x, h * 0.52, 3, '#ffc233');
  });
  const torches = [-1, 1].map((k) => {
    const o = group(
      mesh(pipe(0.05, 0.035, 0.6, 0, 0, 0), std('#4a2a18')),
      mesh(ring(0.09, 0.025, 0, 0.3, 0), gold),
      new THREE.Mesh(ball(0.13, 0, 0.47, 0, 1, 1.6, 1), glow('#ffa030', 2)),
    );
    o.position.set(k * 2.85, 1.2, -3.9);
    return o;
  });
  return group(
    wall,
    banner(-2.0, '#1f3f9a'),
    banner(1.75, '#8a1230'),
    throne,
    ground(carpet, 90),
    run,
    plinth(front, { roughness: 0.7 }),
    ...torches,
  );
}
function moon() {
  const dust = paint(1024, 1024, (g) => {
    g.fillStyle = '#8f8e8d';
    g.fillRect(0, 0, 1024, 1024);
    speckle(g, 1024, 1024, 3000, 'rgba(50,50,55,.14)', 'rgba(255,255,255,.14)', 8);
  });
  dust.wrapS = dust.wrapT = THREE.RepeatWrapping;
  dust.repeat.set(12, 12);
  const g = new THREE.PlaneGeometry(90, 90, 260, 260).rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  const holes = Array.from({ length: 60 }, (_, i) => [
    (hash(i, 1) - 0.5) * 60,
    -hash(i, 2) * 40 + 3,
    0.5 + 3 * hash(i, 3) ** 3,
  ]);
  for (let i = 0; i < p.count; i++) {
    const [x, z] = [p.getX(i), p.getZ(i)];
    let y = 0.06 * Math.sin(x * 0.9) * Math.cos(z * 1.1);
    for (const [a, b, r] of holes) {
      if (Math.hypot(a, b) < 4 + r) continue;
      const d = Math.hypot(x - a, z - b) / r;
      if (d < 1.5) y += r * 0.25 * (d < 1 ? d * d - 0.75 : 0.25 * Math.max(0, (1.5 - d) / 0.5));
    }
    const far = Math.max(0, -z - 14);
    y += far * 0.05 * (1 + 0.8 * Math.sin(x * 0.25 + 1));
    p.setY(i, y);
  }
  g.computeVertexNormals();
  const land = mesh(g, std('#fff', { map: dust, roughness: 1 }));
  land.position.y = FLOOR - 0.02;
  const stars = paint(2048, 1024, (c) => {
    c.fillStyle = '#04050a';
    c.fillRect(0, 0, 2048, 1024);
    for (let i = 0; i < 900; i++) {
      c.fillStyle = `rgba(255,255,255,${0.3 + 0.7 * hash(i, 1)})`;
      const r = 0.8 + 2.2 * hash(i, 2) ** 4;
      c.beginPath();
      c.arc(hash(i, 3) * 2048, hash(i, 4) * 1024, r, 0, 7);
      c.fill();
    }
  });
  const blue = paint(1024, 512, (c) => {
    c.fillStyle = '#1b5fc4';
    c.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 26; i++) {
      c.fillStyle = i % 3 ? '#3f8f45' : '#b99a5c';
      const [x, y] = [
        hash(i >> 2, 1) * 1024 + 70 * hash(i, 5),
        110 + 290 * hash(i >> 2, 2) + 60 * hash(i, 6),
      ];
      c.beginPath();
      c.ellipse(x, y, 30 + 50 * hash(i, 3), 22 + 34 * hash(i, 4), hash(i, 7) * 3, 0, 7);
      c.fill();
    }
    for (let i = 0; i < 90; i++) {
      c.fillStyle = 'rgba(255,255,255,.34)';
      c.beginPath();
      c.ellipse(
        hash(i, 8) * 1024,
        40 + hash(i, 9) * 430,
        30 + 70 * hash(i, 10),
        6 + 10 * hash(i, 11),
        0.2 * (hash(i, 12) - 0.5),
        0,
        7,
      );
      c.fill();
    }
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, 1024, 26);
    c.fillRect(0, 486, 1024, 26);
  });
  const earth = new THREE.Mesh(ball(4.4), std('#fff', { map: blue, roughness: 0.6 }));
  earth.position.set(7.2, 10.8, -40);
  earth.rotation.y = 1.2;
  const flag = paint(768, 512, (c) => {
    c.fillStyle = '#ff7a1c';
    c.fillRect(0, 0, 768, 512);
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(384, 256, 205, 0, 7);
    c.fill();
    sign(c, 372, 256, 2.4, '#1b1420');
  });
  const cloth = new THREE.PlaneGeometry(1.5, 1, 30, 10);
  const q = cloth.attributes.position;
  for (let i = 0; i < q.count; i++) q.setZ(i, 0.05 * Math.sin(q.getX(i) * 8));
  cloth.computeVertexNormals();
  const pole = group(
    mesh(
      one([
        pipe(0.025, 0.025, 4.2, 0, 2.1, 0),
        pipe(0.02, 0.02, 1.5)
          .rotateZ(Math.PI / 2)
          .translate(0.75, 4.13, 0),
      ]),
      std('#e6ebf2', { metalness: 0.9, roughness: 0.3 }),
    ),
    mesh(
      cloth.translate(0.76, 3.6, 0),
      std('#fff', { map: flag, side: THREE.DoubleSide, roughness: 0.8 }),
    ),
  );
  pole.position.set(-2.55, FLOOR, -2.7);
  pole.rotation.y = 0.12;
  const foil = std('#ffb52e', {
    metalness: 1,
    roughness: 0.32,
    flatShading: true,
    envMapIntensity: 1.5,
  });
  const lander = group(
    mesh(pipe(1.3, 1.45, 1.0, 0, 1.6, 0, 8), foil),
    mesh(
      rough(new THREE.IcosahedronGeometry(1.05, 2), 0.05, 3, 1).translate(0, 2.8, 0),
      std('#cfd4dc', { metalness: 0.6, roughness: 0.4, flatShading: true }),
    ),
    ...[0, 1, 2, 3].map((i) => {
      const a = (i / 4) * TAU + 0.6;
      const leg = mesh(
        one([
          pipe(0.05, 0.05, 1.9).rotateZ(0.7).translate(1.75, 0.85, 0),
          pipe(0.34, 0.38, 0.08, 2.35, 0.05, 0),
        ]),
        foil,
      );
      leg.rotation.y = a;
      return leg;
    }),
    mesh(
      round(0.55, 0.7, 0.1, 0.05, 0, 2.7, 1.0),
      std('#101624', { roughness: 0.1, clearcoat: 1 }),
    ),
  );
  lander.position.set(4.3, FLOOR, -9);
  return group(
    backdrop(-90, 160, 80, 24, stars, 1),
    land,
    earth,
    pole,
    lander,
    rockSeat('#94928f'),
  );
}

// ---- Today: a desk seen from behind the man who thinks that it is his.
export const SCREEN = { at: [-1.78, 1.06, -0.98], wide: 1.62, high: 1.12 };
function limb(m, r) {
  const parts = [0, 1].map(() => mesh(new THREE.CylinderGeometry(r, r * 1.12, 1, 24), m));
  const joint = mesh(ball(r * 1.1), m);
  const top = mesh(ball(r * 1.35), m);
  const o = group(...parts, joint, top);
  const up = v(0, 1, 0);
  o.reach = (a, b, mid) => {
    joint.position.copy(mid);
    top.position.copy(a);
    for (const [i, [p, q]] of [
      [a, mid],
      [mid, b],
    ].entries()) {
      const way = q.clone().sub(p);
      parts[i].scale.set(1, way.length(), 1);
      parts[i].position.copy(p).addScaledVector(way, 0.5);
      parts[i].quaternion.setFromUnitVectors(up, way.normalize());
    }
  };
  return o;
}
function today() {
  const wood = paint(1024, 1024, (g) => {
    g.fillStyle = '#c98f58';
    g.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 260; i++) {
      g.strokeStyle = i % 3 ? 'rgba(120,70,30,.13)' : 'rgba(255,225,180,.12)';
      g.lineWidth = 1 + 4 * hash(i, 1);
      g.beginPath();
      const y = hash(i, 2) * 1024;
      for (let x = 0; x <= 1024; x += 32) g.lineTo(x, y + 7 * Math.sin(x * 0.006 + i));
      g.stroke();
    }
  });
  const top = mesh(
    round(EDGE + 5, 0.14, 3.1, 0.05, (EDGE - 5) / 2, -0.07, -0.35),
    std('#fff', { map: wood, roughness: 0.45, clearcoat: 0.3 }),
  );
  const legs = mesh(
    one([
      round(0.16, 1.3, 0.16, 0.03, 0.82, -0.75, 1.0),
      round(0.16, 1.3, 0.16, 0.03, 0.82, -0.75, -1.7),
    ]),
    std('#8a5a34'),
  );
  const wall = mesh(new THREE.PlaneGeometry(30, 20), std('#5f86a8', { roughness: 0.95 }));
  wall.position.set(0, 3, -4);
  const view = paint(512, 640, (g) => {
    const f = g.createLinearGradient(0, 0, 0, 640);
    f.addColorStop(0, '#3f9cf2');
    f.addColorStop(1, '#d5efff');
    g.fillStyle = f;
    g.fillRect(0, 0, 512, 640);
    for (let i = 0; i < 9; i++) {
      g.fillStyle = ['#7f92ab', '#94a7bd', '#6c8099'][i % 3];
      const h = 140 + 260 * hash(i, 1);
      g.fillRect(i * 62 - 20, 640 - h, 58, h);
      g.fillStyle = '#ffe9a8';
      for (let j = 0; j < 16; j++)
        if (hash(i, j + 3) > 0.45)
          g.fillRect(i * 62 - 10 + (j % 3) * 15, 655 - h + (j >> 1) * 22, 8, 12);
    }
  });
  const window_ = group(
    new THREE.Mesh(
      new THREE.PlaneGeometry(1.9, 2.4),
      new THREE.MeshBasicMaterial({ map: view, color: '#d8d8d8' }),
    ),
    mesh(
      one([
        round(2.1, 0.12, 0.14, 0.03, 0, 1.22, 0),
        round(2.2, 0.14, 0.22, 0.03, 0, -1.24, 0.05),
        round(0.12, 2.5, 0.14, 0.03, -1.0, 0, 0),
        round(0.12, 2.5, 0.14, 0.03, 1.0, 0, 0),
        round(0.07, 2.4, 0.08, 0.02, 0, 0, 0),
      ]),
      std('#ffffff'),
    ),
  );
  window_.position.set(0.95, 2.35, -3.9);
  const plant = (() => {
    const leaves = [];
    for (let i = 0; i < 16; i++) {
      const a = hash(i, 1) * TAU;
      leaves.push(
        ball(0.5, 0, 0.5, 0, 0.17, 1, 0.05)
          .rotateX(0.35 + 0.6 * hash(i, 2))
          .rotateY(a),
      );
    }
    return group(
      mesh(pipe(0.26, 0.19, 0.4, 0, 0.2, 0), std('#e8743c')),
      mesh(one(leaves).translate(0, 0.35, 0), std('#3f9a45', { side: THREE.DoubleSide })),
    );
  })();
  plant.position.set(-3.15, 0, -1.35);
  const plastic = std('#1c1f27', { roughness: 0.35, clearcoat: 0.4 });
  const c = easel(1160, 800);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 16;
  const [x, y, z] = SCREEN.at;
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(SCREEN.wide, SCREEN.high),
    new THREE.MeshBasicMaterial({ map, color: new THREE.Color().setScalar(0.92) }),
  );
  glass.position.set(x, y, z + 0.052);
  const monitor = group(
    mesh(round(SCREEN.wide + 0.1, SCREEN.high + 0.1, 0.1, 0.03, x, y, z), plastic),
    mesh(
      one([
        round(0.16, 0.5, 0.08, 0.02, x, 0.28, z - 0.07),
        round(0.7, 0.04, 0.42, 0.015, x, 0.02, z - 0.03),
      ]),
      plastic,
    ),
    glass,
  );
  const keys = [round(1.15, 0.05, 0.4, 0.02, -1.78, 0.025, 0.28)];
  const caps = [];
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 13; i++)
      caps.push(round(0.068, 0.03, 0.072, 0.01, -2.28 + i * 0.083, 0.062, 0.145 + j * 0.088));
  const board = group(mesh(keys[0], std('#d8dde6')), mesh(one(caps), std('#ffffff')));
  // The man, from behind.
  const skin = std('#eab68c', { roughness: 0.55 });
  const shirt = std('#2f62d8', { roughness: 0.9, sheen: 0.6 });
  const head = new THREE.Group();
  head.position.set(-1.8, 0.02, 2.55);
  head.add(
    mesh(ball(0.36, 0, 0, 0, 0.95, 1.06, 1), skin),
    ...[-1, 1].map((k) => mesh(ball(0.085, k * 0.345, -0.03, 0, 0.5, 1, 0.8), skin)),
    mesh(ball(0.05, 0, -0.03, -0.37), skin),
    ...[-1, 1].map((k) =>
      mesh(ball(0.04, k * 0.13, 0.05, -0.335, 1, 1.4, 0.6), std('#1a1210', { roughness: 0.2 })),
    ),
  );
  {
    const tufts = [];
    for (let i = 0; i < 120; i++) {
      const a = hash(i, 1) * TAU;
      const b = hash(i, 2) * 1.75;
      const p = v(
        Math.sin(b) * Math.sin(a),
        Math.cos(b),
        Math.sin(b) * Math.cos(a) + 0.32,
      ).normalize();
      if (p.z < -0.35 && p.y < 0.72) continue;
      if (p.y < -0.28) continue;
      tufts.push(ball(0.09 + 0.05 * hash(i, 3), p.x * 0.32, p.y * 0.36, p.z * 0.34));
    }
    head.add(mesh(one(tufts), std('#6a3d1e', { roughness: 1 })));
  }
  const body = group(
    mesh(
      new THREE.CapsuleGeometry(0.42, 0.55, 14, 36)
        .rotateZ(Math.PI / 2)
        .scale(1, 1, 0.8)
        .translate(-1.8, -0.82, 2.55),
      shirt,
    ),
    mesh(pipe(0.7, 0.72, 1.4, -1.8, -1.55, 2.55).scale(1, 1, 1), shirt),
    mesh(pipe(0.15, 0.17, 0.3, -1.8, -0.4, 2.55), skin),
  );
  const arms = [limb(shirt, 0.125), limb(shirt, 0.125)];
  const hands = [0, 1].map(() =>
    group(
      mesh(ball(0.13, 0, 0, 0, 1, 0.75, 1.15), skin),
      ...[-0.075, -0.025, 0.025, 0.075].map((d) =>
        mesh(
          new THREE.CapsuleGeometry(0.029, 0.09, 6, 12)
            .rotateX(Math.PI / 2)
            .translate(d, -0.02, -0.17),
          skin,
        ),
      ),
    ),
  );
  const o = group(
    top,
    legs,
    wall,
    window_,
    plant,
    monitor,
    board,
    head,
    body,
    ...arms,
    ...hands,
    ground(
      paint(64, 64, (g) => {
        g.fillStyle = '#8f7a68';
        g.fillRect(0, 0, 64, 64);
      }),
      40,
    ),
  );
  return Object.assign(o, { canvas: c, map, glass, head, arms, hands });
}

// ---- Inside: halls full of agents.
function inside() {
  const floor = paint(1024, 1024, (g) => {
    g.fillStyle = '#0a1230';
    g.fillRect(0, 0, 1024, 1024);
    g.strokeStyle = '#2f7dff';
    g.lineWidth = 7;
    for (let i = 0; i <= 8; i++) {
      g.beginPath();
      g.moveTo(i * 128, 0);
      g.lineTo(i * 128, 1024);
      g.moveTo(0, i * 128);
      g.lineTo(1024, i * 128);
      g.stroke();
    }
  });
  const land = ground(floor, 40, {
    roughness: 0.25,
    clearcoat: 0.6,
    emissiveMap: floor,
    emissive: '#ffffff',
    emissiveIntensity: 0.5,
  });
  const face = paint(512, 1024, (g) => {
    g.fillStyle = '#0c1330';
    g.fillRect(0, 0, 512, 1024);
    for (let y = 0; y < 26; y++) {
      g.fillStyle = '#18214a';
      g.fillRect(28, 20 + y * 38, 456, 28);
      for (let x = 0; x < 12; x++) {
        g.fillStyle = ['#38e8ff', '#7cff6a', '#ff5fd2', '#ffd23c', '#22306a', '#22306a'][
          Math.floor(hash(x, y) * 6)
        ];
        g.fillRect(46 + x * 36, 27 + y * 38, 20, 13);
      }
    }
  });
  const rack = std('#ffffff', {
    map: face,
    emissiveMap: face,
    emissive: '#ffffff',
    emissiveIntensity: 0.75,
    roughness: 0.4,
  });
  const cube = new THREE.BoxGeometry(1.7, 6.4, 1.2);
  const racks = new THREE.InstancedMesh(cube, rack, 48);
  const m = new THREE.Matrix4();
  for (let i = 0; i < 48; i++) {
    const side = i % 2 ? 1 : -1;
    const z = -1 - (i >> 1) * 2.1;
    racks.setMatrixAt(
      i,
      m.makeRotationY(-side * Math.PI * 0.5).setPosition(side * (4.6 + 0.0 * i), FLOOR + 3.2, z),
    );
  }
  racks.frustumCulled = false;
  const c = easel(1360, 660);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 16;
  const seat = mesh(
    round(EDGE - LEFT, -FLOOR, NEAR - FAR, 0.06, (EDGE + LEFT) / 2, FLOOR / 2, (NEAR + FAR) / 2),
    std('#141c40', { roughness: 0.3, clearcoat: 0.7 }),
  );
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(2.5, 1.2),
    new THREE.MeshBasicMaterial({ map }),
  );
  glass.position.set((EDGE + LEFT) / 2, FLOOR / 2, NEAR + 0.004);
  // Two big buttons beside her paw.
  const button = (x, colour, word) => {
    const cap = mesh(
      pipe(0.2, 0.21, 0.13, 0, 0.12, 0, 48),
      std(colour, { roughness: 0.25, clearcoat: 0.8, emissive: colour, emissiveIntensity: 0.4 }),
    );
    const label = new THREE.Mesh(
      new THREE.CircleGeometry(0.17, 40).rotateX(-Math.PI / 2).translate(0, 0.187, 0),
      new THREE.MeshBasicMaterial({
        transparent: true,
        map: paint(256, 256, (g) => {
          g.fillStyle = '#ffffff';
          g.font = '900 104px "Arial Black", Arial';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(word, 128, 136);
        }),
      }),
    );
    const move = group(cap, label);
    const o = group(
      mesh(
        pipe(0.25, 0.27, 0.07, 0, 0.035, 0, 48),
        std('#e8edf6', { metalness: 0.7, roughness: 0.3 }),
      ),
      move,
    );
    o.position.set(x, 0, 0.43);
    o.scale.setScalar(0.75);
    return Object.assign(o, { move, cap });
  };
  const yes = button(0.32, '#2fd35a', 'YES');
  const no = button(0.75, '#ff2f3f', 'NO');
  const gold = GOLD();
  const neon = glow('#38e8ff', 1.6);
  const s = new THREE.Shape();
  s.moveTo(-1.05, 0);
  s.lineTo(1.05, 0);
  s.lineTo(1.05, 2.5);
  s.quadraticCurveTo(0.95, 3.1, 0, 3.25);
  s.quadraticCurveTo(-0.95, 3.1, -1.05, 2.5);
  const back = mesh(
    new THREE.ExtrudeGeometry(s, {
      depth: 0.2,
      bevelSize: 0.05,
      bevelThickness: 0.05,
      bevelSegments: 4,
      curveSegments: 30,
    }),
    std('#1b2550', { roughness: 0.3, clearcoat: 0.8 }),
  );
  back.position.set(-0.36, 0, -2.0);
  const edge = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(
        s.getPoints(40).map((q) => v(q.x * 0.93 - 0.36, 0.05 + q.y * 0.96, -1.72)),
      ),
      200,
      0.028,
      10,
    ),
    neon,
  );
  // The crowd: as many as fit, all in one movement.
  const spots = [];
  for (let r = 0; r < 13; r++)
    for (let k = 0; k < 8; k++) {
      const x = (k - 3.5) * 1.02 + (r % 2) * 0.3;
      const z = -3.6 - r * 1.5;
      spots.push([x, FLOOR + 0.0 + 0.3 * r, z]);
    }
  const model = robot(0);
  model.updateMatrixWorld(true);
  const crowd = [];
  model.traverse((o) => {
    if (!o.isMesh) return;
    let up = o.parent;
    let part = 'low';
    let arm = null;
    while (up) {
      if (up === model.children[1]) part = 'top';
      if (
        up.parent === model.children[1] &&
        up !== model.children[1].children[1] &&
        up.children.length === 3
      )
        arm = up;
      up = up.parent;
    }
    const many = new THREE.InstancedMesh(o.geometry, o.material, spots.length);
    many.frustumCulled = false;
    crowd.push({ many, o, part, arm });
  });
  const steps = [];
  for (let r = 0; r < 13; r++)
    steps.push(
      new THREE.BoxGeometry(14, 0.3 * r + 0.02, 1.5).translate(0, FLOOR + 0.15 * r, -3.6 - r * 1.5),
    );
  const tribune = mesh(one(steps), std('#111a40', { roughness: 0.4 }));
  const o = group(
    land,
    racks,
    seat,
    glass,
    yes,
    no,
    back,
    edge,
    tribune,
    ...crowd.map((x) => x.many),
  );
  for (const [x, colour] of [
    [-2.6, '#ff5fd2'],
    [2.6, '#38e8ff'],
  ]) {
    const l = new THREE.PointLight(colour, 12, 14, 1.5);
    l.position.set(x, 2.4, 1.2);
    o.add(l);
  }
  const place = new THREE.Matrix4();
  o.move = (k) => {
    model.pose(k);
    model.updateMatrixWorld(true);
    for (const { many, o: src } of crowd) {
      spots.forEach(([x, y, z], i) => {
        many.setMatrixAt(i, place.makeTranslation(x, y, z).multiply(src.matrixWorld));
      });
      many.instanceMatrix.needsUpdate = true;
    }
  };
  return Object.assign(o, { canvas: c, map, yes, no, gold });
}
export const SETS = { cave, egypt, rome, castle, moon, today, inside };

// ---- What she wears. In units of her head (it is 14.5 times as big as drawn).
export function hats() {
  const gold = GOLD();
  const small = (o, x, y, z, k = 1) => {
    o.scale.setScalar(k / 14.5);
    o.position.set(x / 14.5, y / 14.5, z / 14.5);
    return o;
  };
  const crown = () => {
    const pts = [];
    const n = 7;
    const g = new THREE.CylinderGeometry(0.27, 0.235, 0.24, 140, 12, true);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getY(i) / 0.24 + 0.5;
      const a = Math.atan2(p.getX(i), p.getZ(i));
      const w = Math.abs((((((a / TAU) * n) % 1) + 1.5) % 1) - 0.5) * 2;
      p.setY(i, u * (0.12 + 0.17 * (1 - w)));
    }
    g.computeVertexNormals();
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      pts.push(ball(0.032, Math.sin(a) * 0.275, 0.3, Math.cos(a) * 0.275));
    }
    const m = gold.clone();
    m.side = THREE.DoubleSide;
    const o = group(mesh(g, m), mesh(ring(0.24, 0.028, 0, 0.01), gold), mesh(one(pts), gold));
    for (let i = 0; i < 7; i++) {
      const a = ((i + 0.5) / 7) * TAU;
      o.add(
        mesh(
          ball(0.03, Math.sin(a) * 0.255, 0.07, Math.cos(a) * 0.255),
          std(i % 2 ? '#e8203c' : '#2090ff', { roughness: 0.05, clearcoat: 1 }),
        ),
      );
    }
    return o;
  };
  const wreath = (() => {
    const list = [];
    for (let j = 0; j < 30; j++) {
      const a = 0.25 + (j / 29) * (TAU - 0.5);
      list.push(
        new THREE.SphereGeometry(1, 14, 10)
          .scale(0.04, 0.02, 0.105)
          .rotateX(-0.55)
          .rotateY(a + 1.3)
          .translate(Math.sin(a) * 0.3, 0.03 * (j % 2), Math.cos(a) * 0.3),
      );
    }
    return mesh(one(list), gold);
  })();
  const glass = group(
    new THREE.Mesh(
      ball(0.98),
      std('#dff0ff', {
        transparent: true,
        opacity: 0.13,
        roughness: 0.2,
        clearcoat: 1,
        clearcoatRoughness: 0.35,
        envMapIntensity: 2.2,
        depthWrite: false,
      }),
    ),
    mesh(ring(0.6, 0.075, 0, -0.78), std('#eef2f8', { metalness: 0.4, roughness: 0.3 })),
  );
  const bone = mesh(
    one([
      new THREE.CapsuleGeometry(0.03, 0.44, 6, 14).rotateZ(Math.PI / 2),
      ...[-1, 1].flatMap((k) => [ball(0.052, k * 0.26, 0.035), ball(0.052, k * 0.26, -0.035)]),
    ]),
    std('#f7efdc'),
  );
  const cobra = group(
    mesh(ring(0.3, 0.035, 0, 0, 0), gold),
    mesh(ball(0.06, 0, 0.13, 0.3, 0.9, 1.6, 0.5), gold),
    mesh(ball(0.03, 0, 0.13, 0.335), std('#e8203c', { roughness: 0.05, clearcoat: 1 })),
  );
  return {
    cave: small(bone, 0, 0.56, 0.12),
    egypt: small(cobra, 0, 0.42, 0.06),
    rome: small(wreath, 0, 0.44, 0.04),
    castle: small(crown(), 0.02, 0.46, 0.04),
    moon: small(glass, 0, 0.14, 0.05),
    inside: small(crown(), 0.02, 0.46, 0.04, 1.1),
  };
}
/** Pieces of a broken cup. */
export function shards(colour, metal) {
  const o = new THREE.InstancedMesh(
    new THREE.TetrahedronGeometry(1).scale(1, 0.25, 0.8),
    std(colour, { roughness: 0.4, metalness: metal ? 1 : 0 }),
    26,
  );
  o.castShadow = true;
  o.frustumCulled = false;
  return o;
}
