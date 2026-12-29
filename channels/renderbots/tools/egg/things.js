/** What the cat pushes off the shelf. Middle at the origin, y up, one unit is 10 cm, never bigger than in the test. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { taxi as cab, hash } from '/domino/city.js';

const std = (color, more = {}) =>
  new THREE.MeshPhysicalMaterial({ color, roughness: 0.5, ...more });
const mesh = (g, m) => {
  const o = new THREE.Mesh(g, m);
  o.castShadow = o.receiveShadow = true;
  return o;
};
const group = (...parts) => {
  const g = new THREE.Group();
  g.add(...parts);
  return g;
};
const box = (w, h, d, r = 0.06) => new RoundedBoxGeometry(w, h, d, 5, r);
const paint = (w, h, draw) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 16;
  return t;
};

function yarn() {
  const m = std('#e8415f', { roughness: 0.95 });
  const parts = [mesh(new THREE.SphereGeometry(0.64, 48, 32), m)];
  for (let i = 0; i < 26; i++) {
    const t = mesh(new THREE.TorusGeometry(0.645, 0.045, 10, 80), m);
    t.rotation.set(hash(i, 1) * 6.3, hash(i, 2) * 6.3, 0);
    parts.push(t);
  }
  return group(...parts);
}
function mug() {
  const m = std('#ffb01f', { roughness: 0.22, clearcoat: 1, side: THREE.DoubleSide });
  const cup = mesh(
    new THREE.LatheGeometry(
      [
        [0, -0.6],
        [0.5, -0.6],
        [0.57, -0.54],
        [0.6, 0.55],
        [0.57, 0.6],
        [0.52, 0.55],
        [0.5, -0.45],
        [0, -0.48],
      ].map(([x, y]) => new THREE.Vector2(x, y)),
      64,
    ),
    m,
  );
  const ear = mesh(new THREE.TorusGeometry(0.3, 0.075, 16, 48), m);
  ear.position.set(0.1, 0, 0.62);
  ear.rotation.y = Math.PI / 2 - 0.4;
  return group(cup, ear);
}
function cactus() {
  const pot = mesh(
    new THREE.LatheGeometry(
      [
        [0, -1.1],
        [0.46, -1.1],
        [0.6, -0.42],
        [0.68, -0.42],
        [0.68, -0.2],
        [0.56, -0.2],
        [0.54, -0.3],
        [0, -0.3],
      ].map(([x, y]) => new THREE.Vector2(x, y)),
      48,
    ),
    std('#d9713a', { roughness: 0.8, side: THREE.DoubleSide }),
  );
  const green = std('#3f9d4f', { roughness: 0.7 });
  const spike = std('#fff6d8');
  const parts = [pot];
  const limb = (r, h, x, y) => {
    const g = new THREE.CapsuleGeometry(r, h, 16, 48);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getZ(i), p.getX(i));
      const k = 1 + 0.09 * Math.cos(a * 9);
      p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k);
    }
    g.computeVertexNormals();
    const o = mesh(g, green);
    o.position.set(x, y, 0);
    parts.push(o);
    for (let i = 0; i < 40; i++) {
      const a = (Math.floor(hash(i, r) * 9) / 9) * Math.PI * 2;
      const s = mesh(new THREE.ConeGeometry(0.012, 0.13, 5), spike);
      const up = (hash(i, 7) - 0.5) * (h + r);
      s.position.set(x + Math.cos(a) * r * 1.1, y + up, Math.sin(a) * r * 1.1);
      s.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        new THREE.Vector3(Math.cos(a), 0, Math.sin(a)),
      );
      parts.push(s);
    }
  };
  limb(0.31, 0.72, 0, 0.35);
  limb(0.13, 0.22, 0.48, 0.38);
  limb(0.12, 0.18, -0.48, 0.2);
  const flower = std('#ff5fa8');
  for (let i = 0; i < 6; i++) {
    const leaf = mesh(new THREE.SphereGeometry(0.075, 16, 12).scale(1.3, 0.5, 0.8), flower);
    leaf.position.set(Math.cos(i) * 0.09, 1.0, Math.sin(i) * 0.09);
    leaf.rotation.y = -i;
    parts.push(leaf);
  }
  return group(...parts);
}
function melon() {
  const map = paint(2048, 1024, (g, w, h) => {
    g.fillStyle = '#4fae45';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#17572a';
    for (let i = 0; i < 11; i++) {
      const x = ((i + 0.5) * w) / 11;
      g.beginPath();
      for (let s = 0; s <= 60; s++)
        g.lineTo(x - 42 - 22 * hash(s, i) - 10 * Math.sin(s * 0.7 + i), (s / 60) * h);
      for (let s = 60; s >= 0; s--)
        g.lineTo(x + 42 + 22 * hash(s, i + 40) + 10 * Math.sin(s * 0.6 + i), (s / 60) * h);
      g.fill();
    }
  });
  const o = mesh(
    new THREE.SphereGeometry(1.2, 80, 56),
    new THREE.MeshPhysicalMaterial({ map, roughness: 0.32, clearcoat: 0.6 }),
  );
  o.rotation.set(0.25, 0.4, 1.2);
  return group(o);
}
function tv() {
  const parts = [
    mesh(box(3.6, 2.6, 1.06, 0.16), std('#c9792f', { roughness: 0.45, clearcoat: 0.5 })),
  ];
  const frame = mesh(box(2.55, 2.1, 0.12, 0.16), std('#22201f', { roughness: 0.4 }));
  frame.position.set(-0.36, 0, 0.5);
  const noise = paint(256, 200, (g, w, h) => {
    const d = g.createImageData(w, h);
    for (let i = 0; i < w * h; i++) {
      const n = 60 + 190 * hash(i % w, Math.floor(i / w));
      d.data.set([n * 0.85, n * 0.95, n, 255], i * 4);
    }
    g.putImageData(d, 0, 0);
  });
  const screen = new THREE.Mesh(
    box(2.25, 1.8, 0.1, 0.14),
    new THREE.MeshBasicMaterial({ map: noise, color: '#d6e6ff' }),
  );
  screen.position.set(-0.36, 0, 0.54);
  parts.push(frame, screen);
  for (const y of [0.7, 0.2]) {
    const k = mesh(
      new THREE.CylinderGeometry(0.19, 0.21, 0.14, 32).rotateX(Math.PI / 2),
      std('#f3e4c0'),
    );
    k.position.set(1.35, y, 0.54);
    parts.push(k);
  }
  for (let i = 0; i < 5; i++) {
    const s = mesh(box(0.55, 0.06, 0.05, 0.02), std('#6e3c12'));
    s.position.set(1.35, -0.4 - i * 0.14, 0.53);
    parts.push(s);
  }
  return group(...parts);
}
function anvil() {
  const s = new THREE.Shape();
  [
    [-0.85, -0.9],
    [0.85, -0.9],
    [0.85, -0.62],
    [0.38, -0.3],
    [0.38, 0.1],
    [0.8, 0.34],
    [0.8, 0.9],
    [-0.62, 0.9],
    [-1.3, 0.62],
    [-0.62, 0.34],
    [-0.38, 0.1],
    [-0.38, -0.3],
    [-0.85, -0.62],
  ].forEach(([x, y], i) => {
    if (i) s.lineTo(x * 0.96, y * 0.95);
    else s.moveTo(x * 0.96, y * 0.95);
  });
  const g = new THREE.ExtrudeGeometry(s, {
    depth: 0.95,
    bevelThickness: 0.06,
    bevelSize: 0.045,
    bevelSegments: 4,
  }).translate(0.18, 0, -0.475);
  return group(mesh(g, std('#454b57', { metalness: 0.85, roughness: 0.34 })));
}
function washer() {
  const parts = [mesh(box(3.6, 4, 3.5, 0.14), std('#f4f7fa', { roughness: 0.3, clearcoat: 0.7 }))];
  const z = 1.75;
  const ring = mesh(
    new THREE.TorusGeometry(1.08, 0.17, 24, 80),
    std('#b9c2cc', { metalness: 0.9, roughness: 0.25 }),
  );
  ring.position.set(0, -0.35, z);
  const glass = mesh(
    new THREE.SphereGeometry(1.05, 48, 24, 0, 6.3, 0, 1.2).rotateX(Math.PI / 2).scale(1, 1, 0.22),
    std('#0f2740', { roughness: 0.06, clearcoat: 1 }),
  );
  glass.position.set(0, -0.35, z - 0.07);
  const sock = mesh(
    new THREE.TorusGeometry(0.6, 0.18, 16, 40, 3.4),
    std('#ff5f7e', { roughness: 0.9 }),
  );
  sock.position.set(0, -0.35, z + 0.03);
  sock.scale.z = 0.4;
  const bar = mesh(box(3.3, 0.6, 0.06, 0.03), std('#dfe5ec'));
  bar.position.set(0, 1.5, z);
  parts.push(ring, glass, sock, bar);
  const knob = mesh(
    new THREE.CylinderGeometry(0.21, 0.23, 0.14, 40).rotateX(Math.PI / 2),
    std('#39424e'),
  );
  knob.position.set(1.15, 1.5, z + 0.06);
  const lamp = new THREE.Mesh(
    box(0.8, 0.26, 0.05, 0.03),
    new THREE.MeshBasicMaterial({ color: '#3bffb0' }),
  );
  lamp.position.set(0.15, 1.5, z + 0.03);
  parts.push(knob, lamp);
  return group(...parts);
}
function piano() {
  const black = std('#15161c', { roughness: 0.16, clearcoat: 1 });
  const put = (o, x, y, z) => {
    o.position.set(x, y, z);
    return o;
  };
  const gold = std('#f2b632', { metalness: 1, roughness: 0.25 });
  const parts = [
    put(mesh(box(4.8, 4, 1.3, 0.08), black), 0, 0, -0.5),
    put(mesh(box(4.8, 0.2, 1.15, 0.05), black), 0, -0.05, 0.6),
    put(mesh(box(4.5, 0.12, 0.72, 0.02), std('#fffdf5', { roughness: 0.25 })), 0, 0.09, 0.72),
    put(mesh(box(0.26, 1.85, 0.3, 0.05), black), -2.2, -1.07, 0.95),
    put(mesh(box(0.26, 1.85, 0.3, 0.05), black), 2.2, -1.07, 0.95),
    put(mesh(box(2.3, 0.95, 0.06, 0.03), black), 0, 0.95, 0.24),
    put(mesh(box(4.5, 0.05, 0.05, 0.02), gold), 0, 1.6, 0.17),
    put(mesh(box(0.5, 0.05, 0.4, 0.02), gold), 0, -1.75, 0.3),
  ];
  for (let i = 0; i < 28; i++) {
    const x = -2.25 + (i + 1) * (4.5 / 29);
    parts.push(put(mesh(box(0.012, 0.02, 0.7, 0.004), std('#777')), x, 0.155, 0.72));
    if (![2, 6].includes(i % 7))
      parts.push(put(mesh(box(0.085, 0.1, 0.42, 0.02), black), x, 0.19, 0.57));
  }
  return group(...parts);
}
/** The taxi of the domino film, as big as its box in the test. */
function taxi() {
  const car = cab();
  const size = new THREE.Box3().setFromObject(car);
  const [middle, wide] = [size.getCenter(new THREE.Vector3()), size.getSize(new THREE.Vector3())];
  const k = Math.min(4.7 / wide.x, 1.62 / wide.y, 1.76 / wide.z);
  car.scale.set(4.7 / wide.x, k, 1.76 / wide.z);
  car.position.copy(middle).multiply(car.scale).negate();
  return group(car);
}
export const MAKE = { yarn, mug, cactus, melon, tv, anvil, washer, piano, taxi };
