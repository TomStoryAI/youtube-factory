// The paper kit of Paper Mishap in Three.js: thick cut sheets with a pale edge, honeycomb balls, Pip, strings, confetti.
// Everything is a function of time, so a film rendered twice is the same film.
import * as THREE from 'three';

export const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a, b, k) => a + (b - a) * k;
export const mod = (x, n) => ((x % n) + n) % n;
export const smooth = (a, b, t) => {
  const k = clamp((t - a) / (b - a));
  return k * k * (3 - 2 * k);
};
/** 0 to 1 with a little overshoot. */
export const pop = (a, b, t) => {
  const k = clamp((t - a) / (b - a)) - 1;
  return 1 + 2.7 * k ** 3 + 1.7 * k ** 2;
};
export const rand = (n) => mod(Math.sin(n * 127.1 + 311.7) * 43758.5453, 1);

/** Value on a smooth way through [[time, value], ...] that never overshoots and does not stop at every key. */
export function flow(list, t) {
  const last = list.length - 1;
  if (t <= list[0][0]) return list[0][1];
  if (t >= list[last][0]) return list[last][1];
  let i = 0;
  while (t > list[i + 1][0]) i++;
  const slope = (n) => (list[n + 1][1] - list[n][1]) / (list[n + 1][0] - list[n][0]);
  const speed = (n) => {
    if (n === 0 || n === last) return 0;
    const [a, b] = [slope(n - 1), slope(n)];
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  };
  const h = list[i + 1][0] - list[i][0];
  const k = (t - list[i][0]) / h;
  const [k2, k3] = [k * k, k ** 3];
  return (
    (2 * k3 - 3 * k2 + 1) * list[i][1] +
    (k3 - 2 * k2 + k) * h * speed(i) +
    (3 * k2 - 2 * k3) * list[i + 1][1] +
    (k3 - k2) * h * speed(i + 1)
  );
}

/** Fibres and grain, the same every time. */
function grain() {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  g.fillStyle = '#808080';
  g.fillRect(0, 0, size, size);
  for (let i = 0; i < 5200; i++) {
    const [x, y, a] = [rand(i) * size, rand(i + 0.3) * size, rand(i + 0.6) * TAU];
    const long = 3 + rand(i + 0.8) * 13;
    g.strokeStyle = rand(i + 0.9) > 0.5 ? 'rgba(255,255,255,.17)' : 'rgba(0,0,0,.15)';
    g.lineWidth = 0.6 + rand(i + 0.1) * 1.4;
    for (const [ox, oy] of [
      [0, 0],
      [size, 0],
      [0, size],
      [-size, 0],
      [0, -size],
    ]) {
      g.beginPath();
      g.moveTo(x + ox, y + oy);
      g.quadraticCurveTo(
        x + ox + Math.cos(a) * long,
        y + oy + Math.sin(a) * long,
        x + ox + Math.cos(a + 0.5) * long * 1.6,
        y + oy + Math.sin(a + 0.5) * long * 1.6,
      );
      g.stroke();
    }
  }
  const texture = new THREE.CanvasTexture(c);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(0.42, 0.42);
  texture.anisotropy = 8;
  return texture;
}
const fibres = grain();

const cache = new Map();
export function paper(color, extra = {}) {
  const id = color + JSON.stringify(extra);
  if (!cache.has(id))
    cache.set(
      id,
      new THREE.MeshStandardMaterial({
        color,
        roughness: 0.94,
        bumpMap: fibres,
        bumpScale: 1.6,
        ...extra,
      }),
    );
  return cache.get(id);
}
const lighter = (color, k) =>
  `#${new THREE.Color(color).lerp(new THREE.Color('#fff4e2'), k).getHexString()}`;

export const node = (parent, x = 0, y = 0, z = 0) => {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent?.add(g);
  return g;
};

/** A cut sheet: coloured face, pale edge, thin round bevel. */
export function sheet(parent, shape, color, o = {}) {
  const { x = 0, y = 0, z = 0, depth = 0.06, edge = 0.45, glow = 0, bevel = 0.012 } = o;
  const g = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 2,
    curveSegments: 40,
  });
  const lit = glow ? { emissive: color, emissiveIntensity: glow } : {};
  const m = new THREE.Mesh(g, [paper(color, lit), paper(lighter(color, edge), lit)]);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  parent?.add(m);
  return m;
}

const closed = (points) => new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
export const around = (radius, steps = 120) =>
  closed(
    Array.from({ length: steps }, (_, i) => {
      const a = (i / steps) * TAU;
      const r = radius(a);
      return Array.isArray(r) ? r : [Math.cos(a) * r, Math.sin(a) * r];
    }),
  );
export const oval = (w, h = w) => around((a) => [Math.cos(a) * w, Math.sin(a) * h], 72);
export const polygon = closed;
/** Rounded outline through a few points. */
export function soft(points, round = 0.5) {
  const curve = new THREE.CatmullRomCurve3(
    points.map(([x, y]) => new THREE.Vector3(x, y, 0)),
    true,
    'catmullrom',
    round,
  );
  return closed(
    curve
      .getPoints(points.length * 10)
      .slice(0, -1)
      .map((p) => [p.x, p.y]),
  );
}
export const bar = (w, h, r = w / 2) => {
  const s = new THREE.Shape();
  s.absarc(w / 2 - r, h - r, r, 0, Math.PI / 2);
  s.absarc(-w / 2 + r, h - r, r, Math.PI / 2, Math.PI);
  s.absarc(-w / 2 + r, r, r, Math.PI, Math.PI * 1.5);
  s.absarc(w / 2 - r, r, r, Math.PI * 1.5, TAU);
  return s;
};
/** Outline around several discs [x, y, r] that all cover the middle, seen from there. */
export const discs = (list) =>
  around((a) => {
    const [dx, dy] = [Math.cos(a), Math.sin(a)];
    let far = 0.05;
    for (const [x, y, r] of list) {
      const along = x * dx + y * dy;
      const rest = r * r - (x * x + y * y - along * along);
      if (rest > 0) far = Math.max(far, along + Math.sqrt(rest));
    }
    return far;
  }, 260);

/** A cloud of three sheets, one behind the other. */
export function cloud(parent, w, seed, colors, thick = 0.12) {
  const g = node(parent);
  colors.forEach((color, k) => {
    const s = 1 - k * 0.2;
    const n = 6;
    const list = [[0, 0, w * 0.2 * s]];
    for (let i = 0; i < n; i++) {
      const u = (i / (n - 1)) * 2 - 1;
      const r = w * (0.1 + 0.075 * rand(seed + i * 3 + k) + 0.07 * (1 - u * u)) * s;
      list.push([u * w * 0.4 * s, w * 0.055 * (1 - u * u) * s, r]);
    }
    sheet(g, discs(list), color, {
      x: (rand(seed + k) - 0.5) * w * 0.1,
      y: -k * w * 0.05,
      z: k * thick * 2.6,
      depth: thick,
    });
  });
  return g;
}

/** Honeycomb paper ball: many half discs around one axis. `teeth` cuts a zigzag into the outline. */
export function honeycomb(parent, { radius = 0.95, colors, fins = 26, teeth = 0, glow = 0 }) {
  const ball = node(parent);
  const points = [];
  const steps = 72;
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI;
    const cut = teeth ? 1 + teeth * (Math.abs((((i / steps) * 9) % 1) - 0.5) * 2 - 0.5) : 1;
    points.push([
      Math.max(0.002, Math.sin(a) * radius * (1 + 0.13 * Math.cos(a)) * cut),
      Math.cos(a) * radius * 1.1 * cut,
    ]);
  }
  const g = new THREE.ShapeGeometry(closed(points));
  const list = [];
  for (let i = 0; i < fins; i++) {
    const color = colors[i % colors.length];
    const m = new THREE.Mesh(
      g,
      paper(color, {
        side: THREE.DoubleSide,
        ...(glow ? { emissive: color, emissiveIntensity: glow } : {}),
      }),
    );
    m.castShadow = true;
    m.receiveShadow = true;
    const fin = node(ball);
    fin.rotation.y = (i / fins) * TAU;
    fin.add(m);
    list.push({ m, a: (i / fins) * TAU });
  }
  const knot = sheet(
    ball,
    polygon([
      [0, 0.12],
      [0.13, -0.1],
      [-0.13, -0.1],
    ]),
    colors[0],
    {
      y: -radius * 1.14,
      z: -0.03,
    },
  );
  return {
    ball,
    knot,
    /** k: 0 whole, then the sheets fly apart. */
    burst(k) {
      knot.visible = k === 0;
      ball.visible = k < 1;
      list.forEach(({ m }, i) => {
        const far = 1 - (1 - k) ** 3;
        m.position.set(far * (1.6 + rand(i) * 2.4), far * (rand(i + 9) - 0.4) * 3 - k * k * 3, 0);
        m.rotation.set(k * 7 * rand(i + 3), 0, k * 9 * (rand(i + 5) - 0.5));
        m.scale.setScalar(1 - k * 0.8);
      });
    },
  };
}

/** Letter or number on a round badge. */
export function badge(parent, text, color, r = 0.36) {
  const g = node(parent);
  sheet(g, oval(r * 1.16), '#fff6e6', { depth: 0.05 });
  sheet(g, oval(r), color, { z: 0.06, depth: 0.05 });
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const p = c.getContext('2d');
  p.font = "900 190px 'Arial Black', Arial, sans-serif";
  p.textAlign = 'center';
  p.textBaseline = 'middle';
  p.fillStyle = '#fff';
  p.fillText(text, 128, 138);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(r * 1.75, r * 1.75),
    new THREE.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.35 }),
  );
  m.position.z = 0.13;
  g.add(m);
  return g;
}

/** A string or ribbon through points; rebuilt for every moment. */
export function string(parent, color, r = 0.022) {
  const m = new THREE.Mesh(new THREE.BufferGeometry(), paper(color));
  m.castShadow = true;
  m.frustumCulled = false;
  parent.add(m);
  return (points) => {
    m.visible = Boolean(points);
    if (!points) return;
    m.geometry.dispose();
    m.geometry = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))),
      24,
      r,
      6,
    );
  };
}

export function ribbon(parent, color, width) {
  const n = 18;
  const g = new THREE.BufferGeometry();
  const position = new THREE.BufferAttribute(new Float32Array(n * 2 * 3), 3);
  g.setAttribute('position', position);
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 4), 2));
  const index = [];
  for (let i = 0; i < n - 1; i++)
    index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  g.setIndex(index);
  const m = new THREE.Mesh(g, paper(color, { side: THREE.DoubleSide }));
  m.castShadow = true;
  m.receiveShadow = true;
  m.frustumCulled = false;
  parent.add(m);
  /** at(k) gives [x, y, z] for k from 0 to 1. */
  return (at) => {
    for (let i = 0; i < n; i++) {
      const k = i / (n - 1);
      const [x, y, z] = at(k);
      const [u, v] = at(k + 0.02);
      const long = Math.hypot(u - x, v - y) || 1;
      const w = (width * (0.75 + 0.45 * k)) / 2;
      const [nx, ny] = [(-(v - y) / long) * w, ((u - x) / long) * w];
      position.setXYZ(i * 2, x + nx, y + ny, z);
      position.setXYZ(i * 2 + 1, x - nx, y - ny, z + 0.03);
    }
    position.needsUpdate = true;
    g.computeVertexNormals();
  };
}

/** Small pieces of paper. bursts: [{ t, at: [x, y, z], n, colors, speed, life }] */
export function confetti(scene, bursts) {
  const total = bursts.reduce((sum, b) => sum + b.n, 0);
  const m = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(0.15, 0.1),
    new THREE.MeshStandardMaterial({ roughness: 0.9, side: THREE.DoubleSide }),
    total,
  );
  m.castShadow = true;
  m.frustumCulled = false;
  scene.add(m);
  let i = 0;
  const color = new THREE.Color();
  const pieces = bursts.flatMap((b) =>
    Array.from({ length: b.n }, (_, k) => {
      m.setColorAt(i, color.set(b.colors[k % b.colors.length]));
      return { b, id: i++ };
    }),
  );
  const o = new THREE.Object3D();
  return (t) => {
    for (const { b, id } of pieces) {
      const age = t - b.t;
      const life = (b.life ?? 1.8) * (0.6 + 0.4 * rand(id));
      const on = age > 0 && age < life;
      const a = rand(id + 0.2) * TAU;
      const far = ((b.speed ?? 3) * (0.3 + rand(id + 0.4)) * (1 - Math.exp(-3 * age))) / 1.6;
      o.position.set(
        b.at[0] + Math.cos(a) * far + 0.12 * Math.sin(age * 5 + id),
        b.at[1] + Math.sin(a) * far - 0.9 * Math.max(0, age) ** 1.7,
        (b.at[2] ?? 0) + 0.5 + rand(id + 0.7) * 1.2,
      );
      o.rotation.set(age * 7 * rand(id + 1), age * 6 * rand(id + 2), a);
      o.scale.setScalar(on ? 1.2 * (1 - smooth(0.7, 1, age / life)) : 0);
      o.updateMatrix();
      m.setMatrixAt(id, o.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  };
}

/** Pip: a paper puppet with a hood. Feet at the origin, about 2.6 high. */
export function pip(parent) {
  const root = node(parent);
  const body = node(root);
  const ORANGE = '#ff7a2f';
  const limb = (color, w, z, end) => {
    const g = node(body, 0, 0, z);
    const m = sheet(g, bar(w, 1, w / 2), color, { depth: 0.07 });
    const tip = node(body, 0, 0, z + 0.05);
    end(tip);
    return ([ax, ay], [bx, by], deep = z) => {
      g.position.set(ax, ay, deep);
      g.rotation.z = Math.atan2(-(bx - ax), by - ay);
      m.scale.y = Math.hypot(bx - ax, by - ay) + w * 0.3;
      tip.position.set(bx, by, deep + 0.05);
    };
  };
  const shoe = (tip) =>
    sheet(
      tip,
      soft([
        [-0.17, 0.1],
        [0.1, 0.1],
        [0.24, -0.02],
        [0.2, -0.12],
        [-0.18, -0.12],
      ]),
      '#5a2b3f',
      { depth: 0.12 },
    );
  const hand = (tip) => sheet(tip, oval(0.13), '#ffe0c2', { depth: 0.08 });
  const legs = [limb('#2f6f9f', 0.21, -0.12, shoe), limb('#3a86bd', 0.21, -0.02, shoe)];
  const back = limb('#e8641f', 0.2, -0.16, hand);
  sheet(
    body,
    soft(
      [
        [-0.34, 1.12],
        [0.34, 1.12],
        [0.5, 0.42],
        [0.3, 0.32],
        [-0.3, 0.32],
        [-0.5, 0.42],
      ],
      0.35,
    ),
    ORANGE,
    { depth: 0.16 },
  );
  sheet(body, bar(0.42, 0.2, 0.09), '#ff9a52', { y: 0.42, z: 0.18, depth: 0.03 });
  for (const y of [0.72, 0.9]) sheet(body, oval(0.045), '#fff0d0', { y, z: 0.18, depth: 0.03 });

  const head = node(body, 0, 1.2, 0.2);
  for (const s of [-1, 1]) {
    const ear = node(head, s * 0.46, 0.92, -0.04);
    ear.rotation.z = -s * 0.32;
    sheet(
      ear,
      soft(
        [
          [-0.25, -0.2],
          [0, 0.42],
          [0.25, -0.2],
        ],
        0.45,
      ),
      ORANGE,
      { depth: 0.09 },
    );
    sheet(
      ear,
      soft(
        [
          [-0.13, -0.12],
          [0, 0.24],
          [0.13, -0.12],
        ],
        0.45,
      ),
      '#ffc2a0',
      { z: 0.1, depth: 0.03 },
    );
  }
  sheet(head, oval(0.8, 0.72), ORANGE, { y: 0.52, depth: 0.16 });
  sheet(head, oval(0.65, 0.57), '#c94d14', { y: 0.47, z: 0.17, depth: 0.03 });
  const face = node(head, 0, 0.46, 0.21);
  sheet(face, oval(0.6, 0.52), '#ffe3c8', { depth: 0.05 });
  sheet(
    face,
    soft(
      [
        [-0.36, 0.36],
        [0, 0.5],
        [0.36, 0.36],
        [0.14, 0.27],
        [0.02, 0.34],
        [-0.13, 0.25],
      ],
      0.4,
    ),
    '#6b3a2a',
    { y: 0.07, z: 0.06, depth: 0.04 },
  );
  const features = node(face, 0, 0, 0.07);
  for (const s of [-1, 1])
    sheet(features, oval(0.105, 0.07), '#ff9c8e', {
      x: s * 0.4,
      y: -0.13,
      depth: 0.015,
      bevel: 0.004,
    });
  const eyes = [-1, 1].map((s) => {
    const eye = node(features, s * 0.22, 0.03);
    sheet(eye, oval(0.155, 0.185), '#ffffff', { depth: 0.02, bevel: 0.004 });
    const dot = node(eye, 0, 0, 0.03);
    const ink = new THREE.MeshStandardMaterial({ color: '#1b1420', roughness: 0.25 });
    const pupil = new THREE.Mesh(new THREE.CircleGeometry(0.1, 32), ink);
    pupil.scale.y = 1.2;
    const shine = new THREE.Mesh(
      new THREE.CircleGeometry(0.036, 20),
      new THREE.MeshBasicMaterial({ color: '#ffffff' }),
    );
    shine.position.set(0.035, 0.05, 0.006);
    dot.add(pupil, shine);
    const brow = sheet(features, bar(0.2, 0.05, 0.025), '#451f16', {
      x: s * 0.23,
      y: 0.25,
      z: 0.06,
      depth: 0.02,
      bevel: 0.004,
    });
    return { eye, dot, brow, s };
  });
  const smile = sheet(
    features,
    soft(
      [
        [-0.13, 0.02],
        [0, -0.01],
        [0.13, 0.02],
        [0.07, -0.09],
        [-0.07, -0.09],
      ],
      0.5,
    ),
    '#7a2432',
    { y: -0.2, depth: 0.012, bevel: 0.004 },
  );
  const scream = sheet(features, oval(0.12, 0.15), '#7a2432', {
    y: -0.27,
    depth: 0.012,
    bevel: 0.004,
  });
  const tongue = sheet(scream, oval(0.07, 0.05), '#ff8a8a', {
    y: -0.07,
    z: 0.02,
    depth: 0.008,
    bevel: 0.003,
  });
  tongue.castShadow = false;
  sheet(body, bar(0.78, 0.24, 0.12), '#27b6a4', { y: 1.02, z: 0.24, depth: 0.12 });
  const front = limb('#ff8a45', 0.2, 0.46, hand);
  return {
    root,
    /** Where the raised hand holds on, seen from the feet. */
    grip: [0.72, 2.55],
    pose({ squash = 0, look = [0, 0], fear = 0, blink = 0, nod = 0, lean = 0, hands, feet }) {
      body.scale.set(1 + squash * 0.5, 1 - squash, 1);
      body.rotation.z = lean;
      head.rotation.z = nod;
      features.position.set(look[0] * 0.07, look[1] * 0.05, 0.07);
      for (const { eye, dot, brow, s } of eyes) {
        eye.scale.set(1 + fear * 0.12, Math.max(0.08, (1 + fear * 0.15) * (1 - blink)), 1);
        dot.position.set(look[0] * 0.052, look[1] * 0.06, 0.03);
        dot.scale.setScalar(1 - fear * 0.35);
        brow.position.y = 0.245 + fear * 0.035;
        brow.rotation.z = s * (0.1 - fear * 0.45);
      }
      smile.visible = fear < 0.45;
      scream.visible = !smile.visible;
      scream.scale.set(0.7 + fear * 0.4, 0.35 + fear * 0.75, 1);
      back([-0.36, 0.98], hands[0]);
      // A raised arm goes behind the hood, so that it never hides the face.
      front([0.36, 0.98], hands[1], hands[1][1] > 1.4 ? 0.02 : 0.46);
      legs[0]([-0.18, 0.4], feet[0]);
      legs[1]([0.18, 0.4], feet[1]);
    },
  };
}
