// Shared parts of every film: maths, soft bodies, people, animals, car, desert. Everything is a function of time, so a film
// rendered twice is the same film.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a, b, k) => a + (b - a) * k;
export const smooth = (a, b, t) => {
  const k = clamp((t - a) / (b - a));
  return k * k * (3 - 2 * k);
};
/** Value between keys [[time, value], ...], eased; values are numbers or arrays. */
export function keys(list, t) {
  if (t <= list[0][0]) return list[0][1];
  for (let i = 1; i < list.length; i++) {
    if (t <= list[i][0]) {
      const [t0, a] = list[i - 1];
      const [t1, b] = list[i];
      const k = smooth(t0, t1, t);
      return Array.isArray(a) ? a.map((v, n) => mix(v, b[n], k)) : mix(a, b, k);
    }
  }
  return list.at(-1)[1];
}
/** A short bump around a moment. */
export const bump = (t, at, before, after) =>
  smooth(at - before, at, t) * (1 - smooth(at, at + after, t));
export const rand = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** Sum of a rate over a film, scaled to whole units so that the end meets the start. */
export function whole(seconds, rate, unit) {
  const per = 600;
  const sums = [0];
  for (let i = 0; i < seconds * per; i++) sums.push(sums[i] + rate((i + 0.5) / per) / per);
  const total = sums.at(-1);
  const n = Math.max(1, Math.round(total / unit));
  return (t) => {
    const at = clamp(t, 0, seconds) * per;
    const i = Math.min(sums.length - 2, Math.floor(at));
    return (mix(sums[i], sums[i + 1], at - i) / total) * n * unit;
  };
}

const cache = new Map();
export function mat(color, extra = {}) {
  const id = color + JSON.stringify(extra);
  if (!cache.has(id))
    cache.set(id, new THREE.MeshStandardMaterial({ color, roughness: 0.72, ...extra }));
  return cache.get(id);
}
export function mesh(geometry, material, parent, position = [0, 0, 0], scale = [1, 1, 1]) {
  const m = new THREE.Mesh(geometry, typeof material === 'string' ? mat(material) : material);
  m.position.set(...position);
  m.scale.set(...scale);
  m.castShadow = true;
  m.receiveShadow = true;
  parent?.add(m);
  return m;
}
export const ball = new THREE.SphereGeometry(1, 32, 24);
export const node = (parent, x = 0, y = 0, z = 0) => {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent?.add(g);
  return g;
};
export const limb = (radius, length) => new THREE.CapsuleGeometry(radius, length, 8, 20);

/** A smooth tube through moving points: body, neck, tail and legs without visible joints. */
export class Tube {
  constructor(parent, rings, paint, sides = 28) {
    this.rings = rings;
    this.sides = sides;
    const count = rings * sides + 2;
    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array(count * 3), 3),
    );
    const colors = new Float32Array(count * 3);
    const c = new THREE.Color();
    const index = [];
    for (let r = 0; r < rings; r++) {
      for (let s = 0; s < sides; s++) {
        c.set(paint(r / (rings - 1), Math.cos((s / sides) * TAU), s));
        c.toArray(colors, (r * sides + s) * 3);
        if (r === rings - 1) continue;
        const a = r * sides + s;
        const b = r * sides + ((s + 1) % sides);
        index.push(a, a + sides, b, b, a + sides, b + sides);
      }
    }
    for (let s = 0; s < sides; s++) {
      const n = (s + 1) % sides;
      index.push(rings * sides, s, n);
      index.push(rings * sides + 1, (rings - 1) * sides + n, (rings - 1) * sides + s);
    }
    c.set(paint(0, 0, 0)).toArray(colors, rings * sides * 3);
    c.set(paint(1, 0, 0)).toArray(colors, (rings * sides + 1) * 3);
    this.geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    this.geometry.setIndex(index);
    this.mesh = mesh(
      this.geometry,
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.7,
        side: THREE.DoubleSide,
      }),
      parent,
    );
    this.mesh.frustumCulled = false;
  }

  /** points: control points; radii: [wide, high] for each of them; swell(k) adds thickness along the way. */
  shape(points, radii, swell = () => 0) {
    const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
    const pos = this.geometry.attributes.position;
    const p = new THREE.Vector3();
    const dir = new THREE.Vector3();
    const side = new THREE.Vector3();
    const up = new THREE.Vector3();
    const v = new THREE.Vector3();
    for (let r = 0; r < this.rings; r++) {
      const k = r / (this.rings - 1);
      curve.getPoint(k, p);
      curve.getTangent(k, dir);
      side
        .crossVectors(
          Math.abs(dir.y) > 0.97 ? new THREE.Vector3(0, 0, -1) : new THREE.Vector3(0, 1, 0),
          dir,
        )
        .normalize();
      up.crossVectors(dir, side);
      const at = k * (radii.length - 1);
      const i = Math.min(radii.length - 2, Math.floor(at));
      const f = smooth(0, 1, at - i);
      const extra = swell(k);
      const wide = mix(radii[i][0], radii[i + 1][0], f) + extra;
      const high = mix(radii[i][1], radii[i + 1][1], f) + extra;
      for (let s = 0; s < this.sides; s++) {
        const a = (s / this.sides) * TAU;
        v.copy(p)
          .addScaledVector(up, Math.cos(a) * high)
          .addScaledVector(side, Math.sin(a) * wide);
        pos.setXYZ(r * this.sides + s, v.x, v.y, v.z);
      }
      if (r === 0) pos.setXYZ(this.rings * this.sides, p.x, p.y, p.z);
      if (r === this.rings - 1) pos.setXYZ(this.rings * this.sides + 1, p.x, p.y, p.z);
    }
    pos.needsUpdate = true;
    this.geometry.computeVertexNormals();
  }
}

export function eyes(parent, { size, gap, y, z, pupil = 0.5 }) {
  const list = [-1, 1].map((s) => {
    const eye = node(parent, s * gap, y, z);
    mesh(
      ball,
      mat('#ffffff', { roughness: 0.25 }),
      eye,
      [0, 0, 0],
      [size, size * 1.15, size * 0.7],
    );
    const dot = mesh(
      ball,
      mat('#15151c', { roughness: 0.15 }),
      eye,
      [0, 0, size * 0.52],
      [size * pupil, size * pupil * 1.1, size * 0.3],
    );
    return { eye, dot };
  });
  return {
    look(x, up = 0) {
      for (const { dot } of list) dot.position.set(x * size * 0.4, up * size * 0.4, size * 0.52);
    },
    open(k) {
      for (const { eye } of list) eye.scale.y = Math.max(0.08, k);
    },
  };
}

/** Toy-like person, about 1.8 high. Runs towards +z. */
export function person(parent, o) {
  const root = node(parent);
  const body = node(root, 0, 0.86, 0);
  const skin = mat(o.skin, { roughness: 0.6 });
  const fat = o.belly ?? 0;
  const torso = node(body);
  mesh(limb(0.21, 0.34), mat(o.top), torso, [0, 0.3, 0], [1.08 + fat * 0.5, 1, 0.82 + fat]);
  mesh(ball, mat(o.bottom), torso, [0, 0, 0], [0.225 + fat * 0.09, 0.17, 0.18 + fat * 0.12]);
  if (o.stripe)
    mesh(
      new THREE.CylinderGeometry(0.222, 0.222, 0.07, 32),
      mat(o.stripe),
      torso,
      [0, 0.33, 0],
      [1.09 + fat * 0.5, 1, 0.83 + fat],
    );
  if (o.dress)
    mesh(new THREE.CylinderGeometry(0.2, 0.36, 0.5, 32), mat(o.top), torso, [0, -0.08, 0]);
  const head = node(torso, 0, 0.88, 0.02);
  mesh(ball, skin, head, [0, 0, 0], [0.29, 0.3, 0.28]);
  for (const s of [-1, 1]) mesh(ball, skin, head, [s * 0.285, -0.02, 0], [0.05, 0.075, 0.05]);
  mesh(ball, skin, head, [0, -0.03, 0.28], [0.045, 0.045, 0.05]);
  const look = eyes(head, { size: 0.085, gap: 0.105, y: 0.05, z: 0.235 });
  const mouth = mesh(
    ball,
    mat('#5b1420', { roughness: 0.5 }),
    head,
    [0, -0.145, 0.235],
    [0.09, 0.03, 0.04],
  );
  for (const s of [-1, 1]) {
    const brow = mesh(new RoundedBoxGeometry(0.12, 0.028, 0.03, 3, 0.012), mat(o.hair), head, [
      s * 0.11,
      0.185,
      0.25,
    ]);
    brow.rotation.z = s * -0.25;
  }
  const hair = mat(o.hair, { roughness: 0.9 });
  if (o.style !== 'hood') mesh(ball, hair, head, [0, 0.09, -0.045], [0.305, 0.265, 0.28]);
  if (o.style === 'bun') mesh(ball, hair, head, [0, 0.36, -0.1], [0.13, 0.12, 0.13]);
  if (o.style === 'hood') {
    const hood = new THREE.SphereGeometry(0.335, 32, 24, 0, TAU, 0, Math.PI * 0.62);
    const h = mesh(
      hood,
      new THREE.MeshStandardMaterial({ color: o.top, roughness: 0.8, side: THREE.DoubleSide }),
      head,
      [0, 0.0, -0.05],
    );
    h.rotation.x = -0.72;
    mesh(ball, hair, head, [0, 0.2, 0.09], [0.21, 0.11, 0.17]);
  }
  if (o.band)
    mesh(
      new THREE.TorusGeometry(0.282, 0.035, 12, 40),
      mat(o.band),
      head,
      [0, 0.13, 0],
    ).rotation.x = Math.PI / 2;
  if (o.glasses)
    for (const s of [-1, 1])
      mesh(
        new THREE.TorusGeometry(0.1, 0.014, 10, 28),
        mat('#d9a441', { metalness: 0.6, roughness: 0.3 }),
        head,
        [s * 0.108, 0.04, 0.31],
      );

  const legs = [-1, 1].map((s) => {
    const hip = node(body, s * 0.115, -0.03, 0);
    mesh(limb(0.092, 0.26), mat(o.bottom), hip, [0, -0.19, 0]);
    const knee = node(hip, 0, -0.4, 0);
    mesh(limb(0.068, 0.27), o.shorts ? skin : mat(o.bottom), knee, [0, -0.17, 0]);
    mesh(new RoundedBoxGeometry(0.15, 0.1, 0.29, 4, 0.045), mat(o.shoes), knee, [0, -0.39, 0.055]);
    return { hip, knee, s };
  });
  const arms = [-1, 1].map((s) => {
    const shoulder = node(torso, s * (0.27 + fat * 0.12), 0.5, 0);
    mesh(limb(0.062, 0.2), o.sleeves === false ? skin : mat(o.top), shoulder, [0, -0.13, 0]);
    const elbow = node(shoulder, 0, -0.29, 0);
    mesh(limb(0.052, 0.19), skin, elbow, [0, -0.12, 0]);
    mesh(ball, skin, elbow, [0, -0.27, 0], [0.072, 0.08, 0.072]);
    return { shoulder, elbow, s };
  });
  let walker;
  if (o.walker) {
    walker = node(root, 0, 0, 0.55);
    const metal = mat('#cfd6de', { metalness: 0.7, roughness: 0.28 });
    const bar = (a, b, r = 0.022) => {
      const A = new THREE.Vector3(...a);
      const B = new THREE.Vector3(...b);
      const m = mesh(new THREE.CylinderGeometry(r, r, A.distanceTo(B), 12), metal, walker);
      m.position.copy(A).add(B).multiplyScalar(0.5);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize());
    };
    for (const s of [-1, 1]) {
      bar([s * 0.34, 0.05, 0.22], [s * 0.3, 0.88, 0.05]);
      bar([s * 0.34, 0.05, -0.22], [s * 0.3, 0.88, -0.05]);
      bar([s * 0.3, 0.88, -0.14], [s * 0.3, 0.88, 0.1], 0.032);
      for (const z of [-0.22, 0.22])
        mesh(ball, '#c6e545', walker, [s * 0.34, 0.06, z], [0.07, 0.07, 0.07]);
    }
    bar([-0.31, 0.62, 0.1], [0.31, 0.62, 0.1]);
    bar([-0.32, 0.4, 0.15], [0.32, 0.4, 0.15]);
  }
  root.scale.setScalar(o.size ?? 1);
  return {
    root,
    head,
    walker,
    /** ph: step phase; run 0..1: standing to running; opts: lean, fear, back (looks over the shoulder), bend, raise. */
    pose(
      ph,
      run,
      {
        lean = 0.16,
        fear = 0,
        back = 0,
        bend = 0,
        raise = 0,
        stride = 1,
        tired = 0,
        sit = 0,
        asleep = 0,
      } = {},
    ) {
      body.position.y = 0.86 + run * 0.07 * Math.abs(Math.sin(ph)) - run * 0.03 - bend * 0.06;
      torso.rotation.set(run * lean + bend, run * 0.12 * Math.sin(ph), 0);
      head.rotation.set(-run * lean * 0.7 - bend * 0.45, back, run * 0.05 * Math.sin(ph));
      mouth.scale.set(0.075 + 0.03 * fear, 0.022 + 0.085 * fear, 0.05);
      look.open(1 + 0.25 * fear - 0.45 * tired);
      look.look(clamp(back) * 0.6);
      for (const { hip, knee, s } of legs) {
        const p = ph + (s > 0 ? 0 : Math.PI);
        hip.rotation.x = run * stride * (-0.95 * Math.sin(p) - 0.18);
        knee.rotation.x = run * stride * (0.25 + 1.35 * Math.max(0, Math.cos(p)));
      }
      for (const { shoulder, elbow, s } of arms) {
        const p = ph + (s > 0 ? 0 : Math.PI);
        if (o.walker) {
          shoulder.rotation.set(-0.75 - bend * 0.4 - raise * 1.5, 0, s * 0.05);
          elbow.rotation.x = -0.5;
        } else {
          shoulder.rotation.set(
            run * 1.0 * Math.sin(p) - bend * 0.9 - raise * 2.6,
            0,
            s * (0.16 + 0.12 * run + raise * 0.3),
          );
          elbow.rotation.x = -run * 1.5 - 0.15;
        }
      }
      if (sit) {
        // Leaning back on something with wheels, both hands on a rope.
        body.position.y = mix(body.position.y, 0.3, sit);
        torso.rotation.x = mix(torso.rotation.x, -0.5, sit);
        head.rotation.x = mix(head.rotation.x, 0.3, sit);
        head.rotation.z = asleep * 0.35;
        for (const { hip, knee } of legs) {
          hip.rotation.x = mix(hip.rotation.x, -1.5, sit);
          knee.rotation.x = mix(knee.rotation.x, 0.3, sit);
        }
        for (const { shoulder, elbow, s } of arms) {
          shoulder.rotation.set(mix(shoulder.rotation.x, -0.95, sit), 0, -s * 0.25 * sit);
          elbow.rotation.x = mix(elbow.rotation.x, -0.3, sit);
        }
      }
      if (asleep) look.open(1 - 0.95 * asleep);
      if (walker) {
        walker.position.set(
          0,
          run * 0.1 * Math.max(0, Math.sin(ph * 2)) + raise * 0.75,
          0.52 + raise * 0.1,
        );
        walker.rotation.x = -raise * 0.9 + run * 0.06 * Math.sin(ph * 2);
      }
    },
  };
}

export function chicken(parent) {
  const root = node(parent);
  const body = node(root, 0, 0.42, 0);
  const white = mat('#fff7ea', { roughness: 0.85 });
  const red = mat('#e23b32');
  const orange = mat('#f5a024');
  mesh(ball, white, body, [0, 0, 0], [0.24, 0.23, 0.3]);
  for (let k = -1; k <= 1; k++)
    mesh(ball, white, body, [k * 0.07, 0.16, -0.29], [0.06, 0.17, 0.07]).rotation.x = -0.6;
  const head = node(body, 0, 0.2, 0.2);
  mesh(limb(0.1, 0.16), white, head, [0, 0.06, 0]);
  mesh(ball, white, head, [0, 0.22, 0.02], [0.13, 0.13, 0.13]);
  for (let k = 0; k < 3; k++)
    mesh(ball, red, head, [0, 0.35 + (k === 1 ? 0.03 : 0), 0.09 - k * 0.08], [0.03, 0.065, 0.05]);
  mesh(ball, red, head, [0, 0.1, 0.15], [0.035, 0.06, 0.03]);
  const top = mesh(new THREE.ConeGeometry(0.055, 0.15, 16), orange, head, [0, 0.22, 0.19]);
  top.rotation.x = Math.PI / 2;
  const low = mesh(new THREE.ConeGeometry(0.045, 0.11, 16), orange, head, [0, 0.18, 0.17]);
  const look = eyes(head, { size: 0.05, gap: 0.085, y: 0.26, z: 0.09 });
  const wings = [-1, 1].map((s) => {
    const w = node(body, s * 0.2, 0.09, 0.03);
    mesh(ball, white, w, [s * 0.17, 0, -0.03], [0.2, 0.05, 0.15]);
    return { w, s };
  });
  const legs = [-1, 1].map((s) => {
    const hip = node(body, s * 0.1, -0.17, 0);
    mesh(limb(0.022, 0.18), orange, hip, [0, -0.11, 0]);
    mesh(new RoundedBoxGeometry(0.12, 0.03, 0.16, 3, 0.014), orange, hip, [0, -0.23, 0.05]);
    return { hip, s };
  });
  root.scale.setScalar(1.45);
  return {
    root,
    pose(ph, run, { fear = 0, back = 0 } = {}) {
      body.position.y = 0.42 + run * 0.09 * Math.abs(Math.sin(ph));
      body.rotation.set(-0.12 * run, 0, 0.12 * run * Math.sin(ph));
      head.rotation.set(0.15 * run * Math.sin(ph * 2), back, 0);
      low.rotation.x = Math.PI / 2 + 0.15 + fear * 0.7;
      look.open(1 + 0.3 * fear);
      for (const { w, s } of wings)
        w.rotation.z = s * (-1.25 * (1 - run) + run * (0.35 + 0.85 * Math.sin(ph * 1 + 0.6)));
      for (const { hip, s } of legs)
        hip.rotation.x = run * 0.95 * Math.sin(ph + (s > 0 ? 0 : Math.PI));
    },
  };
}

export function cheetah(parent) {
  const root = node(parent);
  const gold = '#eda93b';
  const spine = new Tube(root, 40, (k, up, s) => {
    if (up < -0.45) return '#fff0d2';
    const spot = Math.sin(k * 71 + s * 1.9) * Math.sin(s * 1.57 + k * 23);
    return spot > 0.6 ? '#3a2417' : gold;
  });
  const legs = [0, 1, 2, 3].map(() => new Tube(root, 16, (k) => (k > 0.9 ? '#fff0d2' : gold), 16));
  const head = node(root);
  const fur = mat(gold);
  mesh(ball, fur, head, [0, 0, 0], [0.2, 0.19, 0.2]);
  mesh(ball, '#fff0d2', head, [0, -0.06, 0.15], [0.115, 0.085, 0.12]);
  mesh(ball, '#2a1a14', head, [0, -0.015, 0.26], [0.045, 0.032, 0.03]);
  for (const s of [-1, 1]) {
    mesh(ball, fur, head, [s * 0.14, 0.17, -0.03], [0.065, 0.075, 0.035]);
    mesh(limb(0.012, 0.11), '#2a1a14', head, [s * 0.075, -0.02, 0.2]).rotation.z = s * 0.25;
  }
  const look = eyes(head, { size: 0.052, gap: 0.085, y: 0.055, z: 0.155 });
  const shades = node(head, 0, 0.06, 0.2);
  for (const s of [-1, 1])
    mesh(
      new RoundedBoxGeometry(0.15, 0.09, 0.03, 4, 0.014),
      mat('#101018', { roughness: 0.1, metalness: 0.4 }),
      shades,
      [s * 0.085, 0, 0],
    );
  mesh(new RoundedBoxGeometry(0.32, 0.02, 0.025, 3, 0.008), '#101018', shades, [0, 0.035, 0]);
  const P = (x, y, z) => new THREE.Vector3(x, y, z);
  root.scale.setScalar(1.25);
  return {
    root,
    pose(ph, run, { cool = 0, back = 0 } = {}) {
      const arch = run * 0.16 * Math.sin(ph);
      const y = 0.78 + run * 0.08 * Math.sin(ph + 1);
      const long = 1 + run * 0.13 * Math.cos(ph);
      const wag = 0.25 * Math.sin(ph * (run > 0.3 ? 1 : 0.5));
      spine.shape(
        [
          P(wag, y + 0.3, -1.45),
          P(wag * 0.7, y + 0.02, -1.1),
          P(0, y + 0.02, -0.55 * long),
          P(0, y + arch, 0),
          P(0, y + 0.03, 0.5 * long),
          P(0, y + 0.2, 0.75 * long),
        ],
        [
          [0.03, 0.03],
          [0.045, 0.045],
          [0.17, 0.21],
          [0.165, 0.19],
          [0.18, 0.23],
          [0.11, 0.13],
        ],
      );
      head.position.set(0, y + 0.31, 0.88 * long);
      head.rotation.set(0.05, back, 0);
      shades.visible = cool > 0.5;
      look.open(1);
      legs.forEach((leg, i) => {
        const front = i < 2;
        const s = i % 2 ? 1 : -1;
        const p = ph + (front ? 0.5 : 3.4) + s * 0.25;
        const z = (front ? 0.45 : -0.5) * long;
        const reach = run * 0.62 * Math.sin(p);
        const lift = run * 0.28 * Math.max(0, Math.cos(p));
        const foot = P(s * 0.13, 0.05 + lift, z + reach);
        const knee = P(s * 0.135, 0.42 + lift * 0.6, z + reach * 0.4 + (front ? 0.07 : 0.12));
        leg.shape(
          [
            P(s * 0.12, y + 0.02, z),
            knee,
            P(foot.x, foot.y + 0.1, foot.z - 0.05),
            P(foot.x, foot.y, foot.z + 0.07),
          ],
          [
            [0.1, 0.13],
            [0.062, 0.07],
            [0.045, 0.045],
            [0.062, 0.05],
          ],
        );
      });
    },
  };
}

export function sportsCar(parent) {
  const root = node(parent);
  const body = node(root);
  const paint = new THREE.MeshPhysicalMaterial({
    color: '#e5262b',
    roughness: 0.28,
    metalness: 0.15,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
  });
  const glass = new THREE.MeshPhysicalMaterial({
    color: '#13202c',
    roughness: 0.06,
    metalness: 0.3,
    clearcoat: 1,
  });
  const profile = (points, width, bevel) => {
    const shape = new THREE.Shape();
    shape.moveTo(...points[0]);
    shape.splineThru(points.slice(1).map((p) => new THREE.Vector2(...p)));
    shape.closePath();
    const g = new THREE.ExtrudeGeometry(shape, {
      depth: width,
      bevelEnabled: true,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: 6,
      curveSegments: 40,
    });
    g.translate(0, 0, -width / 2);
    g.rotateY(-Math.PI / 2);
    return g;
  };
  mesh(
    profile(
      [
        [-2.05, 0.32],
        [-2.1, 0.75],
        [-1.5, 0.86],
        [-0.4, 0.8],
        [0.9, 0.74],
        [1.8, 0.56],
        [2.1, 0.36],
        [1.9, 0.24],
        [-1.9, 0.24],
      ],
      1.5,
      0.12,
    ),
    paint,
    body,
  );
  mesh(
    profile(
      [
        [-1.35, 0.8],
        [-0.7, 1.12],
        [0.05, 1.14],
        [0.95, 0.76],
      ],
      1.0,
      0.13,
    ),
    glass,
    body,
  );
  mesh(new RoundedBoxGeometry(1.75, 0.05, 0.32, 3, 0.02), paint, body, [0, 1.12, -1.95]);
  for (const s of [-1, 1]) {
    mesh(new RoundedBoxGeometry(0.05, 0.3, 0.2, 2, 0.02), paint, body, [s * 0.65, 0.97, -1.93]);
    mesh(
      new RoundedBoxGeometry(0.4, 0.09, 0.1, 4, 0.04),
      mat('#fffbe0', { emissive: '#fff3b0', emissiveIntensity: 2.2 }),
      body,
      [s * 0.62, 0.55, 2.02],
    ).rotation.y = s * 0.35;
  }
  mesh(new RoundedBoxGeometry(1.0, 0.13, 0.08, 3, 0.03), '#15151c', body, [0, 0.33, 2.2]);
  const wheels = [];
  for (const s of [-1, 1])
    for (const z of [-1.3, 1.3]) {
      const w = node(root, s * 0.84, 0.36, z);
      mesh(
        new THREE.CylinderGeometry(0.36, 0.36, 0.27, 40),
        mat('#17171d', { roughness: 0.9 }),
        w,
      ).rotation.z = Math.PI / 2;
      for (let k = 0; k < 5; k++) {
        const spoke = mesh(
          new RoundedBoxGeometry(0.03, 0.44, 0.07, 2, 0.012),
          mat('#d6dae2', { metalness: 0.8, roughness: 0.25 }),
          w,
          [s * 0.14, 0, 0],
        );
        spoke.rotation.x = (k / 5) * Math.PI;
      }
      wheels.push(w);
    }
  return {
    root,
    pose(distance, run) {
      for (const w of wheels) w.rotation.x = distance / 0.36;
      body.position.y = 0.015 * Math.sin(distance * 3) * run;
      body.rotation.x = -0.02 * run;
    },
  };
}

/** Tyrannosaurus: body and legs are soft tubes, feet are planted by calculation, the neck reaches for a target. */
export function rex(parent) {
  const root = node(parent);
  const P = (x, y, z) => new THREE.Vector3(x, y, z);
  const back = '#2f8f83';
  const dark = '#1c5f63';
  const belly = '#f3dfae';
  const stripes = (k, up) => {
    if (up < -0.5) return belly;
    if (up < -0.3) return '#8fc2a0';
    return Math.sin(k * 62) > 0.35 && up > 0.05 ? dark : back;
  };
  const body = new Tube(root, 90, stripes, 40);
  const legs = [-1, 1].map((s) => ({
    s,
    tube: new Tube(root, 34, (k) => (Math.sin(k * 30) > 0.6 && k < 0.6 ? dark : back), 24),
    toes: node(root),
  }));
  const claw = mat('#fff6e0', { roughness: 0.35 });
  for (const { toes } of legs)
    for (const k of [-1, 0, 1]) {
      const toe = node(toes, k * 0.17, 0, 0);
      toe.rotation.y = k * 0.38;
      mesh(limb(0.13, 0.42), back, toe, [0, 0.12, 0.28]).rotation.x = Math.PI / 2;
      mesh(new THREE.ConeGeometry(0.09, 0.26, 16), claw, toe, [0, 0.1, 0.68]).rotation.x =
        Math.PI / 2;
    }
  const arms = [-1, 1].map((s) => {
    const a = node(root);
    mesh(limb(0.1, 0.28), back, a, [0, -0.16, 0.05]);
    const f = node(a, 0, -0.36, 0.05);
    mesh(limb(0.075, 0.2), back, f, [0, -0.02, 0.14]).rotation.x = Math.PI / 2;
    for (const k of [-1, 1])
      mesh(new THREE.ConeGeometry(0.035, 0.13, 10), claw, f, [k * 0.05, -0.03, 0.34]).rotation.x =
        Math.PI / 2;
    return { a, f, s };
  });

  // Head: skull and jaw are fixed tubes, the jaw turns around its back end.
  const head = node(root);
  const skull = new Tube(
    head,
    40,
    (k, up) => (up < -0.72 ? '#a8323c' : Math.sin(k * 26) > 0.72 && up > 0.45 ? dark : back),
    36,
  );
  skull.shape(
    [
      P(0, 0.12, -0.45),
      P(0, 0.26, 0.05),
      P(0, 0.27, 0.55),
      P(0, 0.2, 1.1),
      P(0, 0.12, 1.62),
      P(0, 0.08, 1.86),
    ],
    [
      [0.42, 0.46],
      [0.62, 0.56],
      [0.56, 0.48],
      [0.45, 0.37],
      [0.4, 0.31],
      [0.12, 0.12],
    ],
  );
  const jaw = node(head, 0, -0.1, 0.05);
  const jawTube = new Tube(
    jaw,
    30,
    (_, up) => (up > 0.45 ? '#a8323c' : up < -0.3 ? belly : back),
    30,
  );
  jawTube.shape(
    [P(0, 0, -0.32), P(0, -0.14, 0.2), P(0, -0.17, 0.8), P(0, -0.12, 1.4), P(0, -0.08, 1.64)],
    [
      [0.38, 0.26],
      [0.5, 0.22],
      [0.42, 0.17],
      [0.34, 0.14],
      [0.1, 0.08],
    ],
  );
  const tongue = new Tube(jaw, 20, () => '#f0788a', 18);
  const tooth = new THREE.ConeGeometry(0.062, 0.25, 12);
  for (const s of [-1, 1])
    for (let k = 0; k < 7; k++) {
      const z = 0.45 + k * 0.2;
      const x = mix(0.5, 0.31, k / 6);
      const up = mesh(tooth, claw, head, [s * x, -0.13 + k * 0.008, z], [1, 1 + 0.35 * rand(k), 1]);
      up.rotation.x = Math.PI;
      if (k < 6) mesh(tooth, claw, jaw, [s * (x - 0.09), 0.0, z + 0.07], [0.8, 0.6, 0.8]);
    }
  for (const x of [-0.17, 0, 0.17])
    mesh(tooth, claw, head, [x, -0.1, 1.74 - Math.abs(x) * 0.35]).rotation.x = Math.PI;
  for (const s of [-1, 1]) {
    mesh(ball, '#143f42', head, [s * 0.16, 0.36, 1.66], [0.055, 0.045, 0.06]);
    const ridge = mesh(ball, dark, head, [s * 0.4, 0.76, 0.42], [0.2, 0.12, 0.34]);
    ridge.rotation.z = s * -0.3;
  }
  const eye = [-1, 1].map((s) => {
    const e = node(head, s * 0.45, 0.56, 0.62);
    e.rotation.y = s * 0.45;
    mesh(
      ball,
      mat('#ffe05a', { roughness: 0.15, emissive: '#ffb300', emissiveIntensity: 0.25 }),
      e,
      [0, 0, 0],
      [0.19, 0.2, 0.15],
    );
    const dot = mesh(
      ball,
      mat('#101014', { roughness: 0.1 }),
      e,
      [0, -0.01, 0.1],
      [0.06, 0.14, 0.07],
    );
    const lid = mesh(
      new THREE.SphereGeometry(0.215, 24, 16, 0, TAU, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: dark, roughness: 0.7, side: THREE.DoubleSide }),
      e,
    );
    return { e, dot, lid, s };
  });

  const stride = 4.8;
  return {
    root,
    head,
    stride,
    /** Point in the mouth in world space. */
    mouth: () => head.localToWorld(P(0, -0.1, 1.0)),
    /**
     * ph: step phase; run 0..1; reach: head goes to `target` (local); open: jaw; down: lies down; gulp: place of a lump 0..1.
     */
    pose(
      ph,
      run,
      {
        reach = 0,
        target = [0, 1.6, 5],
        open = 0.2,
        down = 0,
        gulp = -1,
        tired = 0,
        belly: full = 0,
        tilt = 0,
        roll = 0,
        pant = 0,
      } = {},
    ) {
      const bob = run * 0.16 * Math.cos(ph * 2);
      const y = mix(2.95 + bob, 1.02, down);
      const sway = run * 0.16 * Math.sin(ph);
      const tail = (k) => Math.sin(ph - k * 1.1) * run * 0.55 * k;
      const rest = P(sway * 0.6, mix(4.75 + bob * 0.6, 0.72, down), mix(2.55, 3.7, down));
      const aim = rest.lerp(P(...target), reach);
      const hip = P(sway, y, 0);
      const chest = P(sway * 0.8, mix(y + 0.22, 1.05, down), 1.35);
      body.shape(
        [
          P(tail(1) + 0.9 * down, mix(3.3, 0.22, down), -5.6 + down * 0.6),
          P(tail(0.75) + 0.35 * down, mix(3.12, 0.32, down), -4.1),
          P(tail(0.5), mix(3.05, 0.55, down), -2.8),
          P(tail(0.22) + sway * 0.6, mix(3.0 + bob * 0.5, 0.86, down), -1.4),
          hip,
          chest,
          P(
            mix(chest.x, aim.x, 0.55),
            mix(chest.y, aim.y, 0.62),
            mix(chest.z, aim.z, mix(0.5, 0.55, reach)),
          ),
          P(aim.x, aim.y + 0.06, aim.z),
        ],
        [
          [0.05, 0.05],
          [0.17, 0.18],
          [0.36, 0.4],
          [0.68, 0.76],
          [1.02 + full * 0.12, 1.12],
          [0.98 + full * 0.3, 1.08 + full * 0.12],
          [0.6, 0.66],
          [0.5, 0.52],
        ],
        (k) =>
          0.34 *
            Math.exp(-(((k - mix(0.99, 0.66, clamp(gulp))) / 0.045) ** 2)) *
            (gulp >= 0 ? 1 - smooth(0.85, 1, gulp) : 0) +
          pant * 0.07 * Math.exp(-(((k - 0.7) / 0.12) ** 2)),
      );
      head.position.copy(aim).add(P(0, 0, 0.1));
      head.scale.setScalar(1.32);
      head.rotation.set(
        mix(0.12, 0.05, reach) + tilt - open * 0.22,
        0,
        roll + run * 0.05 * Math.sin(ph),
      );
      jaw.rotation.x = open * 0.95;
      tongue.shape(
        [
          P(0, -0.05, 0),
          P(0, 0.05, 0.5),
          P(0, 0.07 + tired * 0.08, 1.0),
          P(tired * 0.3, 0.03 + tired * 0.02, 1.35 + tired * 0.15),
          P(tired * 0.42, 0.02 - tired * 0.3, 1.45 + tired * 0.35),
        ],
        [
          [0.2, 0.06],
          [0.25, 0.07],
          [0.22, 0.06],
          [0.17, 0.05],
          [0.09, 0.04],
        ],
      );
      for (const { lid, s, dot } of eye) {
        lid.rotation.set(mix(-0.5, 0.75, tired), 0, s * mix(0.42, 0, tired));
        dot.scale.set(0.06 + 0.02 * tired, 0.14, 0.07);
      }
      for (const { s, tube, toes } of legs) {
        const p = (((ph / TAU + (s > 0 ? 0 : 0.5)) % 1) + 1) % 1;
        // 60 % of a step the foot stands and moves back with the ground, then it swings forward.
        const stand = p < 0.6;
        const k = stand ? p / 0.6 : (p - 0.6) / 0.4;
        const z = stand ? mix(1.44, -1.44, k) : mix(-1.44, 1.44, smooth(0, 1, k));
        const lift = stand ? 0 : Math.sin(k * Math.PI) * 1.05;
        const foot = P(
          s * mix(0.72, 1.35, down),
          run * lift,
          mix(s * 0.35, z, run) * (1 - down) + down * 0.9,
        );
        const flat = stand ? run * smooth(0.75, 1, k) * 0.7 : run * mix(0.9, -0.25, k);
        const ankle = P(foot.x, foot.y + 0.62 - down * 0.35, foot.z - 0.52);
        const top = P(sway + s * mix(0.62, 0.8, down), y - 0.12, 0.1);
        const reachLeg = top.distanceTo(ankle);
        const bendOut = Math.sqrt(Math.max(0.05, 1.62 ** 2 - (Math.min(reachLeg, 3.15) / 2) ** 2));
        const knee = top
          .clone()
          .lerp(ankle, 0.48)
          .add(P(s * 0.18 * (1 + down), 0.1, Math.min(bendOut, 1.15)));
        tube.shape(
          [top.clone().add(P(0, 0.35, -0.1)), top, knee, ankle, P(foot.x, foot.y + 0.14, foot.z)],
          [
            [0.45, 0.6],
            [0.6, 0.82],
            [0.4, 0.46],
            [0.2, 0.22],
            [0.24, 0.15],
          ],
        );
        toes.position.set(foot.x, foot.y, foot.z - 0.05);
        toes.rotation.set(flat, s * 0.08, 0);
      }
      for (const { a, f, s } of arms) {
        a.position.set(chest.x + s * 0.82, chest.y - 0.42, chest.z + 0.62);
        a.rotation.set(-0.5 + run * 0.35 * Math.sin(ph * 2 + s), 0, s * 0.35);
        f.rotation.x = run * 0.4 * Math.sin(ph * 2);
      }
    },
  };
}
