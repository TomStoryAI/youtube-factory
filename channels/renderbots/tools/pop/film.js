/** One kernel, one tune, one house. The pieces come from bake.mjs; here they only get their looks. */
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { hash } from '/domino/city.js';
import { lens, stage } from '/last/lens.js';
import { recorder } from '/race/encode.js';
import {
  BLOW,
  DOOR,
  DOORWAY,
  FPS,
  FURNITURE,
  flight,
  KERNEL,
  lastKernel,
  notes,
  PAN,
  ROOM,
  SECONDS,
  SWELL,
  smooth,
  TING,
  WINDOW,
} from './model.mjs';

const [W, H] = [1080, 1920];
const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const lerp = (a, b, k) => a + (b - a) * k;
const show = await (await fetch('/show.json')).json();
const track = new Float32Array(await (await fetch('/show.bin')).arrayBuffer());
// No logarithmic depth here: the shadows of a lamp inside the room would be wrong with it.
const renderer = stage(W, H);
const scene = new THREE.Scene();
const std = (color, more = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...more });
const mesh = (geometry, material, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
};
const box = (w, h, d, material, x, y, z) => mesh(new THREE.BoxGeometry(w, h, d), material, x, y, z);
const tube = (r1, r2, h, material, x, y, z, n = 40) =>
  mesh(new THREE.CylinderGeometry(r1, r2, h, n), material, x, y, z);

// ---- A clear winter evening.
const HAZE = new THREE.Color('#38456f');
scene.fog = new THREE.FogExp2(HAZE, 0.012);
const sky = new THREE.Mesh(
  new THREE.SphereGeometry(180, 48, 32),
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false,
    fog: false,
    vertexShader:
      'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.); }',
    fragmentShader: `varying vec3 d;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      void main(){ vec3 e=normalize(d); float y=e.y;
        vec3 c=mix(vec3(.42,.25,.33), vec3(.11,.15,.36), smoothstep(-.02,.22,y)); c=mix(c, vec3(.016,.028,.11), smoothstep(.15,.75,y));
        vec2 g=vec2(atan(e.x,e.z)*48., asin(clamp(y,-1.,1.))*48.); vec2 i=floor(g), f=fract(g)-.5;
        float s=step(.90,h(i))*smoothstep(.13,.02,length(f-(vec2(h(i+3.),h(i+7.))-.5)*.6));
        c+=s*vec3(.9,.95,1.)*smoothstep(.12,.4,y)*(.4+h(i+11.));
        gl_FragColor=vec4(c,1.); }`,
  }),
);
sky.frustumCulled = false;
sky.renderOrder = -10;
{
  const only = new THREE.Scene();
  only.add(sky);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(only, 0, 0.1, 400).texture;
  scene.environmentIntensity = 0.26;
}
scene.add(sky);
const moon = new THREE.DirectionalLight('#b9c6ff', 1.7);
moon.castShadow = true;
moon.shadow.mapSize.set(4096, 4096);
moon.shadow.bias = -0.0005;
moon.shadow.normalBias = 0.02;
const lights = [
  { light: moon, dir: v(-0.5, 0.62, 0.75), wide: 0.05, centre: v(0, 2, 1), reach: 9 },
];

// Snow with soft hills far away, and a path to the door.
{
  const g = new THREE.PlaneGeometry(160, 160, 200, 200).rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [x, z] = [p.getX(i), p.getZ(i)];
    const far = smooth(9, 45, Math.hypot(x, z));
    p.setY(i, far * (3.2 + 2.4 * Math.sin(x * 0.09 + 1) * Math.cos(z * 0.075)) - 0.001);
  }
  g.computeVertexNormals();
  const snow = mesh(g, std('#dfe8ff', { roughness: 0.9 }));
  snow.castShadow = false;
  scene.add(snow);
  const stone = std('#8b90a4');
  for (let i = 0; i < 9; i++) {
    const s = tube(
      0.27,
      0.29,
      0.03,
      stone,
      DOORWAY.x + 0.12 * Math.sin(i * 1.7) - i * 0.04,
      0.012,
      2.05 + i * 0.66,
      9,
    );
    s.scale.z = 0.72;
    s.rotation.y = i;
    scene.add(s);
  }
  const tree = std('#23483f', { roughness: 0.9 });
  const white = std('#e8eeff', { roughness: 0.9 });
  for (let i = 0; i < 46; i++) {
    const a = hash(i, 3) * Math.PI * 2;
    const r = 11 + hash(i, 4) * 26;
    const [x, z] = [Math.cos(a) * r, -Math.abs(Math.sin(a)) * r - 1.5];
    if (Math.abs(x) < 3.4 && z > -5) continue;
    const size = 0.8 + hash(i, 5) * 0.9;
    const one = new THREE.Group();
    for (let k = 0; k < 4; k++) {
      const w = 1.35 - k * 0.29;
      const c = mesh(new THREE.ConeGeometry(w, 1.5, 11), tree, 0, 1 + k * 0.85, 0);
      const cap = mesh(new THREE.ConeGeometry(w * 0.72, 0.8, 11), white, 0, 1.38 + k * 0.85, 0);
      one.add(c, cap);
    }
    one.scale.setScalar(size);
    one.position.set(x, smooth(9, 45, r) * 3 - 0.2, z);
    scene.add(one);
  }
}

// ---- The house. Shell and roof breathe with the last chords, everything inside stands still.
const { x: X, z: Z, wall, top, thick } = ROOM;
const shell = new THREE.Group();
const roof = new THREE.Group();
scene.add(shell, roof);
const plaster = std('#d9614c', { roughness: 0.85 });
const inner = std('#5d7f86', { roughness: 0.9 });
const trim = std('#fff3dd', { roughness: 0.7 });
const gable = (x0, x1) => {
  const s = new THREE.Shape();
  s.moveTo(x0, 0);
  s.lineTo(x1, 0);
  s.lineTo(x1, wall);
  s.lineTo(0, top);
  s.lineTo(x0, wall);
  s.closePath();
  return s;
};
const hole = (cx, w, y0, y1) => {
  const p = new THREE.Path();
  p.moveTo(cx - w / 2, y0);
  p.lineTo(cx - w / 2, y1);
  p.lineTo(cx + w / 2, y1);
  p.lineTo(cx + w / 2, y0);
  p.closePath();
  return p;
};
{
  const front = gable(-X - thick, X + thick);
  front.holes.push(
    hole(WINDOW.x, WINDOW.wide, WINDOW.from, WINDOW.to),
    hole(DOORWAY.x, DOORWAY.wide, 0.001, DOORWAY.to),
  );
  const out = mesh(
    new THREE.ExtrudeGeometry(front, { depth: thick / 2, bevelEnabled: false }),
    plaster,
    0,
    0,
    Z + thick / 2,
  );
  const inside = mesh(
    new THREE.ExtrudeGeometry(front, { depth: thick / 2, bevelEnabled: false }),
    inner,
    0,
    0,
    Z,
  );
  const back = mesh(
    new THREE.ExtrudeGeometry(gable(-X - thick, X + thick), { depth: thick, bevelEnabled: false }),
    inner,
    0,
    0,
    -Z - thick,
  );
  shell.add(out, inside, back);
  for (const s of [-1, 1]) {
    shell.add(box(thick / 2, wall, 2 * Z, inner, s * (X + thick / 4), wall / 2, 0));
    shell.add(
      box(thick / 2, wall, 2 * Z + thick * 2, plaster, s * (X + (thick * 3) / 4), wall / 2, 0),
    );
  }
  // Boards on the front, frames, a little lamp, a flower box with snow.
  const z = Z + thick + 0.012;
  for (let y = 0.26; y < wall; y += 0.26) {
    for (const [a, b] of [
      [-X - thick, WINDOW.x - WINDOW.wide / 2],
      [WINDOW.x + WINDOW.wide / 2, DOORWAY.x - DOORWAY.wide / 2],
      [DOORWAY.x + DOORWAY.wide / 2, X + thick],
    ])
      shell.add(box(b - a, 0.012, 0.012, std('#b34a39'), (a + b) / 2, y, z - 0.008));
  }
  const frame = (cx, w, y0, y1, sill) => {
    const t = 0.09;
    shell.add(
      box(
        t,
        y1 - y0 + (sill ? 2 * t : t),
        0.06,
        trim,
        cx - w / 2 - t / 2,
        (y0 + y1) / 2 + (sill ? 0 : t / 2),
        z,
      ),
      box(
        t,
        y1 - y0 + (sill ? 2 * t : t),
        0.06,
        trim,
        cx + w / 2 + t / 2,
        (y0 + y1) / 2 + (sill ? 0 : t / 2),
        z,
      ),
      box(w, t, 0.06, trim, cx, y1 + t / 2, z),
    );
    if (sill) shell.add(box(w, t, 0.06, trim, cx, y0 - t / 2, z));
  };
  frame(WINDOW.x, WINDOW.wide, WINDOW.from, WINDOW.to, true);
  frame(DOORWAY.x, DOORWAY.wide, 0, DOORWAY.to, false);
  // Open shutters.
  for (const s of [-1, 1]) {
    const x = WINDOW.x + s * (WINDOW.wide / 2 + 0.24);
    if (s === 1) continue;
    shell.add(
      box(
        0.28,
        WINDOW.to - WINDOW.from + 0.1,
        0.035,
        std('#2f6f73'),
        x,
        (WINDOW.from + WINDOW.to) / 2,
        z + 0.02,
      ),
    );
  }
  shell.add(box(2 * X + 0.5, 0.16, 0.05, std('#9aa3b8'), 0, 0.08, z));
}
const door = new THREE.Group();
door.position.set(DOORWAY.x + DOORWAY.wide / 2, 0, Z + thick / 2);
{
  const w = DOORWAY.wide;
  const wood = std('#2f6f73', { roughness: 0.6 });
  door.add(box(w - 0.012, DOORWAY.to - 0.01, 0.06, wood, -w / 2, DOORWAY.to / 2, 0));
  for (const y of [0.55, 1.42]) door.add(box(w * 0.66, 0.62, 0.075, std('#3b8488'), -w / 2, y, 0));
  door.add(
    mesh(
      new THREE.SphereGeometry(0.035, 20, 14),
      std('#f2c14e', { metalness: 0.8, roughness: 0.3 }),
      -w + 0.09,
      1.02,
      0.07,
    ),
  );
  shell.add(door);
}
{
  const slope = Math.atan2(top - wall, X);
  const long = Math.hypot(X, top - wall) + 0.42;
  const tiles = std('#3c4568', { roughness: 0.8 });
  const snow = std('#eef3ff', { roughness: 0.95 });
  for (const s of [-1, 1]) {
    const side = new THREE.Group();
    side.position.set(0, top + 0.03, 0);
    side.rotation.z = -s * slope;
    side.add(box(long, 0.1, 2 * Z + 0.7, tiles, (s * long) / 2, 0.05, 0));
    const cover = mesh(
      new THREE.BoxGeometry(long * 0.98, 0.13, 2 * Z + 0.62, 24, 1, 24),
      snow,
      (s * long) / 2,
      0.16,
      0,
    );
    const p = cover.geometry.attributes.position;
    for (let i = 0; i < p.count; i++)
      if (p.getY(i) > 0)
        p.setY(
          i,
          p.getY(i) * (0.75 + 0.5 * hash(Math.round(p.getX(i) * 9), Math.round(p.getZ(i) * 9))),
        );
    cover.geometry.computeVertexNormals();
    side.add(cover);
    roof.add(side);
  }
  roof.add(box(0.46, 1.15, 0.46, std('#a8503f'), 0.95, top + 0.12, -0.5));
  roof.add(box(0.56, 0.12, 0.56, snow, 0.95, top + 0.74, -0.5));
  // The lamp hangs on the roof and leaves with it.
  roof.add(tube(0.006, 0.006, 1.5, std('#222'), PAN.x, 3.2, -0.55, 8));
  const shade = mesh(
    new THREE.CylinderGeometry(0.05, 0.2, 0.16, 32, 1, true),
    std('#e8b23a', { side: THREE.DoubleSide, roughness: 0.4 }),
    PAN.x,
    2.42,
    -0.55,
  );
  shade.castShadow = false;
  const bulb = mesh(
    new THREE.SphereGeometry(0.05, 20, 14),
    new THREE.MeshBasicMaterial({ color: '#fff0c8' }),
    PAN.x,
    2.38,
    -0.55,
  );
  bulb.castShadow = false;
  roof.add(shade, bulb);
}

// ---- The kitchen.
const kitchen = new THREE.Group();
scene.add(kitchen);
{
  const floor = box(2 * X, 0.02, 2 * Z, std('#8a6244', { roughness: 0.6 }), 0, 0.0, 0);
  kitchen.add(floor);
  for (let i = -5; i <= 5; i++)
    kitchen.add(box(0.008, 0.004, 2 * Z, std('#5f412c'), i * 0.31, 0.011, 0));
  const [cx, cy, cz, a, b, c] = FURNITURE.counter;
  const left = PAN.x - 0.33;
  const right = PAN.x + 0.33;
  const front = std('#e9dcc3', { roughness: 0.6 });
  const slab = std('#4a3a34', { roughness: 0.35 });
  for (const [x0, x1] of [
    [cx - a, left],
    [right, cx + a],
  ]) {
    kitchen.add(
      box(x1 - x0, 2 * b - 0.04, 2 * c - 0.04, front, (x0 + x1) / 2, cy - 0.02, cz - 0.02),
    );
    kitchen.add(box(x1 - x0, 0.04, 2 * c, slab, (x0 + x1) / 2, 2 * b - 0.02, cz));
    const n = Math.round((x1 - x0) / 0.45);
    for (let k = 0; k < n; k++) {
      const w = (x1 - x0) / n;
      const x = x0 + (k + 0.5) * w;
      kitchen.add(box(w - 0.05, 0.62, 0.02, std('#f5ead3'), x, 0.46, cz + c - 0.03));
      kitchen.add(
        tube(
          0.012,
          0.012,
          0.12,
          std('#b98a3c', { metalness: 0.8, roughness: 0.35 }),
          x,
          0.68,
          cz + c - 0.012,
          12,
        ),
      );
    }
  }
  // The stove: black, with a blue flame under the pan.
  const black = std('#17181c', { roughness: 0.38, metalness: 0.35 });
  kitchen.add(box(right - left - 0.01, 2 * b - 0.02, 2 * c, black, PAN.x, cy - 0.01, cz));
  kitchen.add(
    box(
      0.48,
      0.42,
      0.015,
      std('#2c2f36', { roughness: 0.15, metalness: 0.5 }),
      PAN.x,
      0.45,
      cz + c + 0.004,
    ),
  );
  for (let k = -2; k <= 2; k++) {
    const knob = tube(
      0.02,
      0.022,
      0.025,
      std('#c9ced6', { metalness: 0.8, roughness: 0.3 }),
      PAN.x + k * 0.1,
      0.8,
      cz + c + 0.014,
      20,
    );
    knob.rotation.x = Math.PI / 2;
    kitchen.add(knob);
  }
  for (let k = 0; k < 4; k++) {
    const q = (k * Math.PI) / 2 + Math.PI / 4;
    const bar = box(
      0.13,
      0.008,
      0.01,
      black,
      PAN.x + Math.cos(q) * 0.115,
      PAN.y - 0.016,
      PAN.z + Math.sin(q) * 0.115,
    );
    bar.rotation.y = -q;
    kitchen.add(bar);
  }
  // Tiles behind, a shelf with jars, a clock, the fridge, a table.
  const tile = std('#cfe3e2', { roughness: 0.25 });
  for (let i = 0; i < 17; i++)
    for (let j = 0; j < 4; j++)
      kitchen.add(box(0.19, 0.155, 0.012, tile, -1.6 + i * 0.2, 1.0 + j * 0.165, -Z + 0.006));
  kitchen.add(box(1.5, 0.035, 0.2, std('#8a6244'), -0.6, 1.78, -Z + 0.1));
  ['#d95f43', '#f2c14e', '#4e9c8f', '#e9dcc3', '#7a5ea8', '#f2c14e'].forEach((c, i) => {
    kitchen.add(
      tube(
        0.055,
        0.055,
        0.15 + 0.05 * (i % 2),
        std(c, { roughness: 0.3 }),
        -1.22 + i * 0.25,
        1.875 + 0.025 * (i % 2),
        -Z + 0.1,
        24,
      ),
    );
  });
  const [fx, fy, fz, fa, fb, fc] = FURNITURE.fridge;
  const cool = std('#eaf1ee', { roughness: 0.3 });
  kitchen.add(box(2 * fa, 2 * fb, 2 * fc - 0.03, cool, fx, fy, fz - 0.015));
  kitchen.add(box(2 * fa - 0.03, 1.12, 0.03, cool, fx, 0.6, fz + fc - 0.015));
  kitchen.add(box(2 * fa - 0.03, 0.66, 0.03, cool, fx, 1.54, fz + fc - 0.015));
  const [tx, ty, tz, ta, tb, tc] = FURNITURE.table;
  const wood = std('#b57f4c', { roughness: 0.55 });
  kitchen.add(box(2 * ta, 2 * tb, 2 * tc, wood, tx, ty, tz));
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      kitchen.add(box(0.05, ty, 0.05, wood, tx + sx * (ta - 0.05), ty / 2, tz + sz * (tc - 0.05)));
}
const flame = new THREE.InstancedMesh(
  new THREE.ConeGeometry(0.007, 0.03, 8).translate(0, 0.012, 0),
  new THREE.MeshBasicMaterial({
    color: '#3f8dff',
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }),
  28,
);
kitchen.add(flame);
{
  const iron = std('#6a6d78', { roughness: 0.45, metalness: 0.25, side: THREE.DoubleSide });
  const [r, h] = [PAN.r, PAN.high];
  const g = new THREE.LatheGeometry(
    [
      [0, 0],
      [r - 0.008, 0],
      [r, 0.006],
      [r, h],
      [r + 0.008, h + 0.002],
      [r + 0.009, h - 0.002],
      [r + 0.008, 0.002],
      [r - 0.004, -0.009],
      [0, -0.009],
    ].map(([a, b]) => new THREE.Vector2(a, b)),
    96,
  );
  const pan = mesh(g, iron, PAN.x, PAN.y, PAN.z);
  const grip = mesh(
    new THREE.CapsuleGeometry(0.013, 0.2, 8, 16),
    std('#6b3f26', { roughness: 0.5 }),
    PAN.x + 0.19,
    PAN.y + 0.045,
    PAN.z + 0.19,
  );
  grip.rotation.set(Math.PI / 2, 0, -Math.PI / 4, 'YXZ');
  grip.rotation.set(0, 0, 0);
  grip.quaternion.setFromUnitVectors(v(0, 1, 0), v(1, 0.12, 1).normalize());
  kitchen.add(pan, grip);
}
const lamp = new THREE.SpotLight('#ffe9c9', 7.6, 9, 1.25, 0.6, 2);
lamp.castShadow = true;
lamp.shadow.mapSize.set(4096, 4096);
lamp.shadow.bias = -0.0012;
lamp.shadow.normalBias = 0.006;
lamp.shadow.camera.near = 0.15;
lamp.target.position.set(PAN.x, 0.6, -0.9);
scene.add(lamp, lamp.target);
// The warm light in the heap: without shadows, so the windows glow when the lamp is buried.
const glow = new THREE.PointLight('#ffbe72', 3, 6, 0.7);
glow.position.set(0, 1.5, 0.3);
scene.add(glow);
const fire = new THREE.PointLight('#5b9dff', 0.02, 0.8, 2);
fire.position.set(PAN.x, PAN.y - 0.02, PAN.z + 0.2);
scene.add(fire);

// ---- Popcorn: a few lobes around a middle, cream white, brown in the folds. Four shapes.
function flake(seed) {
  const round = new THREE.IcosahedronGeometry(1, 6);
  round.deleteAttribute('uv');
  round.deleteAttribute('normal');
  const g = mergeVertices(round, 1e-4);
  const p = g.attributes.position;
  const color = new Float32Array(p.count * 3);
  const lobes = Array.from({ length: 9 }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / 9;
    const a = i * 2.39996 + hash(seed, i) * 0.9;
    const s = Math.sqrt(1 - y * y);
    return {
      d: v(Math.cos(a) * s, y, Math.sin(a) * s),
      r: 0.4 + 0.2 * hash(seed, i + 20),
      at: 0.5 + 0.14 * hash(seed, i + 40),
    };
  });
  const [q, c] = [v(), new THREE.Color()];
  for (let i = 0; i < p.count; i++) {
    q.fromBufferAttribute(p, i).normalize();
    // Where the ray from the middle leaves the farthest lobe.
    let far = 0.42;
    let second = 0.42;
    for (const { d, r, at } of lobes) {
      const b = q.dot(d) * at;
      const inside = b * b - at * at + r * r;
      if (inside <= 0) continue;
      const out = b + Math.sqrt(inside);
      if (out > far) [far, second] = [out, far];
      else if (out > second) second = out;
    }
    const fine = 0.03 * Math.sin(q.x * 17 + seed) * Math.sin(q.y * 15) * Math.sin(q.z * 19);
    const fold = 1 - smooth(0.0, 0.17, far - second);
    const size = far * (1 - 0.05 * fold) + fine;
    p.setXYZ(i, q.x * size, q.y * size, q.z * size);
    c.set('#fff6df').lerp(
      new THREE.Color('#e9b659'),
      0.55 * fold * smooth(0.98, 0.6, far) + 0.12 * fold,
    );
    if (q.y < -0.82) c.lerp(new THREE.Color('#8a4a16'), 0.6 * smooth(-0.82, -0.98, q.y));
    color.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(color, 3));
  g.computeVertexNormals();
  return g;
}
const puffy = std('#ffffff', {
  vertexColors: true,
  roughness: 0.82,
  emissive: '#fff0d8',
  emissiveIntensity: 0.05,
});
const SHAPES = 4;
const pieces = show.list.map((row, i) => ({ ...row, i, shape: Math.floor(hash(i, 9) * SHAPES) }));
const white = Array.from({ length: SHAPES }, (_, s) => {
  const mine = pieces.filter((p) => p.kind === 'flake' && p.shape === s);
  const m = new THREE.InstancedMesh(flake(s * 7 + 3), puffy, mine.length);
  m.castShadow = m.receiveShadow = true;
  m.frustumCulled = false;
  scene.add(m);
  return { m, mine };
});
/** A kernel: a drop with a pale tip, lying on its side. */
const seed = (() => {
  const g = new THREE.SphereGeometry(1, 48, 32);
  const p = g.attributes.position;
  const color = new Float32Array(p.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    const w = 0.98 - 0.42 * smooth(-0.1, 1, y) - 0.05 * smooth(-0.6, -1, y);
    p.setXYZ(i, p.getX(i) * w, y * 1.12, p.getZ(i) * w * 0.8);
    c.set('#f2a21c').lerp(new THREE.Color('#fff0c0'), smooth(0.62, 0.98, y));
    c.lerp(new THREE.Color('#d9780e'), 0.5 * smooth(-0.2, -0.9, y));
    color.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(color, 3));
  g.computeVertexNormals();
  return g;
})();
const gold = std('#ffffff', {
  vertexColors: true,
  roughness: 0.2,
  emissive: '#ff9a1f',
  emissiveIntensity: 0.06,
});
const grains = pieces.filter((p) => p.kind === 'kernel');
const seeds = new THREE.InstancedMesh(seed, gold, grains.length + 1);
seeds.castShadow = seeds.receiveShadow = true;
seeds.frustumCulled = false;
scene.add(seeds);
// Golden bits of the shell fly off with every early pop.
const early = show.popped.filter((p) => p.r < 0.05);
const bits = new THREE.InstancedMesh(
  new THREE.TetrahedronGeometry(1, 0),
  std('#e39a2b', { roughness: 0.5, side: THREE.DoubleSide }),
  early.length * 7,
);
bits.frustumCulled = false;
bits.castShadow = true;
scene.add(bits);

const [m4, pos, quat, q2, size, none] = [
  new THREE.Matrix4(),
  v(),
  new THREE.Quaternion(),
  new THREE.Quaternion(),
  v(),
  new THREE.Matrix4().makeScale(0, 0, 0),
];
/** Lying on its side like the first kernel of the simulation. */
const REST = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.25, 0.5, 1.35));
function at(piece, frame) {
  const f = frame - piece.born;
  const last = piece.gone - piece.born - 1;
  if (f < -0.5 || f > last + 0.5) return false;
  const a = Math.min(last, Math.max(0, Math.floor(f)));
  const b = Math.min(last, a + 1);
  const k = Math.min(1, Math.max(0, f - a));
  const [i, j] = [piece.offset + a * 7, piece.offset + b * 7];
  pos.set(track[i], track[i + 1], track[i + 2]).lerp(v(track[j], track[j + 1], track[j + 2]), k);
  quat.set(track[i + 3], track[i + 4], track[i + 5], track[i + 6]);
  q2.set(track[j + 3], track[j + 4], track[j + 5], track[j + 6]);
  quat.slerp(q2, k);
  return true;
}
/** One kernel shivers before it pops. */
const shiver = (t, when, strength) => {
  const near = smooth(when - 0.34, when, t) * strength;
  return [
    Math.sin(t * 190) * near * 0.0016,
    Math.abs(Math.sin(t * 143)) * near * 0.0028,
    Math.sin(t * 171 + 1) * near * 0.0016,
  ];
};
const firstPop = notes[0].at;

/** The walls take a breath with every chord. */
const breath = (t) => {
  let b = 0;
  for (const [when, big] of [
    [DOOR, 0.035],
    [SWELL, 0.075],
  ]) {
    const d = t - when;
    if (d > 0)
      b += big * (1 - Math.exp(-d * 26)) * Math.exp(-d * 3.2) * (1 + 0.35 * Math.sin(d * 30));
  }
  b +=
    0.085 *
    smooth(BLOW - 0.55, BLOW, t) *
    (t < BLOW ? 1 : Math.exp(-(t - BLOW) * 9) * Math.cos((t - BLOW) * 24));
  // On every note of the last page the house jumps a little.
  for (const n of notes) {
    const d = t - n.at;
    if (n.phrase === 3 && d > 0 && d < 0.4) b += 0.03 * n.k ** 2 * Math.exp(-d * 13);
  }
  // And the fuller it gets, the rounder it stands there.
  b += 0.055 * smooth(15.9, DOOR, t) * (t < BLOW ? 1 : Math.exp(-(t - BLOW) * 9));
  return b;
};

function camera(t) {
  const back = smooth(BLOW + 0.5, TING - 0.28, t);
  const shake =
    t > BLOW ? 0.05 * Math.exp(-(t - BLOW) * 4) * (1 - back) : 0.012 * smooth(SWELL, BLOW, t);
  const wobble = v(Math.sin(t * 61) * shake, Math.sin(t * 53 + 1) * shake, 0);
  if (t > BLOW + 0.45) {
    // Up to the falling kernel, and down with it through the missing roof.
    const [, x, y, z, a, b, c, fov, open] = flight(Math.min(t, BLOW + 0.75));
    const start = flight(0);
    const h = lastKernel(t) ?? PAN.y + 12;
    // First up with the cloud, then down behind the kernel, which is large in the air and small in the pan.
    const k = smooth(BLOW + 0.45, BLOW + 1.15, t);
    const close = smooth(TING - 0.5, TING + 0.05, t);
    const chase = v(PAN.x, h + lerp(0.62, 0, close), PAN.z + lerp(0.5, start[3] - PAN.z, close));
    if (t > TING - 0.5) chase.y = Math.max(chase.y, start[2]);
    const from = v(x, y, z).lerp(chase, k);
    const look = v(a, b, c).lerp(
      v(PAN.x, lerp(h, start[5], smooth(TING - 0.12, TING, t)), PAN.z),
      smooth(BLOW + 0.45, BLOW + 0.95, t),
    );
    return {
      from: from.add(wobble),
      look,
      focus: v(PAN.x, h, PAN.z),
      open: lerp(open, start[8], k),
      fov: lerp(fov + 12 * k, start[7], close),
    };
  }
  const [, x, y, z, a, b, c, fov, open] = flight(t);
  const look = v(a, b, c).add(wobble);
  return { from: v(x, y, z), look, focus: look, open, fov };
}

let sample = 0;
function place(t) {
  const frame = t * FPS;
  for (const { m, mine } of white) {
    mine.forEach((p, n) => {
      if (!at(p, frame)) {
        m.setMatrixAt(n, none);
        return;
      }
      const age = (frame - p.born) / FPS;
      const open =
        age < 0.07 ? lerp(0.45, 1.16, age / 0.07) : 1 + 0.16 * Math.exp(-(age - 0.07) * 18);
      const s = p.r * open * 1.04;
      m.setMatrixAt(n, m4.compose(pos, quat, size.set(s, s * (1 - 0.06 * hash(p.i, 2)), s)));
    });
    m.instanceMatrix.needsUpdate = true;
  }
  grains.forEach((p, n) => {
    if (!at(p, frame)) {
      seeds.setMatrixAt(n, none);
      return;
    }
    const when = p.gone / FPS;
    const [x, y, z] = shiver(t, when, n ? 0.5 : 1);
    pos.add(v(x, y, z));
    if (!n) quat.copy(REST);
    seeds.setMatrixAt(n, m4.compose(pos, quat, size.setScalar(KERNEL)));
  });
  const h = lastKernel(t);
  if (h === null) seeds.setMatrixAt(grains.length, none);
  else {
    const spin = Math.max(0, TING + 0.32 - t);
    pos.set(PAN.x, h, PAN.z);
    // It shivers again right before the film starts over.
    const [x, y, z] = shiver(t - SECONDS, firstPop, 1);
    pos.add(v(x, y, z));
    quat.setFromEuler(new THREE.Euler(spin * 7, 0, spin * 9)).premultiply(REST);
    seeds.setMatrixAt(
      grains.length,
      m4.compose(pos, quat, size.setScalar(KERNEL * (1 + 3 * (1 - smooth(TING - 0.5, TING, t))))),
    );
  }
  seeds.instanceMatrix.needsUpdate = true;
  early.forEach((p, i) => {
    const d = t - p.at;
    for (let k = 0; k < 7; k++) {
      const n = i * 7 + k;
      if (d < 0 || d > 0.42) {
        bits.setMatrixAt(n, none);
        continue;
      }
      const a = hash(i, k) * Math.PI * 2;
      const out = 0.25 + 0.5 * hash(i, k + 9);
      pos.set(
        p.p[0] + Math.cos(a) * out * d,
        p.p[1] + (0.9 + 0.8 * hash(i, k + 19)) * d - 4.9 * d * d,
        p.p[2] + Math.sin(a) * out * d,
      );
      const s = 0.0032 * (0.6 + hash(i, k + 29)) * (1 - smooth(0.24, 0.42, d));
      quat.setFromEuler(new THREE.Euler(d * 40 + k, d * 31, k));
      bits.setMatrixAt(n, m4.compose(pos, quat, size.set(s, s * 0.4, s)));
    }
  });
  bits.instanceMatrix.needsUpdate = true;
  for (let i = 0; i < flame.count; i++) {
    const a = (i / flame.count) * Math.PI * 2;
    const lick = 0.8 + 0.3 * Math.sin((t / SECONDS) * Math.PI * 2 * 90 + i * 2.3);
    pos.set(PAN.x + Math.cos(a) * 0.1, PAN.y - 0.032, PAN.z + Math.sin(a) * 0.1);
    flame.setMatrixAt(i, m4.compose(pos, quat.identity(), size.set(1, lick, 1)));
  }
  flame.instanceMatrix.needsUpdate = true;

  const b = breath(t);
  shell.scale.set(1 + b, 1 + b * 0.35, 1 + b * 0.8);
  const f = t - BLOW;
  roof.scale.copy(shell.scale);
  if (f > 0) {
    roof.position.set(-0.7 * f, 13.5 * f - 3.2 * f * f, -2.6 * f);
    roof.rotation.set(-0.7 * f, 0.4 * f, 0.55 * f);
  } else {
    roof.position.set(0, 0, 0);
    roof.rotation.set(0, 0, 0);
  }
  // At the very end everything above the pan is as it was.
  roof.visible = f < 1.5;
  const o = t - DOOR;
  door.rotation.y = o > 0 && t < TING ? 2.55 * (1 - Math.exp(-o * 9)) : 0;
  // The lamp is as big as its shade, so its shadows are soft.
  sample++;
  const [r, a] = [0.09 * Math.sqrt((sample * 0.618) % 1), sample * 2.4];
  lamp.position.set(PAN.x + Math.cos(a) * r, 2.36, -0.55 + Math.sin(a) * r);
  const buried = smooth(17.2, 19, t) * (t < BLOW ? 1 : 0);
  glow.intensity =
    0.7 +
    2.4 * smooth(13, 17.5, t) * (t < BLOW ? 1 : Math.exp(-f * 2.5)) +
    9 * (f > 0 ? Math.exp(-f * 5) : 0);
  lamp.intensity = 7.6 * (1 - 0.6 * buried);
  // In the last close-up there is a roof again, so no moon.
  moon.intensity = 1.7 * (1 - smooth(TING - 0.45, TING - 0.08, t));
  return camera(t);
}

const picture = lens({
  renderer,
  scene,
  W,
  H,
  SECONDS,
  SAMPLES: 10,
  lights,
  place,
  near: 0.02,
  far: 400,
  soft: 0.26,
});
window.still = (t) => {
  picture(t);
  return renderer.domElement.toDataURL('image/jpeg', 0.92).split(',')[1];
};
window.seconds = SECONDS;
window.piece = 180;
recorder(renderer.domElement, picture);
window.ready = true;
