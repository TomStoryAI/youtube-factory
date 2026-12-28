/** What lies around the table: a kitchen, then a street, a suburb and a city, each much smaller than the last. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { facade, hash, house } from '/domino/city.js';
import { FLOOR } from './model.mjs';

const std = (color, more = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...more });
const mesh = (g, m) => {
  const o = new THREE.Mesh(g, m);
  o.castShadow = o.receiveShadow = true;
  return o;
};
const box = (w, h, d, x = 0, y = 0, z = 0) =>
  new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z);
const pipe = (a, b, h, x = 0, y = 0, z = 0, n = 24) =>
  new THREE.CylinderGeometry(a, b, h, n).translate(x, y + h / 2, z);
const paint = (w, h, draw) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 16;
  return t;
};
function floor(size, map, tileX, tileZ, more) {
  const g = new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2);
  const [p, uv] = [g.attributes.position, g.attributes.uv];
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / tileX, -p.getZ(i) / tileZ);
  const m = new THREE.Mesh(g, std('#fff', { map, ...more }));
  m.receiveShadow = true;
  return m;
}

export function kitchen() {
  const room = new THREE.Group();
  const tiles = paint(1024, 1024, (g) => {
    for (let i = 0; i < 4; i++) {
      const [x, y] = [i % 2, i >> 1];
      g.fillStyle = (x + y) % 2 ? '#3f8f8c' : '#f3ead8';
      g.fillRect(x * 512, y * 512, 512, 512);
      for (let n = 0; n < 700; n++) {
        g.fillStyle = `rgba(${n % 2 ? '255,255,255' : '40,30,20'},.05)`;
        g.beginPath();
        g.arc(
          x * 512 + hash(n, i) * 512,
          y * 512 + hash(i + 7, n) * 512,
          3 + hash(n, 9) * 16,
          0,
          7,
        );
        g.fill();
      }
      g.strokeStyle = '#a99f8c';
      g.lineWidth = 8;
      g.strokeRect(x * 512, y * 512, 512, 512);
    }
  });
  room.add(floor(60, tiles, 1.9, 1.9, { roughness: 0.28 }));
  const wall = mesh(box(60, 30, 0.4, 0, 0, -7.4), std('#f0b67a'));
  const lower = mesh(box(60, 0.3, 0.5, 0, 0, -7.3), std('#fff3df'));
  const cupboard = std('#2f7f86', { roughness: 0.45 });
  const doors = [];
  const knobs = [];
  for (let i = -4; i < 5; i++) {
    doors.push(box(1.9, 2.1, 0.12, i * 2.05, 0.35, -5.1));
    knobs.push(new THREE.SphereGeometry(0.09, 16, 12).translate(i * 2.05 + 0.7, 1.9, -5));
  }
  const counter = mesh(box(24, 0.22, 2.1, 0, 2.7, -6.1), std('#fbf4e6', { roughness: 0.25 }));
  const base = mesh(box(24, 2.7, 1.8, 0, 0, -6.1), std('#276b72'));
  // Sunlight behind the cat's head makes its fur glow.
  const view = paint(256, 256, (g) => {
    const f = g.createLinearGradient(0, 0, 0, 256);
    f.addColorStop(0, '#8fd0ff');
    f.addColorStop(0.3, '#fff0c8');
    f.addColorStop(0.31, '#9ccf6a');
    f.addColorStop(1, '#5a9a3c');
    g.fillStyle = f;
    g.fillRect(0, 0, 256, 256);
  });
  const window = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 4.4).translate(-0.6, 7, -7.15),
    new THREE.MeshBasicMaterial({ map: view, color: new THREE.Color(1.6, 1.6, 1.6) }),
  );
  const frame = mesh(
    mergeGeometries([
      box(4.7, 0.28, 0.3, -0.6, 4.6, -7.05),
      box(4.7, 0.28, 0.3, -0.6, 9.1, -7.05),
      box(0.28, 4.6, 0.3, -2.8, 4.7, -7.05),
      box(0.28, 4.6, 0.3, 1.6, 4.7, -7.05),
      box(0.16, 4.6, 0.2, -0.6, 4.7, -7.05),
    ]),
    std('#fff'),
  );
  const pots = ['#e2452f', '#f3c13a', '#4d9de0', '#7bc950', '#e97bb0'].map((c, i) =>
    mesh(
      pipe(
        0.34 + 0.1 * hash(i, 1),
        0.3,
        0.6 + 0.6 * hash(i, 2),
        [2.4, 3.4, 4.5, -3.6, -4.7][i],
        2.92,
        -6.2,
      ),
      std(c, { roughness: 0.3 }),
    ),
  );
  const fridge = mesh(box(3, 7, 2.2, 6.6, 0, -6), std('#e8463a', { roughness: 0.25 }));
  room.add(
    wall,
    lower,
    mesh(mergeGeometries(doors), cupboard),
    mesh(mergeGeometries(knobs), std('#f3c13a', { metalness: 0.8, roughness: 0.3 })),
    counter,
    base,
    window,
    frame,
    fridge,
    ...pots,
  );
  return room;
}

/** Many copies of one thing with a few calls: every part becomes one instanced mesh. */
function many(thing, places) {
  thing.updateMatrixWorld(true);
  const out = new THREE.Group();
  const m = new THREE.Matrix4();
  thing.traverse((o) => {
    if (!o.isMesh) return;
    const all = new THREE.InstancedMesh(o.geometry, o.material, places.length);
    places.forEach(([x, z, turn = 0, s = 1], i) => {
      m.compose(
        new THREE.Vector3(x, 0, z),
        new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), turn),
        new THREE.Vector3(s, s, s),
      ).multiply(o.matrixWorld);
      all.setMatrixAt(i, m);
    });
    all.castShadow = all.receiveShadow = true;
    all.frustumCulled = false;
    out.add(all);
  });
  return out;
}
function tree(green) {
  const crown = mergeGeometries([
    new THREE.IcosahedronGeometry(1.9, 3).translate(0, 4.2, 0),
    new THREE.IcosahedronGeometry(1.4, 3).translate(1.2, 3.4, 0.4),
    new THREE.IcosahedronGeometry(1.35, 3).translate(-1, 3.2, -0.6),
    new THREE.IcosahedronGeometry(1.2, 3).translate(0.1, 5.5, 0.3),
  ]);
  return new THREE.Group().add(
    mesh(crown, std(green, { roughness: 0.95 })),
    mesh(pipe(0.2, 0.3, 2.6), std('#6a4a34')),
  );
}
const lampPost = () =>
  new THREE.Group().add(
    mesh(mergeGeometries([pipe(0.07, 0.12, 5.6), box(1.3, 0.1, 0.1, 0, 5.6, 0.6)]), std('#26343a')),
    mesh(
      new THREE.SphereGeometry(0.26, 20, 14).translate(0, 5.5, 1),
      std('#fff', { emissive: '#ffe3a8', emissiveIntensity: 1.5 }),
    ),
  );

/** One street of small houses after the other, in metres. */
export function town() {
  const g0 = new THREE.Group();
  const ground = paint(2048, 1366, (g, w, h) => {
    const u = w / 60;
    g.fillStyle = '#6fa648';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26000; i++) {
      g.fillStyle = i % 2 ? 'rgba(150,200,90,.28)' : 'rgba(40,90,30,.22)';
      g.fillRect(hash(i, 1) * w, hash(i, 2) * h, 2 + hash(i, 3) * 5, 2 + hash(i, 4) * 5);
    }
    // One road along, one across, each with pavements.
    const strip = (a, wide, c) => {
      g.fillStyle = c;
      g.fillRect(0, h / 2 - (wide / 2) * u, w, wide * u);
      if (a) g.fillRect(w / 2 - (wide / 2) * u, 0, wide * u, h);
    };
    strip(true, 12.4, '#d9cfbd');
    strip(true, 8, '#4b4c52');
    for (let i = 0; i < 9000; i++) {
      const [x, y] = [hash(i, 5) * w, h / 2 + (hash(i, 6) - 0.5) * 8 * u];
      g.fillStyle = i % 2 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.12)';
      g.fillRect(x, y, 4, 4);
    }
    g.fillStyle = '#fff6df';
    for (let x = 0; x < 60; x += 5)
      if (Math.abs(x + 1.25 - 30) > 5) g.fillRect(x * u, h / 2 - 0.1 * u, 2.5 * u, 0.2 * u);
  });
  const land = floor(1600, ground, 60, 40, { roughness: 0.95 });
  // The road along runs just in front of the table, where things come down.
  land.position.set(30, 0, 26);
  g0.add(land);
  const free = (x, z) => !(z > -8 && z < 90 && Math.abs(x) < 50) && !(Math.abs(x) < 5 && z > -12);
  const homes = [[], [], [], []];
  const trees = [[], []];
  const lamps = [];
  for (let row = -14; row < 5; row++)
    for (let col = -5; col < 6; col++)
      for (let n = 0; n < 3; n++)
        for (const back of [0, 1]) {
          const x = col * 60 + (n - 1) * 15.5;
          const z = row * 40 - 9 - back * 12.5;
          const a = hash(col * 7 + n, row * 3 + back);
          if (free(x, z))
            homes[Math.floor(a * 4)].push([
              x + (a - 0.5) * 2,
              z,
              back ? Math.PI : 0,
              0.92 + 0.12 * a,
            ]);
          for (let k = 0; k < 2; k++) {
            const [tx, tz] = [x + 7.4 + k * 1.2, z + (hash(a, k) - 0.3) * 9];
            if (free(tx, tz) && hash(k + 3, a * 91) > 0.35)
              trees[k].push([tx, tz, a * 6, 0.65 + 0.6 * hash(a, k + 5)]);
          }
          if (!back && n !== 1 && free(x, z + 9)) lamps.push([x, z + 9.4]);
        }
  ['#f4e3bf', '#cfe3e6', '#f2c4ae', '#dfe5c4'].forEach((c, i) => {
    g0.add(many(house(c), homes[i]));
  });
  g0.add(many(tree('#5f9a3a'), trees[0]), many(tree('#8ab23e'), trees[1]), many(lampPost(), lamps));
  return g0;
}

/** A sea of towers, in metres; low where the things fall. */
export function city() {
  const g0 = new THREE.Group();
  const step = 62;
  const streets = paint(1024, 1024, (g) => {
    g.fillStyle = '#55565d';
    g.fillRect(0, 0, 1024, 1024);
    g.fillStyle = '#cfc6b6';
    g.fillRect(110, 110, 804, 804);
    g.fillStyle = '#b9b0a0';
    g.fillRect(140, 140, 744, 744);
    g.fillStyle = '#fff3d6';
    for (let i = 0; i < 14; i++) {
      g.fillRect(i * 80, 0, 38, 7);
      g.fillRect(0, i * 80, 7, 38);
    }
  });
  g0.add(floor(9000, streets, step, step, { roughness: 0.9 }));
  const walls = [
    '#d9c3a0',
    '#c0705a',
    '#d5dade',
    '#86a3bb',
    '#efe2cc',
    '#b08f78',
    '#6f8ba3',
    '#e0a981',
  ];
  const list = [];
  for (let i = -45; i < 45; i++)
    for (let j = -50; j < 9; j++) {
      const [x, z] = [(i + 0.5) * step, (j + 0.5) * step];
      const a = hash(i, j);
      const leg =
        Math.abs(Math.abs(x) - 60) < 45 && (Math.abs(z - 33) < 45 || Math.abs(z + 122) < 45);
      const landing = Math.abs(x - 10) < 130 && z > 45 && z < 215;
      if (leg || landing || a < 0.06) continue;
      const far = Math.min(1, Math.max(0, (-z - 130) / 300));
      const high = z > 20 ? 9 + 22 * a : 16 + 34 * a + far * (30 + 190 * a ** 2.2);
      if (z > 260 && Math.abs(x) < 200) continue;
      list.push([
        x,
        z,
        step * (0.5 + 0.2 * hash(j, i)),
        high,
        step * (0.5 + 0.2 * hash(i + 3, j)),
        a,
      ]);
    }
  const cube = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const blocks = new THREE.InstancedMesh(cube, facade(), list.length);
  const tops = new THREE.InstancedMesh(cube, std('#9a8f84'), list.length);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const c = new THREE.Color();
  list.forEach(([x, z, w, h, d, a], i) => {
    blocks.setMatrixAt(i, m.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(w, h, d)));
    blocks.setColorAt(i, c.set(walls[Math.floor(a * 97) % walls.length]));
    tops.setMatrixAt(
      i,
      m.compose(
        new THREE.Vector3(x + w * 0.1, h, z),
        q,
        new THREE.Vector3(w * 0.45, 3 + h * 0.05, d * 0.5),
      ),
    );
  });
  for (const o of [blocks, tops]) {
    o.castShadow = o.receiveShadow = true;
    o.frustumCulled = false;
    g0.add(o);
  }
  return g0;
}

/** Puts a world around the table: `metre` is how long one of its metres is here. */
export function settle(thing, metre = 1) {
  const g = new THREE.Group();
  thing.scale.setScalar(metre);
  thing.position.y = 0;
  g.add(thing);
  const holder = new THREE.Group();
  holder.position.y = FLOOR;
  holder.add(g);
  return holder;
}
