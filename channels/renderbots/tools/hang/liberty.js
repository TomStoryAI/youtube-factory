/** The Statue of Liberty, put together from simple shapes; one unit is a hundred metres, she looks along +z. Also dust and a pigeon. */
import * as THREE from 'three';
import { at, ball, box, cone, group, mesh, one, pipe, ring, std } from '/kit/solids.js';
import { clamp, hash, smooth, v } from '/kit/studio.js';
import { BASE } from './model.mjs';

const copper = (color, more = {}) => std(color, { roughness: 0.62, sheen: 0.3, ...more });
/** A star with eleven points, as thick as a wall. */
function star(r, h, deep = 0.66) {
  const s = new THREE.Shape();
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2 + 0.14;
    const far = i % 2 ? r * deep : r;
    s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * far, Math.sin(a) * far);
  }
  s.closePath();
  return new THREE.ExtrudeGeometry(s, {
    depth: h - 0.008,
    bevelEnabled: true,
    bevelSize: 0.005,
    bevelThickness: 0.004,
    bevelSegments: 2,
  })
    .rotateX(-Math.PI / 2)
    .translate(0, 0.004, 0);
}
/** A block that gets narrower upwards. */
const taper = (low, high, h, y) => {
  const g = new THREE.CylinderGeometry(high * Math.SQRT1_2, low * Math.SQRT1_2, h, 4, 1);
  g.rotateY(Math.PI / 4).translate(0, y + h / 2, 0);
  const flat = g.toNonIndexed();
  flat.computeVertexNormals();
  return flat;
};
/** Cloth in folds: rings of points whose radius swings round her. */
function robe() {
  const [rows, around] = [60, 160];
  const shape = [
    [0, 0.098],
    [0.05, 0.094],
    [0.16, 0.083],
    [0.25, 0.078],
    [0.31, 0.077],
    [0.345, 0.07],
    [0.37, 0.045],
    [0.385, 0.026],
  ];
  const wide = (y) => {
    let i = 0;
    while (i < shape.length - 2 && y > shape[i + 1][0]) i++;
    const [[a, x], [b, z]] = [shape[i], shape[i + 1]];
    return x + (z - x) * smooth(a, b, y);
  };
  const g = new THREE.CylinderGeometry(1, 1, 1, around, rows);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [x, z] = [p.getX(i), p.getZ(i)];
    if (Math.hypot(x, z) < 0.5) {
      p.setXYZ(i, 0, p.getY(i) > 0 ? 0.385 : 0, 0);
      continue;
    }
    const y = (p.getY(i) + 0.5) * 0.385;
    const a = Math.atan2(z, x);
    const low = 1 - smooth(0.2, 0.33, y);
    const fold =
      0.0065 * low * Math.sin(a * 13 + 0.7 * Math.sin(a * 3)) +
      0.004 * (1 - low * 0.6) * Math.sin(a * 5 + y * 62) * (1 - smooth(0.33, 0.37, y));
    const r = wide(y) + fold;
    p.setXYZ(i, Math.cos(a) * r, y, Math.sin(a) * r * 0.86);
  }
  g.computeVertexNormals();
  return g;
}
const between = (a, b, r1, r2) => {
  const [p, q] = [v(...a), v(...b)];
  const way = q.clone().sub(p);
  return new THREE.CylinderGeometry(r2, r1, way.length(), 24)
    .applyQuaternion(new THREE.Quaternion().setFromUnitVectors(v(0, 1, 0), way.normalize()))
    .translate(...p.add(q).multiplyScalar(0.5).toArray());
};

export function liberty() {
  const green = copper('#7fc4a6');
  const deep = copper('#4f9a80');
  const stone = std('#d9c6a2', { roughness: 0.9 });
  const dark = std('#b39c76', { roughness: 0.9 });
  const fort = group(
    mesh(star(0.25, 0.032), dark),
    at(mesh(star(0.2, BASE.y - 0.03), stone), 0, 0.03, 0),
  );

  // What falls over: the block she stands on, and she.
  const w = BASE.half * 2;
  const block = group(
    mesh(
      one([box(w, 0.03, w, 0.004, 0, 0.015, 0), box(w * 0.9, 0.02, w * 0.9, 0.004, 0, 0.04, 0)]),
      stone,
    ),
    mesh(taper(w * 0.82, w * 0.66, 0.2, 0.05), stone),
    mesh(box(w * 0.86, 0.022, w * 0.86, 0.004, 0, 0.255, 0), stone),
    mesh(box(w * 0.74, 0.02, w * 0.74, 0.004, 0, 0.275, 0), dark),
  );
  for (const [x, z] of [
    [0, 1],
    [1, 0],
    [0, -1],
    [-1, 0],
  ])
    for (const k of [-1, 0, 1]) {
      const hole = mesh(box(0.026, 0.085, 0.01, 0.003), dark);
      hole.position.set(x * w * 0.37 + z * k * 0.05, 0.16, z * w * 0.37 + x * k * 0.05);
      hole.rotation.set(-z * 0.062, x * (Math.PI / 2), 0);
      block.add(hole);
    }

  const lady = new THREE.Group();
  lady.position.y = 0.285;
  lady.add(mesh(robe(), green));
  // The sash from her left shoulder across to the right hip.
  for (const k of [0, 1, 2, 3]) {
    const fold = mesh(new THREE.TorusGeometry(0.081 - 0.001 * k, 0.0062, 10, 60), green);
    fold.scale.set(1, 1, 1);
    fold.rotation.set(Math.PI / 2, 0.62, 0, 'ZXY');
    fold.position.y = 0.205 + 0.021 * k;
    fold.scale.y = 0.9;
    lady.add(fold);
  }
  // Head: calm face, hair in a bun, the crown with seven rays.
  const head = new THREE.Group();
  head.position.set(0, 0.425, 0.004);
  head.add(
    mesh(
      one([
        ball(0.041, 0, 0, 0, 0.88, 1.12, 0.95),
        pipe(0.019, 0.024, 0.045, 0, -0.045, -0.002),
        cone(0.0065, 0.022, 0, -0.002, 0.041),
        ball(0.0075, 0, -0.0215, 0.0345, 1.35, 0.42, 0.7),
        ball(0.0075, 0, -0.0265, 0.0335, 1.0, 0.45, 0.7),
      ]),
      green,
    ),
    mesh(
      one([
        ball(0.044, 0, 0.008, -0.009, 0.96, 1.05, 0.92),
        ball(0.02, 0, -0.008, -0.05),
        ball(0.014, -0.036, -0.01, 0.004, 0.7, 1.7, 1),
        ball(0.014, 0.036, -0.01, 0.004, 0.7, 1.7, 1),
      ]),
      deep,
    ),
  );
  const eyes = [-1, 1].map((k) => {
    const eye = new THREE.Group();
    const pupil = mesh(ball(0.0036, 0, 0, 0.0029, 1, 1, 0.5), std('#173a30', { roughness: 0.3 }));
    eye.position.set(k * 0.0145, 0.0035, 0.0345);
    eye.add(mesh(ball(0.0068, 0, 0, 0, 1.1, 1, 0.5), std('#eafff4', { roughness: 0.3 })), pupil);
    const brow = mesh(box(0.016, 0.0036, 0.005, 0.0015), deep);
    brow.position.set(k * 0.0145, 0.0155, 0.037);
    brow.rotation.z = -k * 0.12;
    head.add(eye, brow);
    return { eye, brow, pupil };
  });
  head.add(mesh(ring(0.0435, 0.0068, 0, 0.022, 0), green));
  for (let i = 0; i < 7; i++) {
    const a = ((i - 3) / 3) * 1.36;
    const ray = mesh(cone(0.0066, 0.068, 0, 0.034, 0), green);
    ray.position.set(Math.sin(a) * 0.043, 0.026 + Math.cos(a) * 0.014, 0.012);
    ray.rotation.z = -a * 0.98;
    head.add(ray);
  }
  lady.add(head);
  // Her right arm with the torch; the left one holds the tablet.
  const [s1, e1, h1] = [
    [-0.058, 0.335, 0],
    [-0.092, 0.41, 0.006],
    [-0.1, 0.525, 0.012],
  ];
  lady.add(
    mesh(
      one([
        between(s1, e1, 0.031, 0.026),
        ball(0.0265, ...e1),
        between(e1, h1, 0.025, 0.014),
        ball(0.0175, ...h1),
      ]),
      green,
    ),
  );
  const torch = group(
    mesh(
      one([
        cone(0.016, 0.055, 0, 0, 0).rotateX(Math.PI).translate(0, 0.02, 0),
        pipe(0.021, 0.012, 0.014, 0, 0.044, 0),
        ring(0.024, 0.0042, 0, 0.053, 0),
      ]),
      deep,
    ),
  );
  torch.position.set(...h1);
  const gold = new THREE.MeshPhysicalMaterial({
    color: '#ffa51e',
    emissive: '#ff6a00',
    emissiveIntensity: 0.8,
    roughness: 0.35,
  });
  const flame = mesh(
    new THREE.LatheGeometry(
      [
        [0.0001, 0],
        [0.014, 0.004],
        [0.0215, 0.018],
        [0.019, 0.034],
        [0.0105, 0.05],
        [0.0042, 0.064],
        [0.0001, 0.074],
      ].map(([x, y]) => new THREE.Vector2(x, y)),
      32,
    ),
    gold,
  );
  flame.position.y = 0.053;
  torch.add(flame);
  lady.add(torch);
  const [s2, e2, h2] = [
    [0.062, 0.33, 0],
    [0.096, 0.245, 0.018],
    [0.062, 0.215, 0.075],
  ];
  lady.add(
    mesh(
      one([
        between(s2, e2, 0.031, 0.025),
        ball(0.026, ...e2),
        between(e2, h2, 0.024, 0.015),
        ball(0.0165, ...h2),
      ]),
      green,
    ),
  );
  const tablet = mesh(box(0.062, 0.1, 0.014, 0.003), deep);
  tablet.position.set(0.068, 0.262, 0.078);
  tablet.rotation.set(-0.16, 0.42, -0.14);
  lady.add(tablet);
  block.add(lady);
  /** Two places for a pigeon: in her crown, and, when she lies, on the end of her base. */
  const crown = new THREE.Object3D();
  crown.position.set(0, 0.048, -0.022);
  head.add(crown);
  const end = new THREE.Object3D();
  end.position.set(BASE.half, 0.035, 0.02);
  block.add(end);

  // It turns about one of its lower edges.
  const edge = new THREE.Group();
  edge.add(block);
  const all = group(fort, edge);
  return {
    all,
    falls: edge,
    crown,
    end,
    /** lean: how far she leans, to the left if positive. alarm: 0 calm, 1 eyes wide open. up: her eyes look up. t lets the flame burn. */
    pose({ lean, alarm, up = 0, dip = 0, t }) {
      const side = lean > 0 ? -1 : 1;
      edge.position.set(side * BASE.half, BASE.y, 0);
      all.position.y = -dip;
      block.position.x = -side * BASE.half;
      edge.rotation.z = lean;
      // Fire goes up, whatever she does.
      flame.rotation.z = -lean * 0.86 + 0.12 * Math.sin(t * 11);
      flame.scale.set(1, 1 + 0.16 * Math.sin(t * 17) + 0.07 * Math.sin(t * 29), 1);
      for (const [i, { eye, brow, pupil }] of eyes.entries()) {
        pupil.position.y = 0.0042 * up;
        eye.scale.set(1 + 0.25 * alarm, 0.55 + 0.85 * alarm, 1);
        brow.position.y = 0.0135 + 0.0065 * alarm + 0.002 * up;
        brow.rotation.z = (i ? -1 : 1) * (0.12 - 0.35 * alarm);
      }
    },
  };
}

/** Soft dust: round clouds that rise, spread and get thin. Each puff: { at, from, size, way, long }, long: how many seconds one sees it. */
export function dust(puffs) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4;
    const far = 30 * Math.sqrt(hash(i, 3));
    const [x, y, r] = [64 + Math.cos(a) * far, 64 + Math.sin(a) * far, 16 + 16 * hash(i, 5)];
    const soft = g.createRadialGradient(x, y, 0, x, y, r);
    soft.addColorStop(0, 'rgba(255,255,255,.34)');
    soft.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = soft;
    g.fillRect(0, 0, 128, 128);
  }
  const map = new THREE.CanvasTexture(c);
  const all = new THREE.Group();
  const list = puffs.map((p, i) => {
    const o = new THREE.Sprite(
      new THREE.SpriteMaterial({ map, color: '#f4e6cf', transparent: true, depthWrite: false }),
    );
    o.material.rotation = i * 1.7;
    all.add(o);
    return { ...p, o };
  });
  return {
    all,
    pose(t) {
      for (const { o, at: p, from, size, way, long = 2.2 } of list) {
        const d = (t - from) / long;
        o.visible = d > 0 && d < 1;
        if (!o.visible) continue;
        const k = 1 - (1 - d) ** 3;
        o.position.set(p[0] + way[0] * k, size * 0.35 + way[1] * k, p[2] + way[2] * k);
        o.scale.setScalar(size * (0.35 + 0.9 * k));
        o.material.opacity = 0.85 * clamp(d * 9) * (1 - d) ** 1.4;
      }
    },
  };
}

/** A pigeon as high as 1, looking along +x; it stands on y = 0. */
export function pigeon() {
  const grey = std('#8f9bb0', { roughness: 0.85 });
  const light = std('#c9d1de', { roughness: 0.85 });
  const neck = std('#4f8f86', { roughness: 0.4, sheen: 1 });
  const pink = std('#f08a78');
  const body = mesh(ball(0.3, 0, 0.42, 0, 1.35, 0.95, 0.9).rotateZ(0.22), light);
  const head = group(
    mesh(ball(0.15, 0, 0, 0), grey),
    mesh(cone(0.045, 0.14, 0, 0.2, 0).rotateZ(-Math.PI / 2), pink),
  );
  for (const k of [-1, 1])
    head.add(
      mesh(ball(0.036, 0.08, 0.04, k * 0.12), std('#ff9a2e')),
      mesh(ball(0.021, 0.092, 0.044, k * 0.143), std('#151515')),
    );
  head.position.set(0.3, 0.86, 0);
  const wings = [-1, 1].map((k) => {
    const wing = new THREE.Group();
    wing.position.set(0.05, 0.56, k * 0.2);
    wing.add(mesh(ball(0.3, -0.1, 0, k * 0.26, 0.85, 0.16, 1), grey));
    return wing;
  });
  const all = group(
    body,
    mesh(between([0.2, 0.55, 0], [0.3, 0.84, 0], 0.17, 0.12), neck),
    mesh(box(0.34, 0.05, 0.2, 0.02, -0.46, 0.34, 0), grey),
    ...[-1, 1].map((k) =>
      mesh(between([0, 0.2, k * 0.09], [0.03, 0, k * 0.1], 0.024, 0.024), pink),
    ),
    head,
    ...wings,
  );
  return {
    all,
    /** flap: 0 wings on its back, then how far they go up (-1..1). look: turn of the head. */
    pose({ flies, flap, look = 0, nod = 0 }) {
      for (const [i, w] of wings.entries()) {
        const k = i ? 1 : -1;
        w.rotation.x = flies ? -k * flap : k * 1.25;
        w.scale.z = flies ? 1.5 : 0.75;
      }
      head.rotation.set(0, look, nod);
    },
  };
}
