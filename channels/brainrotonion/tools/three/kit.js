// Fruit and vegetables with faces, arms and legs. Everything is a function of its pose, so a film rendered twice is the same.
import * as THREE from 'three';

export const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a, b, k) => a + (b - a) * k;
export const smooth = (a, b, t) => {
  const k = clamp((t - a) / (b - a));
  return k * k * (3 - 2 * k);
};
/** Springs from 0 to 1 and overshoots. */
export const spring = (x) => (x <= 0 ? 0 : 1 - Math.exp(-6 * x) * Math.cos(11 * x));
/** Fades after a hit at 0. */
export const decay = (x, speed = 4) => (x < 0 ? 0 : Math.exp(-x * speed));
export const rand = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
export const material = (color, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.5, ...extra });
export const ball = new THREE.SphereGeometry(1, 28, 20);
export function mesh(geometry, mat, parent) {
  const m = new THREE.Mesh(geometry, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  parent?.add(m);
  return m;
}

/** A soft tube along a quadratic curve: arms, legs, leaves, straws, lips. */
export class Noodle {
  constructor(parent, mat, rings = 12, sides = 10) {
    this.rings = rings;
    this.sides = sides;
    const g = new THREE.BufferGeometry();
    this.position = new THREE.BufferAttribute(new Float32Array(rings * sides * 3), 3);
    this.normal = new THREE.BufferAttribute(new Float32Array(rings * sides * 3), 3);
    g.setAttribute('position', this.position);
    g.setAttribute('normal', this.normal);
    const index = [];
    for (let r = 0; r < rings - 1; r++)
      for (let s = 0; s < sides; s++) {
        const a = r * sides + s;
        const b = r * sides + ((s + 1) % sides);
        index.push(a, b, a + sides, b, b + sides, a + sides);
      }
    g.setIndex(index);
    this.mesh = mesh(g, mat, parent);
    this.mesh.material.side = THREE.DoubleSide;
    this.mesh.frustumCulled = false;
  }

  /** point(k) gives a place, thick(k) a radius, both for k from 0 to 1. */
  along(point, thick) {
    const d = new THREE.Vector3();
    const u = new THREE.Vector3();
    const v = new THREE.Vector3();
    const n = new THREE.Vector3();
    for (let r = 0; r < this.rings; r++) {
      const k = r / (this.rings - 1);
      const p = point(k);
      d.copy(point(Math.min(1, k + 0.01)))
        .sub(point(Math.max(0, k - 0.01)))
        .normalize();
      u.set(0.13, 0.21, 0.97).cross(d).normalize();
      v.crossVectors(d, u);
      const size = thick(k);
      for (let s = 0; s < this.sides; s++) {
        const a = (s / this.sides) * TAU;
        n.set(0, 0, 0).addScaledVector(u, Math.cos(a)).addScaledVector(v, Math.sin(a));
        const i = r * this.sides + s;
        this.normal.setXYZ(i, n.x, n.y, n.z);
        this.position.setXYZ(i, p.x + n.x * size, p.y + n.y * size, p.z + n.z * size);
      }
    }
    this.position.needsUpdate = true;
    this.normal.needsUpdate = true;
  }

  bend(a, b, c, from, to = from) {
    const [A, B, C] = [a, b, c].map((p) => new THREE.Vector3(...p));
    this.along(
      (k) =>
        new THREE.Vector3()
          .addScaledVector(A, (1 - k) ** 2)
          .addScaledVector(B, 2 * k * (1 - k))
          .addScaledVector(C, k * k),
      (k) => mix(from, to, k),
    );
  }
}

// Outlines from bottom to top as [height, radius]; all have the same number of points, so that they melt into each other.
const SHAPES = {
  // A fat bulb, a pinched neck and a dry, open end.
  onion: [
    [0.08, 0],
    [0, 0.3],
    [0.08, 0.72],
    [0.32, 1.03],
    [0.7, 1.14],
    [1.08, 1.02],
    [1.34, 0.68],
    [1.5, 0.32],
    [1.68, 0.17],
    [1.92, 0.23],
    [1.9, 0],
  ],
  pear: [
    [0.08, 0],
    [0, 0.34],
    [0.1, 0.74],
    [0.36, 1],
    [0.7, 1.02],
    [1.06, 0.84],
    [1.4, 0.62],
    [1.74, 0.52],
    [2.02, 0.42],
    [2.18, 0.2],
    [2.16, 0],
  ],
  apple: [
    [0.14, 0],
    [0.02, 0.28],
    [0.04, 0.55],
    [0.28, 0.88],
    [0.66, 1.06],
    [1.04, 1.06],
    [1.34, 0.86],
    [1.48, 0.58],
    [1.46, 0.32],
    [1.34, 0.12],
    [1.28, 0],
  ],
};
const KINDS = ['onion', 'pear', 'apple'];
const RINGS = 44;
const SIDES = 132;

function outline(kind, k) {
  const p = SHAPES[kind];
  const at = k * (p.length - 1);
  const i = Math.min(p.length - 2, Math.floor(at));
  const f = at - i;
  const cubic = (n) => {
    const [a, b, c, d] = [
      p[Math.max(0, i - 1)][n],
      p[i][n],
      p[i + 1][n],
      p[Math.min(p.length - 1, i + 2)][n],
    ];
    return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
  };
  return [cubic(0), Math.max(0, cubic(1))];
}

const c1 = new THREE.Color();
const c2 = new THREE.Color();
const PAINT = {
  onion: (k, a, skin) => {
    // Thin dark veins from root to neck over shiny, uneven skin; pale and dry at both ends.
    const vein = (0.5 + 0.5 * Math.sin(a * 22 + Math.sin(k * 4) * 0.5)) ** 5;
    const patch = 0.5 + 0.5 * Math.sin(a * 3 + 1.2 * Math.sin(k * 6));
    c1.set(skin[0]).lerp(c2.set(skin[1]), 0.15 + 0.5 * patch * smooth(0, 0.5, k));
    c1.lerp(c2.set(skin[0]).multiplyScalar(0.3), 0.8 * vein);
    return c1.lerp(c2.set('#d8bd84'), smooth(0.7, 0.86, k) * 0.85 + smooth(0.14, 0, k) * 0.7);
  },
  pear: (k, a) => {
    c1.set('#a9bf2c').lerp(c2.set('#e3d65a'), smooth(0.2, 0.85, k));
    c1.lerp(c2.set('#d9742e'), 0.5 * smooth(0.1, 1, Math.cos(a - 0.9)));
    return c1.multiplyScalar(rand(Math.round(k * 43) * 97 + Math.round(a * 11.4)) > 0.9 ? 0.66 : 1);
  },
  apple: (k, a) => {
    c1.set('#c4141c').lerp(
      c2.set('#f0b23a'),
      0.55 * (0.5 + 0.5 * Math.sin(a * 17 + 3 * Math.sin(a * 5))) ** 4,
    );
    return c1.lerp(c2.set('#c9cf4a'), smooth(0.8, 1, k) * 0.8);
  },
};

export function bodyGeometry() {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(RINGS * SIDES * 3), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(RINGS * SIDES * 3), 3));
  const index = [];
  for (let r = 0; r < RINGS - 1; r++)
    for (let s = 0; s < SIDES; s++) {
      const a = r * SIDES + s;
      const b = r * SIDES + ((s + 1) % SIDES);
      index.push(a, a + SIDES, b, b, a + SIDES, b + SIDES);
    }
  g.setIndex(index);
  return g;
}

/** Radius of a plain onion at a height. */
function onionRadius(y) {
  for (let n = 1; n <= 200; n++) {
    const [h, r] = outline('onion', n / 200);
    if (n > 25 && h >= y) return r;
  }
  return 0;
}

/** Places for more eyes that touch neither the two big ones, nor the mouth, nor each other. */
function freePlaces(count, seed) {
  const found = [];
  for (let i = 0; i < 900 && found.length < count; i++) {
    const a = (rand(i * 3.1 + seed) - 0.5) * 3.6;
    const y = 0.3 + rand(i * 7.7 + seed) * 1.2;
    const size = 0.09 + 0.09 * rand(i * 1.3 + seed);
    const r = onionRadius(y);
    const [x, z] = [Math.sin(a) * r, Math.cos(a) * r];
    const big = [-0.37, 0.37].some((ex) => Math.hypot(x - ex, y - 1.12, z - 1.05) < 0.42 + size);
    const mouth = z > 0 && Math.abs(x) < 0.68 + size && y < 0.82 + size;
    const near = found.some((o) => Math.hypot(x - o.x, y - o.y, z - o.z) < (size + o.size) * 1.15);
    if (!big && !mouth && !near) found.push({ a, x, y, z, size });
  }
  return found;
}

class Eye {
  constructor(parent) {
    this.node = new THREE.Group();
    parent.add(this.node);
    mesh(ball, material('#fbf8ef', { roughness: 0.12 }), this.node);
    this.turn = new THREE.Group();
    this.node.add(this.turn);
    this.iris = mesh(ball, material('#5b8f3a', { roughness: 0.2 }), this.turn);
    this.pupil = mesh(ball, material('#050505', { roughness: 0.08 }), this.turn);
    this.glow = this.iris.material;
    const shine = mesh(ball, new THREE.MeshBasicMaterial({ color: '#ffffff' }), this.node);
    shine.position.set(-0.32, 0.4, 0.87);
    shine.scale.setScalar(0.13);
  }

  set(size, [x, y], pupil, open, glow, round = [1, 1]) {
    this.node.visible = size > 0.01;
    // Eyes stay round, however flat the body gets.
    this.node.scale.set(size * round[0], size * Math.max(0.06, open) * round[1], size * round[0]);
    this.turn.rotation.set(-y, x, 0);
    this.iris.position.z = 0.74;
    this.iris.scale.set(0.56, 0.56, 0.31);
    this.pupil.position.z = 0.86;
    this.pupil.scale.set(pupil, pupil, 0.23);
    this.glow.color.set(glow > 0 ? '#ff2a12' : '#5b8f3a');
    this.glow.emissive.set('#ff2a12');
    this.glow.emissiveIntensity = glow * 3;
  }
}

const TEETH = 8;
const REST = {
  at: [0, 0, 0],
  turn: 0,
  lean: [0, 0],
  size: 1,
  kind: [1, 0, 0],
  squash: 1,
  wobble: 0,
  dents: [],
  bites: [],
  eye: 0.25,
  extraEyes: 0,
  pupil: 0.3,
  look: [0, 0],
  open: 1,
  glow: 0,
  mouth: [0.3, 0.05, 0.12],
  teeth: 0.4,
  hands: [
    [-1.35, 0.75, 0.2],
    [1.35, 0.75, 0.2],
  ],
  feet: [
    [-0.42, 0, 0.1],
    [0.42, 0, 0.1],
  ],
  legs: 0.55,
  phase: 0,
};

export class Creature {
  constructor(parent, { skin = ['#a8480f', '#f0a040'], eyes = 0, seed = 1 } = {}) {
    this.skin = skin;
    this.seed = seed;
    this.root = new THREE.Group();
    parent.add(this.root);
    this.body = new THREE.Group();
    this.root.add(this.body);
    this.geometry = bodyGeometry();
    this.shell = mesh(
      this.geometry,
      material('#ffffff', { vertexColors: true, roughness: 0.34, side: THREE.DoubleSide }),
      this.body,
    );
    this.shell.frustumCulled = false;
    this.paints = KINDS.map((kind) => {
      const list = new Float32Array(RINGS * SIDES * 3);
      for (let r = 0; r < RINGS; r++)
        for (let s = 0; s < SIDES; s++)
          PAINT[kind](r / (RINGS - 1), (s / SIDES) * TAU, skin).toArray(list, (r * SIDES + s) * 3);
      return list;
    });
    this.eyes = [new Eye(this.body), new Eye(this.body)];
    this.places = freePlaces(eyes, seed);
    this.extra = this.places.map(() => new Eye(this.body));
    this.dark = mesh(
      new THREE.BufferGeometry(),
      material('#2a0508', { roughness: 0.9, side: THREE.DoubleSide }),
      this.body,
    );
    this.dark.castShadow = false;
    this.dark.frustumCulled = false;
    const spots = 1 + 24 * 3;
    this.dark.geometry.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array(spots * 3), 3),
    );
    const index = [];
    for (let s = 0; s < 24; s++) {
      const n = (s + 1) % 24;
      index.push(0, 1 + s, 1 + n);
      for (let q = 0; q < 2; q++) {
        const a = 1 + q * 24;
        index.push(a + s, a + 24 + s, a + n, a + n, a + 24 + s, a + 24 + n);
      }
    }
    this.dark.geometry.setIndex(index);
    this.tongue = mesh(ball, material('#d8434f', { roughness: 0.25 }), this.body);
    this.lips = new Noodle(this.body, material('#8c3a2c', { roughness: 0.3 }), 33, 8);
    const tooth = new THREE.CapsuleGeometry(0.5, 0.5, 4, 10);
    const enamel = material('#f7efd2', { roughness: 0.15 });
    this.teeth = Array.from({ length: TEETH * 2 }, () => mesh(tooth, enamel, this.body));
    const flesh = material(skin[0], { roughness: 0.55 });
    this.arms = [0, 1].map(() => new Noodle(this.root, flesh));
    this.legs = [0, 1].map(() => new Noodle(this.root, flesh));
    const glove = material('#fffdf5', { roughness: 0.6 });
    this.hands = [0, 1].map((side) => {
      const hand = new THREE.Group();
      this.root.add(hand);
      mesh(ball, glove, hand).scale.set(0.19, 0.17, 0.15);
      for (let f = 0; f < 4; f++) {
        const finger = mesh(ball, glove, hand);
        const a = f === 3 ? (side ? 2.6 : 0.5) : 1.05 + f * 0.5;
        finger.position.set(Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0.03);
        finger.scale.set(0.075, 0.075, 0.075);
      }
      return hand;
    });
    this.shoes = [0, 1].map(() => {
      const shoe = mesh(ball, material('#3b2417', { roughness: 0.4 }), this.root);
      shoe.scale.set(0.2, 0.13, 0.31);
      return shoe;
    });
    const green = material('#4f9a35', { roughness: 0.5 });
    this.sprout = [0, 1, 2, 3, 4].map(() => new Noodle(this.body, green, 10, 8));
    const straw = material('#e3cf9c', { roughness: 0.9 });
    this.roots = Array.from({ length: 13 }, () => new Noodle(this.body, straw, 6, 5));
    this.stem = new Noodle(this.body, material('#5a3a1c'), 6, 8);
    this.leaf = mesh(ball, green, this.body);
  }

  /** Front of the body at a place in the face. */
  surface(x, y) {
    const rings = this.rings;
    let i = 4;
    while (i < RINGS - 8 && rings[i + 1][0] < y) i++;
    const [y0, r0] = rings[i];
    const [y1, r1] = rings[i + 1];
    const r = mix(r0, r1, clamp((y - y0) / (y1 - y0 || 1)));
    return Math.sqrt(Math.max(0.0004, r * r - x * x));
  }

  pose(change) {
    const p = { ...REST };
    for (const [name, value] of Object.entries(change)) if (value !== undefined) p[name] = value;
    this.root.visible = true;
    this.root.position.set(...p.at);
    this.root.rotation.set(0, p.turn, 0);
    this.root.scale.setScalar(p.size);
    const wide = Math.min(1.45, 1 / Math.sqrt(Math.max(0.12, p.squash)));
    this.round = [1 / wide, 1 / p.squash];
    this.body.position.set(0, p.legs, 0);
    this.body.scale.set(wide, p.squash, wide);
    this.body.rotation.set(p.lean[0], 0, p.lean[1]);

    // body
    this.rings = Array.from({ length: RINGS }, (_, r) => {
      const k = r / (RINGS - 1);
      const place = [0, 0];
      KINDS.forEach((kind, n) => {
        if (p.kind[n] === 0) return;
        const [y, radius] = outline(kind, k);
        place[0] += y * p.kind[n];
        place[1] += radius * p.kind[n];
      });
      return [place[0], Math.max(0, place[1])];
    });
    const pos = this.geometry.attributes.position;
    const col = this.geometry.attributes.color;
    const [w0, w1, w2] = p.kind.map((k) => clamp(k));
    const total = w0 + w1 + w2;
    for (let r = 0; r < RINGS; r++) {
      const [y0, radius] = this.rings[r];
      for (let s = 0; s < SIDES; s++) {
        const a = (s / SIDES) * TAU;
        const lump =
          p.wobble *
          (Math.sin(a * 3 + y0 * 5 + p.phase) + Math.sin(a * 2 - y0 * 7 - p.phase * 1.3)) *
          0.5;
        const R = radius * (1 + lump);
        let x = Math.sin(a) * R;
        let y = y0;
        let z = Math.cos(a) * R;
        let bruise = 0;
        for (const [dx, dy, dz, deep, big] of p.dents) {
          const near = Math.exp(-((x - dx) ** 2 + (y - dy) ** 2 + (z - dz) ** 2) / (big * big));
          x -= dx * near * deep;
          y -= (dy - 0.7) * near * deep;
          z -= dz * near * deep;
          bruise += near * deep * 2.2;
        }
        // A bite takes a ball out of the body and shows the pale flesh.
        let flesh = 0;
        for (const [bx, by, bz, big] of p.bites) {
          const [ox, oy, oz] = [x - bx, y - by, z - bz];
          const inside = big * big - ox * ox - oy * oy - oz * oz;
          const far = Math.hypot(x, z);
          if (inside <= 0 || far < 0.01) continue;
          const along = (-ox * x - oz * z) / far;
          const way = Math.min(far * 0.92, -along + Math.sqrt(along * along + inside));
          x -= (x / far) * way;
          z -= (z / far) * way;
          flesh = 1;
        }
        const i = r * SIDES + s;
        pos.setXYZ(i, x, y, z);
        const q = i * 3;
        const mark = 1 - clamp(bruise, 0, 0.75);
        const blend = (n) =>
          (this.paints[0][q + n] * w0 + this.paints[1][q + n] * w1 + this.paints[2][q + n] * w2) /
          total;
        if (flesh) col.setXYZ(i, 0.9, 0.78, 0.42);
        else col.setXYZ(i, blend(0) * mark, blend(1) * mark * mark, blend(2) * mark * mark);
      }
    }
    pos.needsUpdate = true;
    col.needsUpdate = true;
    this.geometry.computeVertexNormals();

    // face
    const eyeY = 1.12 * p.kind[0] + 1.28 * p.kind[1] + 1.02 * p.kind[2];
    const gap = Math.max(0.24, p.eye * 1.08);
    this.eyes.forEach((eye, i) => {
      const x = (i ? 1 : -1) * gap;
      const bigger = p.eye;
      eye.node.position.set(x, eyeY, this.surface(x, eyeY) + p.eye * 0.12);
      eye.set(bigger, p.look, p.pupil, p.open, p.glow, this.round);
    });
    this.extra.forEach((eye, i) => {
      const grow = clamp(p.extraEyes * this.extra.length - i);
      const { a, y, size } = this.places[i];
      const r = this.surface(0, y);
      eye.node.position.set(Math.sin(a) * r, y, Math.cos(a) * r);
      eye.set(grow * size, p.look, p.pupil, 1, p.glow);
    });
    const [half, gape, smile] = p.mouth;
    const mouthY = Math.max(gape + 0.04, eyeY - p.eye - 0.05 - gape - Math.max(0, smile) * 0.35);
    this.lip = [0, mouthY, this.surface(0, mouthY)];
    const edge = (a, k, out) => {
      const x = Math.cos(a) * half * k;
      const y = mouthY + Math.sin(a) * gape * k + smile * (x / half) ** 2;
      return new THREE.Vector3(x, y, this.surface(x, y) + out);
    };
    const hole = this.dark.geometry.attributes.position;
    const middle = edge(0, 0, 0.012);
    hole.setXYZ(0, middle.x, middle.y, middle.z);
    for (let q = 0; q < 3; q++)
      for (let s = 0; s < 24; s++) {
        const e = edge((s / 24) * TAU, (q + 1) / 3, 0.014);
        hole.setXYZ(1 + q * 24 + s, e.x, e.y, e.z);
      }
    hole.needsUpdate = true;
    this.dark.geometry.computeVertexNormals();
    this.lips.along(
      (k) => edge(k * TAU, 1.02, 0.012),
      () => 0.032 + 0.02 * p.teeth,
    );
    this.tongue.position.copy(edge(-Math.PI / 2, 0.55, -0.02));
    this.tongue.scale.set(half * 0.5, gape * 0.34, 0.07);
    this.tongue.visible = gape > 0.12;
    const each = (half * 1.7) / TEETH;
    this.teeth.forEach((tooth, i) => {
      const upper = i < TEETH;
      const x = ((i % TEETH) - (TEETH - 1) / 2) * each;
      const rim = gape * Math.sqrt(Math.max(0, 1 - (x / half) ** 2));
      const long = Math.min(rim * 0.95, 0.04 + 0.2 * p.teeth) * (0.85 + 0.3 * rand(i + this.seed));
      const y = mouthY + smile * (x / half) ** 2 + (upper ? 1 : -1) * (rim - long * 0.5);
      tooth.visible = p.teeth > 0.02 && long > 0.012;
      tooth.position.set(x, y, this.surface(x, y) + 0.03);
      tooth.scale.set(each * 0.94, long, 0.07);
      tooth.rotation.y = Math.asin(clamp(x / 1.05, -1, 1));
    });

    // limbs, in the space of the root so that hands can reach for things
    const tilt = new THREE.Vector3();
    [0, 1].forEach((i) => {
      const side = i ? 1 : -1;
      tilt.set(side * 0.88, 0.72, 0.1).applyEuler(this.body.rotation);
      tilt.set(tilt.x * wide, tilt.y * p.squash + p.legs, tilt.z);
      const h = p.hands[i];
      const elbow = [
        (tilt.x + h[0]) / 2 + side * 0.25,
        (tilt.y + h[1]) / 2 - 0.22,
        (tilt.z + h[2]) / 2,
      ];
      this.arms[i].bend(tilt.toArray(), elbow, h, 0.085, 0.07);
      this.hands[i].position.set(...h);
      this.hands[i].rotation.set(0, 0, Math.atan2(h[1] - elbow[1], h[0] - elbow[0]) - Math.PI / 2);
      const f = p.feet[i];
      tilt.set(side * 0.36, 0.12, 0).applyEuler(this.body.rotation);
      const hip = [tilt.x, tilt.y + p.legs, tilt.z];
      this.legs[i].bend(
        hip,
        [(hip[0] + f[0]) / 2 + side * 0.08, (hip[1] + f[1]) / 2, (hip[2] + f[2]) / 2 + 0.16],
        [f[0], f[1] + 0.12, f[2]],
        0.1,
        0.08,
      );
      this.shoes[i].position.set(f[0], f[1] + 0.12, f[2] + 0.1);
    });

    // top
    const top = 1.8;
    this.sprout.forEach((leaf, i) => {
      const a = i * 2.1 + 0.4;
      const long = clamp(p.kind[0] * 1.3 - 0.3);
      leaf.mesh.visible = long > 0.02;
      const sway = Math.sin(p.phase + i) * 0.12;
      leaf.bend(
        [0, top, 0],
        [Math.cos(a) * 0.12 * long, top + 0.4 * long, Math.sin(a) * 0.12 * long],
        [
          (Math.cos(a) * 0.5 + sway) * long,
          top + (1.05 - i * 0.09) * long,
          Math.sin(a) * 0.45 * long,
        ],
        0.095 * long,
        0.014,
      );
    });
    this.roots.forEach((root, i) => {
      const long = clamp(p.kind[0] * 1.3 - 0.3);
      root.mesh.visible = long > 0.02;
      if (!root.mesh.visible) return;
      const a = i * 2.39996;
      const r = 0.05 + 0.02 * i;
      const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
      root.bend(
        [x, 0.08, z],
        [x * 1.6, -0.12, z * 1.6],
        [x * 2 + 0.05 * Math.sin(p.phase + i), -0.12 - 0.2 * long * rand(i + 2), z * 2],
        0.022,
        0.006,
      );
    });
    const stalk = clamp((p.kind[1] + p.kind[2]) * 1.4 - 0.4);
    const from = this.rings.at(-1)[0] - 0.05;
    this.stem.mesh.visible = this.leaf.visible = stalk > 0.02;
    this.stem.bend(
      [0, from, 0],
      [0.02, from + 0.2 * stalk, 0],
      [0.12, from + 0.42 * stalk, 0],
      0.05 * stalk,
      0.06 * stalk,
    );
    this.leaf.position.set(0.32, from + 0.32 * stalk, 0);
    this.leaf.scale.set(0.27 * stalk, 0.04, 0.14 * stalk);
    this.leaf.rotation.z = 0.35 + 0.1 * Math.sin(p.phase);
  }

  /** Middle of the lips and the direction they point to, in the space of the scene. */
  mouth() {
    this.root.updateMatrixWorld(true);
    const at = this.body.localToWorld(new THREE.Vector3(...this.lip));
    const to = this.body.localToWorld(new THREE.Vector3(0, this.lip[1], this.lip[2] + 1));
    return { at, to: to.sub(at).normalize() };
  }

  /** Only the head. */
  behead() {
    for (const part of [...this.arms, ...this.legs]) part.mesh.visible = false;
    for (const part of [...this.hands, ...this.shoes]) part.visible = false;
  }

  hide() {
    this.root.visible = false;
  }
}

/** Feet that walk; phase 1 is one double step. */
export const walking = (phase, stride = 0.38) =>
  [0, 0.5].map((shift, i) => {
    const a = (phase + shift) * TAU;
    return [i ? 0.38 : -0.38, Math.max(0, Math.sin(a)) * 0.3, Math.cos(a) * stride];
  });

/** Many small balls, each with its own place, size and colour. */
export class Drops {
  constructor(parent, count, mat, geometry = new THREE.SphereGeometry(1, 10, 8)) {
    this.mesh = new THREE.InstancedMesh(geometry, mat, count);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = true;
    this.count = count;
    this.dummy = new THREE.Object3D();
    parent.add(this.mesh);
  }

  paint(color) {
    for (let i = 0; i < this.count; i++) this.mesh.setColorAt(i, color(i));
  }

  /** place(i, dummy) puts one of them somewhere; false hides it. */
  set(place) {
    for (let i = 0; i < this.count; i++) {
      this.dummy.rotation.set(0, 0, 0);
      if (place(i, this.dummy) === false) this.dummy.scale.setScalar(0);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
