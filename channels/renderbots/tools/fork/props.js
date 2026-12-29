/** The forks, the meadow they stand in, and fur that ripples with the sound. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { hash, house, taxi } from '/domino/city.js';
import { FORK, METRE } from './model.mjs';

export const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const COLOURS = [
  '#ff3f7f',
  '#ff7a1c',
  '#ffc414',
  '#5ecb2c',
  '#12c2b0',
  '#1c8cff',
  '#6f4dff',
  '#d63df0',
  '#ffb01e',
];

/** A fork of height 1 in one piece. `bend` moves both tines apart (1 = by one fork height at the tip). */
export function fork(colour) {
  const { stem, bend, wide, thick, deep } = FORK;
  const s = new THREE.Shape();
  const mid = wide - thick / 2;
  const [out, inn] = [mid + thick / 2, mid - thick / 2];
  const N = 26;
  const base = bend + out;
  for (let i = 0; i <= N; i++) {
    const a = Math.PI + (i / N) * Math.PI;
    s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * out, base + Math.sin(a) * out);
  }
  for (let i = 1; i <= N; i++) s.lineTo(out, base + ((1 - base) * i) / N);
  for (let i = 0; i <= N; i++) s.lineTo(inn, 1 - ((1 - base) * i) / N);
  for (let i = 1; i < N; i++) {
    const a = -(i / N) * Math.PI;
    s.lineTo(Math.cos(a) * inn, base + Math.sin(a) * inn);
  }
  for (let i = 0; i <= N; i++) s.lineTo(-inn, base + ((1 - base) * i) / N);
  for (let i = 0; i < N; i++) s.lineTo(-out, 1 - ((1 - base) * i) / N);
  const e = 0.006;
  const u = new THREE.ExtrudeGeometry(s, {
    depth: deep - 2 * e,
    bevelSize: e,
    bevelOffset: -e,
    bevelThickness: e,
    bevelSegments: 4,
    curveSegments: 1,
  }).translate(0, 0, -deep / 2 + e);
  const profile = [
    [0.0001, -0.02],
    [stem, -0.02],
    [stem, 0.2],
    [stem, bend - 0.03],
    [stem * 1.15, bend - 0.008],
    [stem * 1.5, bend + 0.012],
    [0.0001, bend + 0.02],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const g = mergeGeometries([
    u.toNonIndexed(),
    new THREE.LatheGeometry(profile, 72).toNonIndexed(),
  ]);
  const p = g.attributes.position;
  const move = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const k = Math.max(0, (p.getY(i) - base) / (1 - base));
    // The first shape of a bar that is held at one end.
    move[i * 3] = Math.sign(p.getX(i)) * (1.5 * k * k - 0.5 * k ** 3);
  }
  g.morphAttributes.position = [new THREE.BufferAttribute(move, 3)];
  g.morphTargetsRelative = true;
  const m = new THREE.Mesh(
    g,
    new THREE.MeshPhysicalMaterial({
      color: colour,
      metalness: 0.72,
      roughness: 0.24,
      clearcoat: 0.8,
      clearcoatRoughness: 0.12,
      envMapIntensity: 1.25,
    }),
  );
  m.castShadow = m.receiveShadow = true;
  m.frustumCulled = false;
  return m;
}

/** Lets the coat of a finished animal ripple: rings run over it as long and as slow as the tone is low. */
export function ripple(holder) {
  const wave = { value: new THREE.Vector4(0, 6, 0, 0) };
  const hair = { value: 1 };
  // The face keeps shorter hair, or his eyes would drown in it.
  const face = { value: 1 };
  holder.traverse((o) => {
    if (!o.isMesh || !o.material.vertexColors) return;
    const old = o.material.onBeforeCompile;
    const shells = o.isInstancedMesh ? o.count : 0;
    o.material.customProgramCacheKey = () => `ripple ${shells}`;
    o.material.onBeforeCompile = (s) => {
      if (shells) old(s);
      s.uniforms.gWave = wave;
      s.uniforms.gHair = s.uniforms.hairs?.value === 0.052 ? face : hair;
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nuniform vec4 gWave; uniform float gHair;')
        .replace('* hairs * vShell', '* hairs * gHair * vShell')
        .replace(
          '#include <project_vertex>',
          `transformed += normalize(normal) * gWave.x * sin(length(position - vec3(0.,.1,.6)) * gWave.y - gWave.z);
          #include <project_vertex>`,
        );
    };
  });
  return { wave, hair, face };
}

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
/** Grass whose blades are seen close up and whose meadow is seen from far: three sizes of the same noise. */
function meadow() {
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1 });
  m.customProgramCacheKey = () => 'meadow';
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vOn;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvOn = position.xz;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec2 vOn;
        float h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
        float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y); }`,
      )
      .replace(
        '#include <color_fragment>',
        `float px = length(fwidth(vOn));
        float fine = mix(n2(vOn*vec2(9.,3.)), .5, smoothstep(.08,.3,px));
        float mid = mix(n2(vOn*1.1), .5, smoothstep(.4,2.,px));
        float big = n2(vOn*.06)*.6 + n2(vOn*.013)*.4;
        vec3 grass = mix(vec3(.10,.27,.035), vec3(.30,.50,.07), .45*fine+.25*mid+.3*big);
        // Mown in stripes, one metre each.
        grass *= 1. + .10*sign(sin(vOn.x*.1256));
        diffuseColor.rgb = grass;`,
      );
  };
  const o = new THREE.Mesh(new THREE.CircleGeometry(60000, 96).rotateX(-Math.PI / 2), m);
  o.receiveShadow = true;
  return o;
}
/** Real blades where he stands. */
function blades(places, n) {
  const g = new THREE.BufferGeometry();
  const [pos, nor, col, index] = [[], [], [], []];
  const c = new THREE.Color();
  places.forEach(([x0, z0, wide], k) => {
    for (let i = 0; i < n; i++) {
      const a = hash(i, k + 1) * 6.283;
      const r = Math.sqrt(hash(i, k + 31)) * wide;
      const [x, z] = [x0 + Math.cos(a) * r, z0 + Math.sin(a) * r];
      const high =
        (0.16 + 0.26 * hash(i, k + 61)) *
        (0.6 + 0.8 * hash(Math.floor(x * 1.3), Math.floor(z * 1.3)));
      const b = hash(i, k + 91) * 6.283;
      const [dx, dz] = [Math.cos(b) * 0.018, Math.sin(b) * 0.018];
      const [lx, lz] = [(hash(i, k + 7) - 0.5) * 0.24, (hash(i, k + 8) - 0.5) * 0.24];
      const at = pos.length / 3;
      pos.push(
        x - dx,
        0,
        z - dz,
        x + dx,
        0,
        z + dz,
        x + lx * 0.4 - dx * 0.7,
        high * 0.6,
        z + lz * 0.4 - dz * 0.7,
        x + lx * 0.4 + dx * 0.7,
        high * 0.6,
        z + lz * 0.4 + dz * 0.7,
        x + lx,
        high,
        z + lz,
      );
      for (let j = 0; j < 5; j++) nor.push(0, 1, 0);
      c.setRGB(0.12 + 0.2 * hash(i, k + 5), 0.32 + 0.24 * hash(i, k + 6), 0.04);
      for (const l of [0.5, 0.5, 0.95, 0.95, 1.35]) col.push(c.r * l, c.g * l, c.b * l);
      index.push(at, at + 1, at + 2, at + 1, at + 3, at + 2, at + 2, at + 3, at + 4);
    }
  });
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(index);
  const o = new THREE.Mesh(
    g,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }),
  );
  o.receiveShadow = true;
  o.frustumCulled = false;
  return o;
}
const many = (thing, list) => {
  const g = new THREE.Group();
  thing.updateMatrixWorld(true);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  thing.traverse((o) => {
    if (!o.isMesh) return;
    const all = new THREE.InstancedMesh(o.geometry, o.material, list.length);
    list.forEach(([x, z, turn, k], i) => {
      m.compose(v(x, 0, z), q.setFromAxisAngle(v(0, 1, 0), turn), v(k, k, k));
      all.setMatrixAt(i, m.multiply(o.matrixWorld));
    });
    all.castShadow = all.receiveShadow = true;
    all.frustumCulled = false;
    g.add(all);
  });
  return g;
};
function tree(colour) {
  const leaves = [];
  for (let i = 0; i < 26; i++) {
    const [a, b] = [hash(i, 1) * 6.28, hash(i, 2)];
    const r = 1.55 * Math.sqrt(hash(i, 3));
    leaves.push(
      new THREE.IcosahedronGeometry(0.75 + 0.5 * hash(i, 4), 3).translate(
        Math.cos(a) * r,
        3.1 + 2.6 * b,
        Math.sin(a) * r,
      ),
    );
  }
  const crown = mergeGeometries(leaves);
  const p = crown.attributes.position;
  const c = new Float32Array(p.count * 3);
  const [low, high] = [
    new THREE.Color(colour).multiplyScalar(0.55),
    new THREE.Color(colour).multiplyScalar(1.25),
  ];
  for (let i = 0; i < p.count; i++) {
    const k =
      Math.min(1, Math.max(0, (p.getY(i) - 2.4) / 4.4)) * 0.8 + 0.2 * hash(Math.floor(i / 3), 9);
    low
      .clone()
      .lerp(high, k)
      .toArray(c, i * 3);
  }
  crown.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return new THREE.Group().add(
    new THREE.Mesh(
      crown,
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true }),
    ),
    new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.3, 3, 12).translate(0, 1.5, 0),
      new THREE.MeshStandardMaterial({ color: '#7a5233', roughness: 1 }),
    ),
  );
}
function sky() {
  const map = paint(64, 1024, (g) => {
    const f = g.createLinearGradient(0, 0, 0, 1024);
    f.addColorStop(0, '#0f5fd6');
    f.addColorStop(0.34, '#1f7fee');
    f.addColorStop(0.47, '#56acfa');
    f.addColorStop(0.5, '#93d0ff');
    f.addColorStop(1, '#bfe4ff');
    g.fillStyle = f;
    g.fillRect(0, 0, 64, 1024);
  });
  const o = new THREE.Mesh(
    new THREE.SphereGeometry(1, 48, 32),
    new THREE.MeshBasicMaterial({
      map,
      side: THREE.BackSide,
      depthWrite: false,
      color: new THREE.Color().setScalar(0.8),
    }),
  );
  o.renderOrder = -10;
  o.frustumCulled = false;
  return o;
}
function clouds() {
  const map = paint(256, 256, (g) => {
    for (let i = 0; i < 60; i++) {
      const [x, y, r] = [
        128 + (hash(i, 1) - 0.5) * 150,
        138 + (hash(i, 2) - 0.5) * 60,
        18 + 34 * hash(i, 3),
      ];
      const s = g.createRadialGradient(x, y, 0, x, y, r);
      s.addColorStop(0, 'rgba(255,255,255,.34)');
      s.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = s;
      g.fillRect(0, 0, 256, 256);
    }
  });
  const g = new THREE.Group();
  for (let i = 0; i < 26; i++) {
    const s = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map,
        transparent: true,
        depthWrite: false,
        opacity: 0.9,
        color: new THREE.Color().setScalar(0.84),
      }),
    );
    const a = -Math.PI / 2 + (hash(i, 5) - 0.5) * 2.4;
    s.position.set(Math.cos(a) * 9000, 700 + 5200 * hash(i, 6) ** 1.6, Math.sin(a) * 9000);
    const k = 1500 + 2200 * hash(i, 7);
    s.scale.set(k, k * 0.62, 1);
    g.add(s);
  }
  return g;
}

export function world(forks) {
  const g = new THREE.Group();
  const dome = sky();
  g.add(dome, clouds(), meadow());
  g.add(
    blades(
      forks.map((f) => [f.spot[0] + 0.4, f.spot[2] + 0.4, 6.5]),
      9000,
    ),
  );
  const m = METRE;
  // Houses and trees left and right of the row, at their true size.
  const homes = [[], [], []];
  const trees = [[], []];
  for (let i = 0; i < 26; i++) {
    const side = i % 2 ? 1 : -1;
    const z = -21 * m - (i >> 1) * 13 * m;
    homes[i % 3].push([
      side * (13 + 3.5 * hash(i, 2) + (i >> 1) * 1.3) * m,
      z,
      -side * 0.5 * Math.PI * (0.55 + 0.2 * hash(i, 3)),
      m,
    ]);
  }
  for (let i = 0; i < 150; i++) {
    const side = hash(i, 11) > 0.5 ? 1 : -1;
    const z = -(12 + 190 * hash(i, 12) ** 1.4) * m;
    const x = side * (9.5 + 60 * hash(i, 13) + Math.max(0, -z / m - 40) * 0.12) * m;
    trees[i % 2].push([x, z, hash(i, 14) * 6, (0.75 + 0.7 * hash(i, 15)) * m]);
  }
  ['#f6e2b8', '#cfe6ea', '#f3bfa8'].forEach((c, i) => {
    g.add(many(house(c), homes[i]));
  });
  g.add(many(tree('#5fa83a'), trees[0]), many(tree('#8fbf3c'), trees[1]));
  const cab = taxi();
  cab.scale.setScalar(m);
  cab.position.set(4.6 * m, 0, forks[8].centre[2] + 1.5 * m);
  cab.rotation.y = 2.7;
  g.add(cab);
  return { g, dome };
}

export function pebbles(places, each) {
  const stone = new THREE.IcosahedronGeometry(1, 2);
  const p = stone.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = v().fromBufferAttribute(p, i);
    a.multiplyScalar(0.86 + 0.14 * Math.sin(a.x * 5 + a.y * 3 + a.z * 4));
    p.setXYZ(i, a.x, a.y * 0.7, a.z);
  }
  stone.computeVertexNormals();
  const list = places.flatMap(([x, z, n], k) =>
    Array.from({ length: each }, (_, i) => {
      const a = hash(i, k + 3) * 6.283;
      const r = 1.5 + 3.2 * Math.sqrt(hash(i, k + 17));
      return {
        n,
        x: x + Math.cos(a) * r,
        z: z + Math.sin(a) * r,
        s: 0.07 + 0.11 * hash(i, k + 23) ** 2,
        q: hash(i, k + 29),
      };
    }),
  );
  const o = new THREE.InstancedMesh(
    stone,
    new THREE.MeshStandardMaterial({ roughness: 0.85 }),
    list.length,
  );
  const c = new THREE.Color();
  list.forEach((_s, i) => {
    o.setColorAt(i, c.set(['#e8dcc8', '#c9b9a4', '#f3ece0', '#b9a58e'][i % 4]));
  });
  o.castShadow = o.receiveShadow = true;
  o.frustumCulled = false;
  return { o, list };
}
export function seeds(n) {
  const map = paint(128, 128, (g) => {
    g.fillStyle = '#2b2622';
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#f4ead6';
    for (let i = 0; i < 8; i++) g.fillRect(i * 16, 0, 5, 128);
  });
  const o = new THREE.InstancedMesh(
    new THREE.SphereGeometry(1, 24, 18).scale(0.09, 0.2, 0.052),
    new THREE.MeshStandardMaterial({ map, roughness: 0.5 }),
    n,
  );
  o.castShadow = o.receiveShadow = true;
  o.frustumCulled = false;
  return o;
}
