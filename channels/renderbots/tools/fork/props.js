/** The forks, the meadow they stand in, and fur that ripples with the sound. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { hash, house, taxi } from '/domino/city.js';
import { hash as chance, FORK, METRE, PATTERNS, settle, THINGS } from './model.mjs';

export const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const COLOURS = ['#ff7f9c', '#ffb45c', '#7ed08a', '#5cb6ff', '#9a86ff'];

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
      // Nothing grows through what stands there.
      if (THINGS.some((o) => Math.hypot(x - o.at[0], z - o.at[2]) < o.r + 0.12)) continue;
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
      forks.map((f) => [f.spot[0] - 0.4, f.spot[2] + 1.6, 7.5]),
      13000,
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
  cab.position.set(4.6 * m, 0, forks[4].centre[2] - 5 * m);
  cab.rotation.y = 2.7;
  g.add(cab);
  return { g, dome };
}

/** A slice of a tree: everything that shall be looked at stands on one. */
const HIGH = 0.42;
function slab(r) {
  const top = paint(512, 512, (g) => {
    g.fillStyle = '#e7c493';
    g.fillRect(0, 0, 512, 512);
    for (let i = 1; i < 17; i++) {
      g.strokeStyle = `rgba(150,98,50,${0.2 + 0.25 * hash(i, 3)})`;
      g.lineWidth = 2 + 4 * hash(i, 5);
      g.beginPath();
      for (let j = 0; j <= 80; j++) {
        const a = (j / 80) * 6.2832;
        const w = i * 15 + 4 * Math.sin(a * 3 + i * 0.3) + 3 * Math.sin(a * 5);
        g[j ? 'lineTo' : 'moveTo'](256 + Math.cos(a) * w, 256 + Math.sin(a) * w);
      }
      g.stroke();
    }
  });
  const bark = new THREE.MeshStandardMaterial({ color: '#8a5a34', roughness: 0.95 });
  const side = new THREE.CylinderGeometry(r, r * 1.03, HIGH, 96, 4, true);
  const p = side.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i));
    const k =
      Math.abs(p.getY(i)) > HIGH * 0.45
        ? 1
        : 1 + 0.012 * Math.sin(a * 37) + 0.01 * Math.sin(a * 61);
    p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k);
  }
  side.computeVertexNormals();
  const g = new THREE.Group();
  const lid = new THREE.Mesh(
    new THREE.CircleGeometry(r, 96).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ map: top, roughness: 0.75 }),
  );
  lid.position.y = HIGH / 2;
  g.add(new THREE.Mesh(side, bark), lid);
  g.position.y = HIGH / 2;
  return g;
}
const shadows = (g) => {
  g.traverse((o) => {
    if (o.isMesh) o.castShadow = o.receiveShadow = true;
  });
  return g;
};
const lathe = (list, n = 128) =>
  new THREE.LatheGeometry(
    list.map(([x, y]) => new THREE.Vector2(x, y)),
    n,
  );

/** A bowl of water that answers the tone: rings that run outwards, and the standing star of a singing bowl. */
export function water() {
  const g = new THREE.Group();
  g.add(slab(THINGS[0].r));
  const glaze = new THREE.MeshPhysicalMaterial({
    color: '#fff3e2',
    roughness: 0.3,
    clearcoat: 0.8,
    clearcoatRoughness: 0.1,
    side: THREE.DoubleSide,
  });
  const bowl = new THREE.Mesh(
    lathe([
      [0.001, 0.02],
      [0.62, 0.02],
      [0.95, 0.12],
      [1.2, 0.34],
      [1.31, 0.6],
      [1.33, 0.64],
      [1.3, 0.665],
      [1.255, 0.64],
      [1.23, 0.5],
      [1.1, 0.3],
    ]),
    glaze,
  );
  bowl.position.y = HIGH;
  const R = 1.245;
  const [rings, round] = [110, 200];
  const surface = new THREE.RingGeometry(0.0001, R, round, rings).rotateX(-Math.PI / 2);
  const wave = { value: new THREE.Vector4(0, 0, 0, 0) };
  const look = new THREE.MeshPhysicalMaterial({
    color: '#1593b8',
    roughness: 0.05,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
    envMapIntensity: 1.5,
  });
  look.customProgramCacheKey = () => 'water rings';
  look.onBeforeCompile = (s) => {
    s.uniforms.wave = wave;
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform vec4 wave; varying float vUp;
        // x: loudness, y: seconds since the touch, z: how far the first ring has come, w: loudness of the star
        float up(vec2 p){
          float r = length(p) / ${R.toFixed(3)}; float a = atan(p.y, p.x);
          float rim = 1. - smoothstep(.86, 1., r);
          float ring = sin(r * 44. - wave.y * 11.) * smoothstep(wave.z, wave.z - .12, r) * (.45 + .55 * exp(-r * 1.6));
          float star = cos(12. * a) * smoothstep(.12, .75, r) * cos(r * 26.) * sin(wave.y * 6.);
          return (ring * wave.x + star * wave.w) * rim;
        }`,
      )
      .replace(
        '#include <beginnormal_vertex>',
        `float e = .006; float h0 = up(position.xz);
        vec3 objectNormal = normalize(vec3(h0 - up(position.xz + vec2(e, 0.)), e, h0 - up(position.xz + vec2(0., e))));`,
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\ntransformed.y += h0; vUp = h0;',
      );
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vUp;')
      .replace(
        '#include <color_fragment>',
        '#include <color_fragment>\ndiffuseColor.rgb *= 1. + clamp(vUp * 16., -.55, 1.3);',
      );
  };
  const top = new THREE.Mesh(surface, look);
  top.position.y = HIGH + 0.52;
  g.add(bowl);
  shadows(g);
  top.receiveShadow = true;
  g.add(top);
  return { g, wave, level: HIGH + 0.52, inner: R };
}

/** Coloured sand on a black plate; the colours are sorted by where the grains will end. */
export function sand(count = 15000) {
  const g = new THREE.Group();
  g.add(slab(THINGS[1].r));
  const half = 1.02;
  const metal = new THREE.MeshPhysicalMaterial({
    color: '#17141f',
    roughness: 0.32,
    metalness: 0.5,
    clearcoat: 0.6,
  });
  const plate = new THREE.Mesh(new THREE.BoxGeometry(half * 2, 0.05, half * 2, 1, 1, 1), metal);
  plate.position.y = HIGH + 0.17;
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.2, 0.15, 48), metal);
  foot.position.y = HIGH + 0.075;
  g.add(plate, foot);
  shadows(g);
  const grain = new THREE.IcosahedronGeometry(0.0105, 0);
  const o = new THREE.InstancedMesh(
    grain,
    new THREE.MeshStandardMaterial({ roughness: 0.6 }),
    count,
  );
  const [a, b, c] = [0, 1, 2].map(() => new Float32Array(count * 3));
  const colour = new THREE.Color();
  const m = new THREE.Matrix4();
  for (let i = 0; i < count; i++) {
    const [x, y] = [chance(i, 1.3) * 1.9 - 0.95, chance(i, 2.7) * 1.9 - 0.95];
    const one = settle(0, x, y);
    const two = settle(1, ...[one[0] * 0.35 + x * 0.65, one[1] * 0.35 + y * 0.65]);
    const wide = (k) => (chance(i, k) + chance(i, k + 1) - 1) * 0.034;
    a.set([x, y, chance(i, 9)], i * 3);
    b.set([one[0] + wide(3), one[1] + wide(5), chance(i, 10)], i * 3);
    c.set([two[0] + wide(6), two[1] + wide(8), chance(i, 12) * 0.03], i * 3);
    const r = Math.hypot(two[0], two[1]) / 1.36;
    colour.setHSL((0.94 + r * 0.62) % 1, 0.92, 0.6);
    o.setColorAt(i, colour);
    o.setMatrixAt(i, m);
  }
  grain.setAttribute('aOne', new THREE.InstancedBufferAttribute(a, 3));
  grain.setAttribute('aTwo', new THREE.InstancedBufferAttribute(b, 3));
  grain.setAttribute('aThree', new THREE.InstancedBufferAttribute(c, 3));
  const go = { value: new THREE.Vector4(0, 0, 0, 0) };
  o.material.customProgramCacheKey = () => 'sand';
  o.material.onBeforeCompile = (s) => {
    s.uniforms.go = go;
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        // x and y: how far the first and the second pattern are, z: how much it dances, w: seconds
        attribute vec3 aOne, aTwo, aThree; uniform vec4 go;`,
      )
      .replace(
        '#include <begin_vertex>',
        `vec3 transformed = position;
        float late = aOne.z * .45;
        float p1 = smoothstep(late, late + .55, go.x), p2 = smoothstep(late, late + .55, go.y);
        vec2 on = mix(mix(aOne.xy, aTwo.xy, p1), aThree.xy, p2);
        float walk = max(p1 * (1. - p1), p2 * (1. - p2)) * 4.;
        float hop = abs(sin(go.w * (16. + 14. * aOne.z) + aTwo.z * 40.)) * (.12 * walk + .018) * go.z;
        on += .012 * walk * go.z * vec2(sin(go.w * 31. + aOne.z * 50.), cos(go.w * 27. + aTwo.z * 50.));
        transformed += vec3(on.x * ${half.toFixed(2)}, .008 + aThree.z * .9 + hop, on.y * ${half.toFixed(2)});`,
      );
  };
  o.position.y = HIGH + 0.195;
  o.frustumCulled = false;
  o.receiveShadow = true;
  g.add(o);
  return { g, go, patterns: PATTERNS.length };
}

/** A pudding: the higher, the more it swings. */
export function jelly() {
  const g = new THREE.Group();
  g.add(slab(THINGS[2].r));
  const dish = new THREE.Mesh(
    lathe([
      [0.001, 0.03],
      [0.86, 0.03],
      [0.98, 0.1],
      [0.985, 0.12],
      [0.86, 0.065],
      [0.001, 0.06],
    ]),
    new THREE.MeshPhysicalMaterial({
      color: '#ffffff',
      roughness: 0.25,
      clearcoat: 0.8,
      side: THREE.DoubleSide,
    }),
  );
  dish.position.y = HIGH;
  g.add(shadows(dish));
  const body = lathe(
    [
      [0.001, 1.02],
      [0.2, 1.02],
      [0.38, 1.0],
      [0.45, 0.94],
      [0.49, 0.84],
      [0.56, 0.6],
      [0.64, 0.34],
      [0.71, 0.12],
      [0.73, 0.04],
      [0.7, 0.0],
    ]
      .reverse()
      .reduce((all, p, i, list) => {
        // Many small steps, so that it can bend.
        if (!i) return [p];
        for (let k = 1; k <= 7; k++)
          all.push([0, 1].map((j) => list[i - 1][j] + ((p[j] - list[i - 1][j]) * k) / 7));
        return all;
      }, []),
    180,
  );
  const p = body.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i));
    const k = 1 + 0.055 * Math.cos(a * 12) * Math.min(1, Math.hypot(p.getX(i), p.getZ(i)) * 2.4);
    p.setX(i, p.getX(i) * k);
    p.setZ(i, p.getZ(i) * k);
  }
  body.computeVertexNormals();
  const bend = { value: new THREE.Vector4(0, 0, 0, 0) };
  const red = new THREE.MeshPhysicalMaterial({
    color: '#f0234f',
    roughness: 0.12,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.3,
    emissive: '#8a0626',
    emissiveIntensity: 0.55,
  });
  const cream = new THREE.MeshPhysicalMaterial({
    color: '#fff4dc',
    roughness: 0.45,
    clearcoat: 0.3,
  });
  const cherry = new THREE.MeshPhysicalMaterial({
    color: '#c3001f',
    roughness: 0.15,
    clearcoat: 1,
  });
  const stalk = new THREE.MeshStandardMaterial({ color: '#4d7a25', roughness: 0.7 });
  const swing = (m, name) => {
    m.customProgramCacheKey = () => `jelly ${name}`;
    m.onBeforeCompile = (s) => {
      s.uniforms.bend = bend;
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nuniform vec4 bend;')
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
        float up = clamp(position.y, 0., 1.6); float k = up * up;
        transformed.xz *= 1. - bend.z * (up - .45);
        transformed.y *= 1. + bend.z * .7;
        transformed.x += bend.x * k + .02 * bend.w * sin(up * 9.);
        transformed.z += bend.y * k;`,
        );
    };
    return m;
  };
  const pudding = new THREE.Group();
  const add = (geometry, m, name) => {
    const o = new THREE.Mesh(geometry, swing(m, name));
    o.castShadow = o.receiveShadow = true;
    pudding.add(o);
  };
  add(body, red, 'red');
  const swirl = mergeGeometries(
    [
      [0.21, 1.06, 0.09],
      [0.15, 1.15, 0.075],
      [0.08, 1.23, 0.06],
    ].map(([r, y, w]) =>
      new THREE.TorusGeometry(r, w, 24, 64).rotateX(Math.PI / 2).translate(0, y, 0),
    ),
  );
  add(swirl, cream, 'cream');
  add(new THREE.SphereGeometry(0.13, 40, 28).translate(0, 1.38, 0), cherry, 'cherry');
  add(
    new THREE.TubeGeometry(
      new THREE.QuadraticBezierCurve3(v(0, 1.49, 0), v(0.02, 1.62, 0), v(0.12, 1.7, 0.02)),
      16,
      0.012,
      8,
    ),
    stalk,
    'stalk',
  );
  pudding.position.y = HIGH + 0.065;
  g.add(pudding);
  return { g, bend };
}

/** Blowballs: stems that stay, and seeds that let go and sail away. */
export function dandelions(places, each = 70) {
  const g = new THREE.Group();
  const green = new THREE.MeshStandardMaterial({ color: '#7fa63f', roughness: 0.8 });
  const heart = new THREE.MeshStandardMaterial({ color: '#9b7d4b', roughness: 1 });
  const heads = places.map(([x, z, h], k) => {
    const lean = v((hash(k, 1) - 0.5) * 0.4, 0, (hash(k, 2) - 0.5) * 0.3);
    const head = v(x + lean.x, h, z + lean.z);
    const stem = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.QuadraticBezierCurve3(v(x, 0, z), v(x, h * 0.6, z), head),
        24,
        0.03,
        10,
      ),
      green,
    );
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.075, 24, 16), heart);
    ball.position.copy(head);
    g.add(shadows(stem), shadows(ball));
    return head;
  });
  // One seed: a thin stalk, and hairs that spread like an umbrella.
  const parts = [new THREE.CylinderGeometry(0.0035, 0.0035, 0.3, 5).translate(0, 0.15, 0)];
  parts.push(new THREE.SphereGeometry(0.012, 8, 6).scale(1, 2.4, 1));
  for (let i = 0; i < 15; i++) {
    const a = (i / 15) * 6.2832;
    parts.push(
      new THREE.CylinderGeometry(0.0012, 0.0028, 0.17, 4)
        .translate(0, 0.085, 0)
        .rotateZ(-1.08 - 0.12 * hash(i, 4))
        .rotateY(a)
        .translate(0, 0.3, 0),
    );
  }
  const o = new THREE.InstancedMesh(
    mergeGeometries(parts),
    new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.7,
      emissive: '#ffffff',
      emissiveIntensity: 0.12,
    }),
    heads.length * each,
  );
  o.castShadow = o.receiveShadow = true;
  o.frustumCulled = false;
  g.add(o);
  const list = heads.flatMap((head, k) =>
    Array.from({ length: each }, (_, i) => {
      // Evenly over a ball.
      const y = 1 - (2 * (i + 0.5)) / each;
      const r = Math.sqrt(1 - y * y);
      const a = i * 2.39996;
      return {
        head,
        dir: v(Math.cos(a) * r, y, Math.sin(a) * r),
        q: hash(i, k + 41),
        p: hash(i, k + 59),
        k,
      };
    }),
  );
  return { g, o, list };
}

/** His hammer: the handle starts in the paw and goes up, the head lies along z. A toy of wood with soft ends. */
export function mallet({ long, half, thick }) {
  const g = new THREE.Group();
  const add = (geometry, color, more = {}) => {
    const m = new THREE.Mesh(
      geometry,
      new THREE.MeshPhysicalMaterial({ color, roughness: 0.45, clearcoat: 0.4, ...more }),
    );
    m.castShadow = m.receiveShadow = true;
    g.add(m);
    return m;
  };
  add(new THREE.CylinderGeometry(0.021, 0.026, long + 0.16, 24), '#d9a066').position.y =
    long / 2 - 0.05;
  // A barrel with round edges, turned from one outline.
  const edge = 0.022;
  const outline = [[0, -half]];
  for (let i = 0; i <= 8; i++) {
    const a = (i / 8) * (Math.PI / 2);
    outline.push([thick - edge + edge * Math.sin(a), -half + edge - edge * Math.cos(a)]);
  }
  for (const [r, y] of [...outline].reverse()) outline.push([r, -y]);
  const barrel = new THREE.LatheGeometry(
    outline.map(([r, y]) => new THREE.Vector2(r, y)),
    48,
  ).rotateX(Math.PI / 2);
  add(barrel, '#e8433f').position.y = long;
  for (const side of [-1, 1])
    add(
      new THREE.CylinderGeometry(thick + 0.004, thick + 0.004, 0.03, 48).rotateX(Math.PI / 2),
      '#fff2d8',
    ).position.set(0, long, side * (half - 0.045));
  return g;
}
