/** Who lives down there. Everything stands on y = 0 and looks towards +z, if nothing else is said. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { furry } from '/domino/cat.js';
import { hash } from './model.mjs';

export const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const std = (color, more = {}) =>
  new THREE.MeshPhysicalMaterial({ color, roughness: 0.55, ...more });
export const mesh = (g, m) => {
  const o = new THREE.Mesh(g, m);
  o.castShadow = o.receiveShadow = true;
  return o;
};
export const group = (...parts) => new THREE.Group().add(...parts);
export const round = (w, h, d, r, x = 0, y = 0, z = 0) =>
  new RoundedBoxGeometry(w, h, d, 5, r).translate(x, y, z);
export const pipe = (a, b, h, x = 0, y = 0, z = 0, n = 32) =>
  new THREE.CylinderGeometry(a, b, h, n).translate(x, y, z);
export const ball = (r, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) =>
  new THREE.SphereGeometry(r, 36, 26).scale(sx, sy, sz).translate(x, y, z);
export const one = (list) => mergeGeometries(list.map((g) => (g.index ? g.toNonIndexed() : g)));
export const lamp = (color, k = 2.2) =>
  new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k) });
const tint = (c) => () => new THREE.Color(c);
/** Words on a board. */
export function written(
  lines,
  { w = 1024, h = 512, back = '#f4e3c0', ink = '#3a2416', size = 120 },
) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = back;
  g.fillRect(0, 0, w, h);
  g.fillStyle = ink;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  lines.forEach((words, i) => {
    g.font = `900 ${size}px "Arial Black", Arial`;
    const fit = Math.min(1, (w * 0.9) / g.measureText(words).width);
    g.save();
    g.translate(w / 2, (h * (i + 0.5 + 0.25)) / (lines.length + 0.5));
    g.scale(fit, fit);
    g.fillText(words, 0, 0);
    g.restore();
  });
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 16;
  return map;
}
export const board = (lines, wide, high, more = {}) => {
  const m = std('#ffffff', {
    map: written(lines, { h: Math.round((1024 * high) / wide), ...more }),
  });
  const o = group(
    mesh(new THREE.PlaneGeometry(wide, high).translate(0, 0, 0.051), m),
    mesh(round(wide + 0.08, high + 0.08, 0.1, 0.03), std(more.frame ?? '#7a4a26')),
  );
  o.children[0].castShadow = false;
  return o;
};

/** The ball: heavy, red, with three holes, so that one sees it turn. */
export function bowling(r) {
  const m = std('#e0182d', { clearcoat: 1, roughness: 0.12, envMapIntensity: 1.3 });
  const o = mesh(new THREE.SphereGeometry(r, 72, 54), m);
  const dark = std('#1c0508', { roughness: 0.9 });
  for (const [x, y] of [
    [-0.13, 0.12],
    [0.13, 0.12],
    [0, -0.15],
  ]) {
    const way = v(x, y, Math.sqrt(1 - x * x - y * y));
    const hole = new THREE.Mesh(new THREE.CircleGeometry(r * 0.17, 32), dark);
    hole.position.copy(way).multiplyScalar(r * 1.003);
    hole.lookAt(way.multiplyScalar(9));
    o.add(hole);
  }
  const band = new THREE.Mesh(
    new THREE.TorusGeometry(r * 0.985, r * 0.07, 12, 90).rotateY(Math.PI / 2),
    std('#ffffff', { clearcoat: 1, roughness: 0.15 }),
  );
  o.add(band);
  return { o, m };
}

export function mole() {
  const fur = { long: 0.06, dense: 95, layers: 18, root: 0.62 };
  const body = furry(ball(1, 0, 0.62, 0, 0.5, 0.6, 0.44), tint('#5c4a44'), fur);
  const head = new THREE.Group();
  head.position.set(0, 1.28, 0.08);
  head.add(
    furry(ball(1, 0, 0, 0, 0.36, 0.34, 0.36), tint('#5c4a44'), fur),
    furry(ball(1, 0, -0.08, 0.32, 0.17, 0.15, 0.24), tint('#8a7067'), { ...fur, long: 0.03 }),
    mesh(ball(0.085, 0, -0.05, 0.57), std('#ff8fa0', { roughness: 0.3, clearcoat: 0.6 })),
    ...[-1, 1].map((k) =>
      mesh(ball(0.045, k * 0.14, 0.09, 0.335), std('#0c0a0a', { roughness: 0.1 })),
    ),
    mesh(
      one([
        new THREE.TorusGeometry(0.115, 0.016, 10, 36).translate(-0.145, 0.09, 0.4),
        new THREE.TorusGeometry(0.115, 0.016, 10, 36).translate(0.145, 0.09, 0.4),
        pipe(0.012, 0.012, 0.07)
          .rotateZ(Math.PI / 2)
          .translate(0, 0.1, 0.41),
      ]),
      std('#f3c13a', { metalness: 0.9, roughness: 0.25 }),
    ),
  );
  const news = new THREE.Group();
  const map = written(['MOLE NEWS', 'IT IS STILL', 'DARK'], {
    h: 760,
    back: '#f6f1e4',
    ink: '#1d1d20',
    size: 150,
  });
  for (const k of [-1, 1]) {
    const page = mesh(
      new THREE.PlaneGeometry(0.62, 0.78),
      std('#ffffff', { map, side: THREE.DoubleSide, roughness: 0.9 }),
    );
    page.position.set(k * 0.3, 0, 0);
    page.rotation.y = k * 0.22;
    news.add(page, mesh(ball(0.11, k * 0.6, -0.1, 0.03, 1, 0.75, 0.6), std('#ffb3a8')));
  }
  news.position.set(0, 0.78, 0.72);
  news.rotation.x = -0.25;
  const seat = std('#c9402f', { roughness: 0.85 });
  const chair = group(
    mesh(round(1.5, 0.45, 1.2, 0.14, 0, 0.3, 0), seat),
    mesh(round(1.5, 1.75, 0.36, 0.16, 0, 0.98, -0.6), seat),
    mesh(round(0.3, 0.8, 1.2, 0.13, -0.74, 0.55, 0), seat),
    mesh(round(0.3, 0.8, 1.2, 0.13, 0.74, 0.55, 0), seat),
  );
  const who = group(body, head, news);
  who.position.y = 0.32;
  const all = group(chair, who);
  Object.assign(all, { head, news });
  return all;
}
export function floorLamp() {
  return group(
    mesh(one([pipe(0.26, 0.3, 0.06, 0, 0.03), pipe(0.025, 0.025, 2.1, 0, 1.05)]), std('#3a3030')),
    new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.42, 0.45, 40, 1, true).translate(0, 2.2, 0),
      Object.assign(lamp('#ffd38a', 1.7), { side: THREE.DoubleSide }),
    ),
  );
}

export function train() {
  const all = new THREE.Group();
  for (let i = -1; i <= 1; i++) {
    const car = group(
      mesh(
        round(6.4, 2.3, 1.7, 0.22, 0, 1.55, 0),
        std('#e9eef2', { roughness: 0.28, metalness: 0.3 }),
      ),
      mesh(
        round(6.42, 0.42, 1.72, 0.1, 0, 0.88, 0),
        std('#e2352c', { clearcoat: 0.8, roughness: 0.25 }),
      ),
      mesh(round(6.2, 0.3, 1.5, 0.08, 0, 0.4, 0), std('#2b2f36')),
      mesh(
        one(
          [-2.2, -1.5, 1.5, 2.2].map((x) =>
            pipe(0.24, 0.24, 1.5)
              .rotateX(Math.PI / 2)
              .translate(x, 0.24, 0),
          ),
        ),
        std('#17191d'),
      ),
    );
    for (let k = -2; k <= 2; k++) {
      if (k === 0) continue;
      const x = k * 1.2;
      car.add(new THREE.Mesh(round(0.95, 0.85, 0.02, 0.01, x, 1.85, 0.855), lamp('#ffe2a6', 1.25)));
      if (hash(i + 3, k) < 0.25) continue;
      // Passengers look at their phones.
      const c = ['#2f8fff', '#7bc950', '#ff7a3c', '#9a6bff'][Math.floor(hash(i, k + 7) * 4)];
      car.add(
        mesh(
          ball(0.17, x, 1.86, 0.88, 1, 1.1, 0.25),
          std(['#f0c39a', '#8a5a3c', '#ffe0c4'][Math.abs(k + i) % 3]),
        ),
        mesh(ball(0.27, x, 1.5, 0.87, 1, 0.55, 0.2), std(c)),
      );
    }
    car.add(
      mesh(
        round(0.95, 1.75, 0.03, 0.012, 0, 1.55, 0.86),
        std('#c3ccd4', { metalness: 0.4, roughness: 0.3 }),
      ),
    );
    car.position.x = i * 6.6;
    all.add(car);
  }
  return all;
}

/** A skull that is not quite dead. The snout points along +x. */
export function dinosaur() {
  const bone = std('#efe3c6', { roughness: 0.7 });
  const cut = (points, holes = [], depth = 0.62) => {
    const s = new THREE.Shape();
    points.forEach(([x, y], i) => {
      if (i) s.lineTo(x, y);
      else s.moveTo(x, y);
    });
    for (const [x, y, a, b] of holes) {
      const h = new THREE.Path();
      h.absellipse(x, y, a, b, 0, Math.PI * 2, true);
      s.holes.push(h);
    }
    return new THREE.ExtrudeGeometry(s, {
      depth,
      bevelSize: 0.07,
      bevelThickness: 0.09,
      bevelSegments: 5,
      curveSegments: 24,
    }).translate(0, 0, -depth / 2);
  };
  const tooth = (x, y, size, down) =>
    [-0.27, 0.27].map((z) =>
      new THREE.ConeGeometry(size * 0.34, size, 14).rotateX(down ? Math.PI : 0).translate(x, y, z),
    );
  const upper = mesh(
    cut(
      [
        [-0.2, 0],
        [-0.25, 0.75],
        [0.1, 1.12],
        [0.62, 1.1],
        [0.95, 0.86],
        [1.65, 0.78],
        [2.05, 0.5],
        [2.08, 0.08],
        [0.6, 0],
      ],
      [
        [0.36, 0.72, 0.2, 0.22],
        [0.98, 0.45, 0.24, 0.17],
        [1.72, 0.47, 0.11, 0.08],
      ],
    ),
    bone,
  );
  const white = std('#fffaf0', { roughness: 0.3, clearcoat: 0.5 });
  const fangs = mesh(
    one(
      [0.75, 0.98, 1.2, 1.42, 1.64, 1.86].flatMap((x, i) =>
        tooth(x, -0.12, [0.24, 0.32, 0.36, 0.34, 0.3, 0.26][i], true),
      ),
    ),
    white,
  );
  const jaw = new THREE.Group();
  jaw.position.set(-0.05, -0.02, 0);
  jaw.add(
    mesh(
      cut(
        [
          [-0.1, 0.08],
          [0.5, -0.12],
          [1.9, -0.14],
          [1.98, -0.36],
          [1.5, -0.52],
          [0.3, -0.5],
          [-0.18, -0.2],
        ],
        [],
        0.5,
      ),
      bone,
    ),
    mesh(
      one(
        [0.85, 1.08, 1.3, 1.52, 1.74].flatMap((x, i) =>
          tooth(x, 0, [0.2, 0.26, 0.28, 0.26, 0.24][i], false),
        ),
      ),
      white,
    ),
  );
  const eye = group(
    new THREE.Mesh(ball(0.13, 0.36, 0.72, 0.2), lamp('#ffb028', 1.6)),
    mesh(ball(0.055, 0.41, 0.72, 0.31), std('#160a04', { roughness: 0.1 })),
  );
  const skull = group(upper, fangs, jaw, eye);
  const spine = [];
  for (let i = 0; i < 9; i++) {
    const x = -0.45 - i * 0.36;
    const y = 0.5 - 0.55 * Math.sin(i * 0.32) - 0.02 * i * i;
    spine.push(
      ball(0.19, x, y, 0, 0.85, 1, 1),
      new THREE.ConeGeometry(0.09, 0.42, 12).translate(x, y + 0.28, 0),
    );
  }
  const all = group(skull, mesh(one(spine), bone));
  Object.assign(all, { skull, jaw, eye });
  return all;
}

/** A tired drill. */
export function drill(long) {
  const steel = std('#c9d2da', { metalness: 0.85, roughness: 0.28 });
  const yellow = std('#f5b81c', { roughness: 0.4, clearcoat: 0.5 });
  const all = group(
    mesh(
      one([
        pipe(0.15, 0.15, long, 0, long / 2 + 0.75),
        pipe(0.21, 0.21, 0.16, 0, long * 0.5 + 0.75),
        pipe(0.21, 0.21, 0.16, 0, long + 0.4),
      ]),
      steel,
    ),
    mesh(pipe(0.32, 0.36, 0.34, 0, 0.62), yellow),
    ...[0, 1, 2].map((i) =>
      mesh(
        one([
          ball(0.2, 0.15, 0.36, 0),
          ...Array.from({ length: 9 }, (_, k) =>
            new THREE.ConeGeometry(0.04, 0.1, 8).translate(
              0.15 + 0.17 * Math.cos(k * 0.7),
              0.3 + 0.05 * (k % 3),
              0.17 * Math.sin(k * 0.7),
            ),
          ),
        ]).rotateY(i * 2.1),
        std('#6f7a84', { metalness: 0.8, roughness: 0.4 }),
      ),
    ),
  );
  return all;
}
/** A round bird with a long beak. It looks along +x. */
export function kiwi() {
  const fur = { long: 0.09, dense: 70, layers: 20, root: 0.6 };
  const horn = std('#e8c79a', { roughness: 0.4 });
  const head = new THREE.Group();
  head.position.set(0.42, 0.98, 0);
  head.add(
    furry(ball(1, 0, 0, 0, 0.23, 0.22, 0.21), tint('#9a6c44'), { ...fur, long: 0.05 }),
    mesh(
      new THREE.ConeGeometry(0.05, 0.72, 16).rotateZ(-Math.PI / 2 - 0.35).translate(0.5, -0.14, 0),
      horn,
    ),
    ...[-1, 1].map((k) =>
      mesh(ball(0.045, 0.1, 0.07, k * 0.17), std('#0c0a0a', { roughness: 0.08 })),
    ),
  );
  const all = group(
    furry(ball(1, 0, 0.62, 0, 0.52, 0.45, 0.42), tint('#8a5c38'), fur),
    head,
    mesh(
      one(
        [-0.16, 0.16].flatMap((z) => [
          pipe(0.035, 0.035, 0.34, 0.03, 0.17, z),
          round(0.28, 0.05, 0.05, 0.02, 0.12, 0.03, z),
          round(0.2, 0.05, 0.05, 0.02, 0.1, 0.03, z + 0.08),
        ]),
      ),
      horn,
    ),
  );
  all.head = head;
  return all;
}
/** A toothed wheel lying in the picture. */
export function gear(r, teeth, color) {
  const s = new THREE.Shape();
  const n = teeth * 4;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const q = i % 4 < 2 ? r : r * 0.84;
    if (i) s.lineTo(Math.cos(a) * q, Math.sin(a) * q);
    else s.moveTo(q, 0);
  }
  for (let k = 0; k < 5; k++) {
    const h = new THREE.Path();
    const a = (k / 5) * Math.PI * 2;
    h.absarc(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5, r * 0.17, 0, Math.PI * 2, true);
    s.holes.push(h);
  }
  return mesh(
    new THREE.ExtrudeGeometry(s, {
      depth: 0.22,
      bevelSize: 0.03,
      bevelThickness: 0.03,
      bevelSegments: 3,
    }),
    std(color, { metalness: 0.75, roughness: 0.32 }),
  );
}
