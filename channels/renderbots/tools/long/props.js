/** What she lies beside on her way: garden, people, a bridge over her, the sea. Metres. */
import * as THREE from 'three';
import { hash, taxi } from '/domino/city.js';
import { at, ball, box, cone, group, lathe, mesh, one, pipe, ring, std, TAU } from '/kit/solids.js';
import { smooth, v } from '/kit/studio.js';
import { SECONDS, TIMES, way } from './model.mjs';

const pot = (colour, leaf) => {
  const leaves = [];
  for (let i = 0; i < 15; i++) {
    const a = i * 2.4;
    leaves.push(
      new THREE.SphereGeometry(0.05, 14, 10)
        .scale(0.55, 1.5, 0.3)
        .translate(0, 0.075, 0)
        .rotateX(0.35 + 0.45 * hash(i, 2))
        .rotateY(a)
        .translate(0, 0.16, 0),
    );
  }
  return group(
    mesh(
      lathe([
        [0, 0],
        [0.065, 0],
        [0.09, 0.15],
        [0.1, 0.15],
        [0.1, 0.18],
        [0.085, 0.18],
        [0.08, 0.15],
        [0, 0.14],
      ]),
      std(colour, { roughness: 0.8 }),
    ),
    mesh(one(leaves), std(leaf)),
    ...[0, 1, 2, 3].map((i) =>
      mesh(
        ball(0.026, Math.cos(i * 1.7) * 0.075, 0.31 + 0.03 * hash(i), Math.sin(i * 1.7) * 0.075),
        std(['#ff6f91', '#ffd23c', '#ffffff', '#ff9a4a'][i]),
      ),
    ),
  );
};
const fence = (long) => {
  const bars = [];
  for (let x = 0; x < long; x += 0.16) bars.push(box(0.09, 0.72, 0.03, 0.012, x, 0.36, 0));
  bars.push(
    box(long, 0.06, 0.03, 0.01, long / 2 - 0.08, 0.2, -0.03),
    box(long, 0.06, 0.03, 0.01, long / 2 - 0.08, 0.54, -0.03),
  );
  return mesh(one(bars), std('#fbf6ec', { roughness: 0.7 }));
};
const tree = (s, tint) =>
  group(
    mesh(pipe(0.1 * s, 0.15 * s, 1.5 * s, 0, 0.75 * s, 0), std('#7a5236')),
    mesh(
      one(
        [
          ball(0.75, 0, 1.95, 0),
          ball(0.5, 0.5, 1.6, 0.2),
          ball(0.52, -0.48, 1.7, -0.1),
          ball(0.45, 0.05, 2.5, 0.05),
        ].map((g) => g.scale(s, s, s)),
      ),
      std(tint, { roughness: 0.9 }),
    ),
  );
export function garden(stand, side) {
  stand(pot('#c9653c', '#5d9a3c'), 0.95, -0.62, 0.4);
  stand(pot('#3f8fd0', '#6aa84a'), 1.5, -0.75, 0.4, 1);
  const bowl = group(
    mesh(
      lathe([
        [0, 0],
        [0.12, 0],
        [0.105, 0.055],
        [0.09, 0.055],
        [0.08, 0.02],
        [0, 0.02],
      ]),
      std('#e8405c', { roughness: 0.25, clearcoat: 1 }),
    ),
    mesh(ball(0.078, 0, 0.026, 0, 1, 0.42, 1), std('#8a5530', { roughness: 0.9 })),
  );
  stand(bowl, 0.72, 0.52, 0.3);
  const yarn = group(
    mesh(ball(0.085, 0, 0.085, 0), std('#5cb6ff', { roughness: 0.95 })),
    ...[0, 1, 2, 3, 4].map((i) => {
      const r = mesh(ring(0.085, 0.006), std('#8fd0ff', { roughness: 0.95 }));
      r.position.y = 0.085;
      r.rotation.set(i * 0.7, i * 1.1, i * 0.4);
      return r;
    }),
  );
  stand(yarn, 1.65, 0.62, 0.2);
  stand(fence(7.4), 2.1, -side(5) - 0.7, 2);
  stand(tree(1.1, '#5f9a3e'), 5.4, -side(5) - 2.6, 3);
  stand(tree(1.5, '#79ab45'), 10.5, -side(10) - 3.4, 4);
  stand(tree(1.2, '#e79ab4'), 14.5, -side(14) - 2.2, 4);
  stand(tree(1.7, '#6aa040'), 18.5, -side(18) - 5, 5);
  for (let i = 0; i < 9; i++)
    stand(
      pot(['#c9653c', '#efc25a', '#8fb8d8'][i % 3], '#5d9a3c'),
      3 + i * 1.05,
      side(3 + i) + 0.5 + 0.3 * hash(i),
      0.4,
      i,
    ).scale.setScalar(1 + i * 0.12);
}
/** Small people, who find her wonderful: one strokes, one leans on her, one takes a picture. */
const folk = (shirt, trousers, hair, up = 1) => {
  const skin = std(['#f2c39b', '#a86a42', '#e0a87c'][Math.floor(hash(up, 7) * 3)]);
  const arm = (k) => {
    const o = mesh(new THREE.CapsuleGeometry(0.055, 0.5, 6, 14).translate(0, -0.27, 0), std(shirt));
    o.position.set(k * 0.235, 1.3, 0);
    o.rotation.set(-1.9 * up - 0.3, 0, k * 0.12);
    o.add(at(mesh(ball(0.066), skin), 0, -0.6, 0));
    return o;
  };
  return group(
    mesh(new THREE.CapsuleGeometry(0.2, 0.42, 8, 24).translate(0, 1.08, 0), std(shirt)),
    ...[-1, 1].map((k) =>
      mesh(new THREE.CapsuleGeometry(0.085, 0.6, 6, 16).translate(k * 0.1, 0.4, 0), std(trousers)),
    ),
    ...[-1, 1].map((k) => mesh(ball(0.1, k * 0.1, 0.05, 0.06, 0.9, 0.6, 1.4), std('#3a2a2a'))),
    mesh(ball(0.19, 0, 1.68, 0), skin),
    mesh(ball(0.2, 0, 1.73, -0.03, 1.02, 0.95, 1), std(hair, { roughness: 0.95 })),
    arm(-1),
    arm(1),
  );
};
export function people(stand, side) {
  const all = [
    [20, 1, '#e8505c', '#2f4a7a', '#5a3420', 0.75],
    [22.5, 1, '#3fa7a0', '#e8dcc4', '#2a1a14', 0.8],
    [29, 1, '#ffd23c', '#4a5a8a', '#e0b060', 0.7],
    [37, 1, '#8a6fd8', '#33343f', '#2a1a14', 0.75],
    [52, 1, '#ff8f3f', '#2f4a7a', '#7a4a24', 0.8],
    [55, 1, '#5cb6ff', '#f0e6d2', '#2a1a14', 0.7],
    [70, 1, '#7ed08a', '#4a5a8a', '#5a3420', 0.8],
  ];
  // They stand in front with their backs to us and both hands in her fur.
  all.forEach(([x, , shirt, trousers, hair, up]) => {
    stand(folk(shirt, trousers, hair, up), x, side(x) / 1.25 + 0.42, 2, Math.PI);
  });
}
/** A road goes over her on arches, and nobody finds that strange. */
export function bridge(x, r) {
  const o = new THREE.Group();
  const stone = std('#d9cbb4', { roughness: 0.85 });
  const top = r * 2 + 5;
  const shape = new THREE.Shape();
  const wide = r + 5;
  shape.moveTo(-r * 3.4, 0);
  shape.lineTo(-wide, 0);
  shape.absarc(0, r * 0.9, wide, Math.PI, 0, true);
  shape.lineTo(wide, 0);
  shape.lineTo(r * 3.4, 0);
  shape.lineTo(r * 2.2, top + 3);
  shape.lineTo(-r * 2.2, top + 3);
  const arch = mesh(
    new THREE.ExtrudeGeometry(shape, { depth: 14, bevelEnabled: false, curveSegments: 40 })
      .translate(0, 0, -7)
      .rotateY(Math.PI / 2),
    stone,
  );
  const deck = mesh(one([box(14, 1.2, r * 4.4, 0.3, 0, top + 3, 0)]), std('#4a4a52'));
  o.add(arch, deck);
  for (const k of [-1, 1]) {
    o.add(mesh(box(0.8, 1.6, r * 4.4, 0.2, k * 6.8, top + 4.2, 0), stone));
    const ramp = mesh(box(14, 1.2, r * 4.6, 0.3), std('#4a4a52'));
    ramp.position.set(0, (top + 3) / 2, k * r * 4.1);
    ramp.rotation.x = k * Math.atan2(top + 3, r * 3.9);
    o.add(ramp);
  }
  o.position.x = x;
  const cars = [0, 1, 2, 3, 4].map((i) => {
    const c = taxi();
    c.scale.setScalar(1.5);
    o.add(c);
    return { c, i };
  });
  return {
    o,
    drive(t) {
      for (const { c, i } of cars) {
        const z = ((t * 9 + i * 16) % 80) - 40;
        const dir = i % 2 ? 1 : -1;
        const inside = Math.abs(z) < r * 2.15;
        c.visible = inside;
        c.position.set(dir * 3, top + 3.6, z * dir);
        c.rotation.y = dir > 0 ? -Math.PI / 2 : Math.PI / 2;
      }
    },
  };
}
export function lighthouse() {
  const o = group(
    mesh(ball(9, 0, -3, 0, 1.6, 0.8, 1.2), std('#8d8478', { roughness: 0.95 })),
    ...[0, 1, 2, 3, 4].map((i) =>
      mesh(
        pipe(2.5 - 0.22 * (i + 1), 2.5 - 0.22 * i, 3.6, 0, 5.5 + 3.6 * i, 0),
        std(i % 2 ? '#fffaf0' : '#e2433c'),
      ),
    ),
    mesh(pipe(1.9, 1.9, 0.4, 0, 21.9, 0), std('#33343f')),
    mesh(
      pipe(1.1, 1.1, 2, 0, 23, 0),
      new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffe9a0').multiplyScalar(1.5) }),
    ),
    mesh(cone(1.7, 1.6, 0, 24.8, 0), std('#e2433c')),
  );
  return o;
}
/** The beach and the garden behind her: she is nearly home. */
export function beach(stand, side) {
  const shade = (a, b) => {
    const parts = [];
    for (let i = 0; i < 10; i++)
      parts.push(
        mesh(
          new THREE.ConeGeometry(1.5, 0.62, 6, 1, true, (i / 10) * TAU, TAU / 10 + 0.01).translate(
            0,
            2.2,
            0,
          ),
          std(i % 2 ? a : b, { side: THREE.DoubleSide }),
        ),
      );
    return group(mesh(pipe(0.035, 0.035, 2.5, 0, 1.25, 0), std('#ffffff')), ...parts);
  };
  const castle = () => {
    const sand = std('#e2bd7c', { roughness: 1 });
    return group(
      ...[-1, 1].flatMap((x) =>
        [-1, 1].map((z) =>
          group(
            mesh(pipe(0.2, 0.24, 0.75, x * 0.42, 0.37, z * 0.42), sand),
            mesh(cone(0.25, 0.34, x * 0.42, 0.9, z * 0.42), sand),
          ),
        ),
      ),
      mesh(box(0.8, 0.45, 0.8, 0.04, 0, 0.22, 0), sand),
      mesh(pipe(0.24, 0.28, 1.05, 0, 0.52, 0), sand),
      mesh(cone(0.3, 0.44, 0, 1.25, 0), sand),
      mesh(pipe(0.012, 0.012, 0.4, 0, 1.6, 0), std('#7a5236')),
      mesh(box(0.24, 0.14, 0.012, 0.004, 0.12, 1.72, 0), std('#ff5f6f')),
    );
  };
  const ballOf = () => {
    const o = new THREE.Group();
    ['#ff5f6f', '#ffffff', '#ffd23c', '#ffffff', '#3f8fe0', '#ffffff'].forEach((c, i) => {
      o.add(
        mesh(
          new THREE.SphereGeometry(0.34, 16, 28, (i / 6) * TAU, TAU / 6).translate(0, 0.34, 0),
          std(c, { roughness: 0.3 }),
        ),
      );
    });
    return o;
  };
  stand(shade('#ff6f61', '#fff6e6'), -22, -side(22) - 1.6, 3).scale.setScalar(1.7);
  stand(shade('#3fa7c0', '#fff6e6'), -15.5, -side(15) - 1.1, 3).scale.setScalar(1.35);
  stand(castle(), -19, side(19) + 0.9, 2);
  stand(ballOf(), -14.2, side(14) + 0.7, 1);
  stand(tree(1.3, '#6aa040'), -10.6, -side(10) - 2.4, 4);
  stand(tree(0.9, '#e79ab4'), -6.6, -side(6) - 1.7, 3);
  stand(fence(4.6), -7.2, -side(7) - 0.5, 2);
  for (let i = 0; i < 6; i++)
    stand(
      pot(['#3f8fd0', '#efc25a', '#c9653c'][i % 3], '#5d9a3c'),
      -9 + i * 1.15,
      side(9 - i) + 0.4,
      0.4,
      i,
    ).scale.setScalar(1.6 - i * 0.12);
  stand(pot('#c9653c', '#6aa84a'), -1.75, -0.7, 0.4);
}
export function island(n) {
  const palm = (x, z, s, lean) => {
    const g = new THREE.Group();
    const curve = new THREE.QuadraticBezierCurve3(
      v(0, 0, 0),
      v(lean * 0.2, 4, 0),
      v(lean * 2.2, 7.4, 0),
    );
    g.add(mesh(new THREE.TubeGeometry(curve, 16, 0.26, 10), std('#9a6f46')));
    const leaf = [];
    for (let i = 0; i < 8; i++)
      leaf.push(
        new THREE.SphereGeometry(1, 16, 8)
          .scale(1.9, 0.08, 0.45)
          .translate(1.8, 0, 0)
          .rotateZ(-0.38)
          .rotateY((i / 8) * TAU)
          .translate(lean * 2.2, 7.5, 0),
      );
    g.add(mesh(one(leaf), std('#4f9a3c', { side: THREE.DoubleSide })));
    g.position.set(x, 1.3, z);
    g.scale.setScalar(s);
    return g;
  };
  return group(
    mesh(ball(12, 0, -4.6, 0, 1.3, 0.55, 1), std('#f0dba8', { roughness: 0.95 })),
    mesh(ball(8.5, -1, -2.4, -1, 1.2, 0.5, 0.9), std('#79ab45', { roughness: 0.95 })),
    palm(-3, 0, 1, 1),
    palm(3, -2, 1.25, -1),
    n > 1 && palm(6, 2, 0.8, 1),
    n > 2 && mesh(cone(7, 11, -2, 5, -4), std('#8a7a68', { roughness: 0.95 })),
    n > 2 && mesh(cone(2.6, 4, -2, 8.7, -4), std('#ffffff')),
  );
}
export function boats(stand, side) {
  const sail = (tint) => {
    const cloth = new THREE.Shape();
    cloth.moveTo(0, 0);
    cloth.quadraticCurveTo(2.6, 1.2, 0, 6.4);
    const hull = new THREE.SphereGeometry(1, 28, 16, 0, TAU, Math.PI / 2, Math.PI / 2).scale(
      3.4,
      1.3,
      1.25,
    );
    return group(
      mesh(hull.translate(0, 0.9, 0), std('#ffffff', { roughness: 0.3, side: THREE.DoubleSide })),
      mesh(pipe(1, 1, 0.12, 0, 0.9, 0).scale(3.35, 1, 1.22), std('#b98452')),
      mesh(pipe(0.07, 0.09, 7.4, 0, 4.4, 0), std('#7a5236')),
      at(
        mesh(new THREE.ShapeGeometry(cloth, 20), std(tint, { side: THREE.DoubleSide })),
        0.12,
        1.5,
        0,
      ),
      at(
        mesh(
          new THREE.ShapeGeometry(cloth, 20).scale(-0.7, 0.8, 1),
          std('#ffffff', { side: THREE.DoubleSide }),
        ),
        -0.12,
        1.5,
        0,
      ),
    );
  };
  [
    [-46, 1, '#ff6f61', 1],
    [-78, 1, '#ffd23c', 1.3],
    [-100, -1, '#5cb6ff', 1.5],
    [-150, -1, '#ff9ac4', 2],
    [-260, 1, '#7ed08a', 3.2],
    [-420, -1, '#ff6f61', 6],
    [-560, 1, '#ffffff', 7],
    [-1500, -1, '#ffd23c', 22],
  ].forEach(([x, k, tint, big], i) => {
    const o = stand(
      sail(tint),
      x,
      k * (side(x) + 5 * big),
      9 * big,
      0.4 * (hash(i) - 0.5) + (i % 2) * Math.PI,
    );
    o.scale.setScalar(big);
  });
}
/** Birds that sit on her back and fly up when we come by. */
export function flock(world) {
  const wing = new THREE.BufferGeometry().setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      [0, 0, 0.35, 0, 0, -0.35, 1, 0, -0.1, 0, 0, 0.35, -1, 0, -0.1, 0, 0, -0.35],
      3,
    ),
  );
  const m = new THREE.InstancedMesh(
    wing,
    new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide }),
    60,
  );
  m.frustumCulled = false;
  world.add(m);
  const q = new THREE.Matrix4();
  return (t) => {
    m.visible = t < TIMES.space;
    const x = way(t);
    for (let i = 0; i < 60; i++) {
      const home = [9, 48, 260][i % 3] * (1 + 0.35 * hash(i, 1));
      const s = home * 0.022;
      const u = Math.max(0, Math.log((x + 2) / (home * 0.75))) * 1.5;
      const flap = Math.sin(t * (24 + 6 * hash(i, 6)) + i * 2) * Math.min(1, u * 9);
      q.compose(
        v(
          home - u * home * 0.25 * hash(i, 4),
          (home + 2) * 0.2 + s * 0.3 + u * home * (0.35 + 0.4 * hash(i, 7)),
          (hash(i, 3) - 0.5) * home * 0.12 + u * home * 0.3 * (hash(i, 5) - 0.5),
        ),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(0.3 * flap, hash(i, 5) * 6, 0)),
        v(s * 1.2, s * (0.6 + 2.2 * Math.abs(flap)), s * 1.2),
      );
      m.setMatrixAt(i, q);
    }
    m.instanceMatrix.needsUpdate = true;
  };
}
/** Soft clouds before the lens, on the way up and on the way down. */
export function clouds(scene) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  for (let i = 0; i < 26; i++) {
    const [x, y, r] = [
      64 + (hash(i, 1) - 0.5) * 56,
      64 + (hash(i, 2) - 0.5) * 56,
      14 + hash(i, 3) * 20,
    ];
    const s = g.createRadialGradient(x, y, 0, x, y, r);
    s.addColorStop(0, 'rgba(255,255,255,.26)');
    s.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = s;
    g.fillRect(0, 0, 128, 128);
  }
  const map = new THREE.CanvasTexture(c);
  const all = [];
  for (let i = 0; i < 26; i++) {
    const s = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        rotation: hash(i, 9) * 6,
      }),
    );
    s.renderOrder = 20;
    scene.add(s);
    all.push(s);
  }
  const eye = v();
  return Object.assign(
    (t) => {
      const u = Math.max(
        smooth(TIMES.up + 0.1, TIMES.space, t) * (t < TIMES.space ? 1 : 0),
        t > TIMES.land - 0.35 ? 1 - smooth(TIMES.land - 0.35, TIMES.land + 0.5, t) : 0,
      );
      const up = t < TIMES.space;
      all.forEach((s, i) => {
        s.visible = u > 0.01 && u < 1 && t < SECONDS;
        const k = (hash(i, 1) + (up ? u : 1 - u) * 1.4) % 1;
        s.position.set(
          eye.x + 0.7 + (hash(i, 2) - 0.5) * 7,
          eye.y - 2.8 + hash(i, 3) * 4.6,
          eye.z - 3.6 + k * 2.6,
        );
        s.scale.set(3.4 + 2 * hash(i, 4), 2 + hash(i, 5), 1);
        s.material.opacity = u * 0.9;
      });
    },
    { eye },
  );
}
