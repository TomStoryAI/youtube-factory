import * as THREE from 'three';
import { lens, stage } from '/last/lens.js';
import { recorder } from '/race/encode.js';
import { duck } from '/snow/props.js';
import { sittingCat } from '/table/cat.js';
import { LAND } from '/table/earth.js';
import { makeHamster } from '/wheel/hamster.js';
import { makeWheel } from '/wheel/wheel.js';
import {
  BAA,
  bobbin,
  CAT,
  CHEESE,
  camera,
  catY,
  clamp,
  EEP,
  FALL,
  FLEE,
  hash,
  LAMP,
  LANDS,
  left,
  lerp,
  MOON,
  night,
  OH,
  onPlanet,
  PLACES,
  PULLS,
  pulled,
  pullOf,
  QUACK,
  R,
  REWIND,
  SECONDS,
  SHAPES,
  SUN,
  smooth,
  stroke,
  TAUT,
  wind,
  YARN,
} from './model.mjs';

const [W, H] = [1080, 1920];
const TAU = Math.PI * 2;
const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const during = (t, a, b, c, d) => smooth(a, b, t) * (1 - smooth(c, d, t));
const renderer = stage(W, H);
const scene = new THREE.Scene();

// ---- Sky: a bright day, and the stars behind it.
const dark = { value: 0 };
// The stars are endlessly far away: the lens does not see round them, so it must not draw rings.
const still = { value: new THREE.Matrix4() };
const sky = new THREE.Mesh(
  new THREE.SphereGeometry(300, 48, 32),
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false,
    uniforms: { dark, still },
    vertexShader:
      'varying vec3 d; uniform mat4 still; void main(){ d=position; gl_Position=projectionMatrix*vec4(mat3(still)*position,1.); }',
    fragmentShader: `varying vec3 d; uniform float dark;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*n(p); p=p*2.03+7.; a*=.5; } return s; }
      void main(){ vec3 e=normalize(d); vec3 c=mix(vec3(.62,.86,1.),vec3(.16,.50,.92),smoothstep(-.1,.45,e.y));
        vec2 p=e.xy/max(.2,abs(e.z)); float band=exp(-pow((p.y*.8+p.x*.9-.1)*2.2,2.));
        vec3 b=vec3(.006,.010,.040)+band*.4*(vec3(.30,.10,.42)*pow(fbm(p*3.+4.),2.)*1.5+vec3(.05,.22,.42)*pow(fbm(p*2.+19.),2.)*1.3);
        for(int k=0;k<3;k++){ float z=26.+float(k)*24.; vec2 q=p*z, i=floor(q); float r=h(i+float(k)*31.); vec2 o=vec2(h(i+3.),h(i+9.))*.7+.15;
          b+=smoothstep(.86,1.,r)*exp(-dot(fract(q)-o,fract(q)-o)*(160.+500.*h(i+5.)))*mix(vec3(1.,.8,.6),vec3(.7,.85,1.),h(i+13.))*3.4; }
        // Below the brightness at which the lens starts to glow: it would smear stars at the edge.
        gl_FragColor=vec4(mix(c,min(b,vec3(.84)),dark),1.); }`,
  }),
);
sky.frustumCulled = false;
sky.renderOrder = -10;
scene.add(sky);
{
  const s = new THREE.Scene();
  s.background = new THREE.Color('#9cc4ea');
  for (const [x, y, z, w, h, c, k] of [
    [-6, 6, 4, 5, 4, '#fff0d8', 6],
    [7, 3, 3, 2, 6, '#dbe9ff', 3],
    [0, -9, 0, 12, 12, '#7fb765', 0.8],
  ]) {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(c).multiplyScalar(k),
        side: THREE.DoubleSide,
      }),
    );
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    s.add(m);
  }
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(s, 0.02).texture;
}
const key = new THREE.DirectionalLight('#ffe9c4', 3);
const cool = new THREE.DirectionalLight('#9fc0ff', 0.8);
const glow = new THREE.DirectionalLight('#ffc36b', 0);
for (const [light, size] of [
  [key, 4096],
  [cool, 1024],
  [glow, 1024],
]) {
  light.castShadow = true;
  light.shadow.mapSize.set(size, size);
  light.shadow.bias = -0.0008;
  light.shadow.normalBias = 0.05;
}
const middle = v(0, -2, 0);
const lights = [
  { light: key, dir: v(-0.5, 0.75, 0.62), wide: 0.12, centre: middle, reach: 21 },
  { light: cool, dir: v(0.9, 0.5, 0.4), wide: 0.5, centre: middle, reach: 21 },
  { light: glow, dir: v(0.36, 0.95, 0.35), wide: 0.1, centre: middle, reach: 21 },
];

// ---- Yarn.
const ROUND = 7;
const wool = () => {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 ply; varying vec2 vP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=ply;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vP;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        // Three strands twisted into one, and fine hair along them.
        float strand=abs(sin(3.14159*(vP.y*3.+vP.x*.2)));
        float hair=.5+.5*sin(vP.y*62.+vP.x*7.+3.*sin(vP.x*1.7));
        diffuseColor.rgb*=(.60+.46*pow(strand,.55))*(.93+.11*hair);`,
      );
  };
  return m;
};
/** One thing, all of it one thread. paint(place, outside, piece, share of the piece) answers its colour. */
function knit(id, paint) {
  const { yarn, ring } = YARN[id];
  const pieces = SHAPES[id].map((s) => wind(s.rows, { yarn, ring, across: s.across }));
  const count = pieces.reduce((n, p) => n + p.count, 0);
  const [at, normal, colour, ply] = [3, 3, 3, 2].map(
    (n) => new Float32Array(count * (ROUND + 1) * n),
  );
  const middle = new Float32Array(count * 3);
  const index = [];
  const [c, n, side, way, d] = [v(), v(), v(), v(), v()];
  const tint = new THREE.Color();
  let i = 0;
  for (const [piece, p] of pieces.entries()) {
    const thick = p.yarn;
    for (let k = 0; k < p.count; k++, i++) {
      c.fromArray(p.at, k * 3);
      n.fromArray(p.out, k * 3);
      way
        .fromArray(p.at, Math.min(p.count - 1, k + 1) * 3)
        .sub(d.fromArray(p.at, Math.max(0, k - 1) * 3))
        .normalize();
      n.addScaledVector(way, -n.dot(way)).normalize();
      side.crossVectors(way, n);
      c.toArray(middle, i * 3);
      tint.copy(paint(c, n, piece, k / p.count));
      for (let j = 0; j <= ROUND; j++) {
        const a = (j / ROUND) * TAU;
        const q = i * (ROUND + 1) + j;
        d.set(0, 0, 0).addScaledVector(n, Math.cos(a)).addScaledVector(side, Math.sin(a));
        d.toArray(normal, q * 3);
        d.multiplyScalar(thick)
          .add(c)
          .toArray(at, q * 3);
        // Between the rows it is dark.
        const deep = 0.3 + 0.7 * ((1 + Math.cos(a)) / 2) ** 0.8;
        colour.set([tint.r * deep, tint.g * deep, tint.b * deep], q * 3);
        ply.set([k * (30 / ring), j / ROUND], q * 2);
        if (k < p.count - 1 && j < ROUND)
          index.push(q, q + 1, q + ROUND + 1, q + 1, q + ROUND + 2, q + ROUND + 1);
      }
      if (k === p.count - 1) for (let j = 0; j < ROUND * 6; j++) index.push(0);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(at, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  g.setAttribute('color', new THREE.BufferAttribute(colour, 3));
  g.setAttribute('ply', new THREE.BufferAttribute(ply, 2));
  g.setIndex(index);
  const mesh = new THREE.Mesh(g, wool());
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  const end = v();
  return {
    mesh,
    /** k: how much is still there. Answers where the thread leaves it, in the world. */
    show(k) {
      const last = Math.min(count - 1, Math.floor(k * count));
      g.setDrawRange(0, last * ROUND * 6);
      mesh.visible = last > 0;
      mesh.updateWorldMatrix(true, false);
      return end.fromArray(middle, last * 3).applyMatrix4(mesh.matrixWorld);
    },
  };
}
const col = (c) => new THREE.Color(c);
const RED = col('#e23b46');
const CREAM = col('#fff3dc');
const MUSTARD = col('#f2a71b');

const knits = {
  sock: knit('sock', (p) => {
    if (p.x > 0.98 || p.y > 2.55 || (p.x < -0.42 && p.y < 1.1)) return CREAM;
    return Math.sin(p.y * 9 + (p.y < 1.1 ? p.x * 9 : 0)) > 0.35 ? CREAM : RED;
  }),
  sofa: knit('sofa', (p, _n, piece) =>
    piece === 0 ? (p.y > 1.15 ? col('#ffc64a') : MUSTARD) : p.y > 3.9 ? col('#ffc64a') : MUSTARD,
  ),
  sheep: knit('sheep', (p) =>
    CREAM.clone().multiplyScalar(0.92 + 0.12 * Math.sin(p.x * 5) * Math.sin(p.y * 6)),
  ),
  house: knit('house', (p, n, piece) => {
    if (piece === 1) return Math.sin(p.y * 6.5) > 0 ? col('#c8372d') : col('#e0523f');
    if (piece === 2) return p.y > 8.4 ? CREAM : col('#b5653a');
    if (n.z > 0.6) {
      // A door and two windows.
      const [x, y] = [p.x, p.y];
      if (Math.abs(x) < 0.85 && y < 2.9)
        return Math.hypot(x - 0.5, y - 1.3) < 0.2 ? MUSTARD : col('#2f8f6b');
      if (Math.abs(x) < 1.1 && y < 3.15) return CREAM;
      for (const m of [-2.5, 2.5]) {
        const [a, b] = [Math.abs(x - m), Math.abs(y - 2.5)];
        if (a < 0.8 && b < 0.85) return a < 0.1 || b < 0.1 ? CREAM : col('#ffdc6b');
        if (a < 1.02 && b < 1.07) return CREAM;
      }
    }
    return p.y < 0.35 ? col('#8a5a86') : col('#7fc4e8');
  }),
  // It drives to the left.
  car: knit('car', (p, n, piece) => {
    const side = Math.abs(n.z) > 0.6;
    if (piece === 1) {
      const x = p.x - 0.25;
      if (p.y > 2.2 && p.y < 2.95 && (side ? Math.abs(x) < 1.25 && Math.abs(x) > 0.1 : p.y < 2.9))
        return col('#bfeaf5');
      return col('#8a4fd0');
    }
    if (n.x < -0.5 && Math.abs(Math.abs(p.z) - 0.75) < 0.24 && Math.abs(p.y - 1.4) < 0.24)
      return col('#ffe066');
    if (n.x > 0.5 && Math.abs(Math.abs(p.z) - 0.75) < 0.24 && Math.abs(p.y - 1.4) < 0.2) return RED;
    return p.y > 1.12 && p.y < 1.32 ? CREAM : col('#9c5fe0');
  }),
  moon: knit('moon', (p) => {
    const q = p.clone().divideScalar(MOON.r);
    for (const [x, y, z, s] of [
      [-0.45, 0.35, 0.8, 0.26],
      [0.3, -0.1, 0.95, 0.2],
      [-0.15, -0.55, 0.8, 0.24],
      [0.55, 0.5, 0.65, 0.17],
      [0.1, 0.62, 0.78, 0.12],
      [-0.7, -0.2, 0.68, 0.14],
    ])
      if (Math.hypot(q.x - x, q.y - y, q.z - z) < s) return col('#b9b4a6');
    return col('#efeadb');
  }),
  sun: knit('sun', (p) => {
    const q = p.clone().divideScalar(SUN.r);
    // It smiles at us; soon it will not.
    if (q.z > 0) {
      for (const s of [-1, 1]) {
        if (Math.hypot(q.x - 0.32 * s, (q.y - 0.2) * 0.75) < 0.13) return col('#4a2a10');
        if (Math.hypot(q.x - 0.6 * s, q.y + 0.08) < 0.12) return col('#ff8a5c');
      }
      const m = Math.hypot(q.x, q.y - 0.05);
      if (q.y < -0.12 && Math.abs(m - 0.36) < 0.07) return col('#4a2a10');
    }
    return col('#ffcb1f');
  }),
  earth: (() => {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 512;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.fillStyle = '#fff';
    for (const list of LAND) {
      g.beginPath();
      for (let i = 0; i < list.length; i += 2)
        g.lineTo(((list[i] + 180) / 360) * 1024, ((90 - list[i + 1]) / 180) * 512);
      g.fill();
    }
    const map = g.getImageData(0, 0, 1024, 512).data;
    // The cat sits in the middle of Europe, south is where we are.
    const [la, lo] = [(47 * Math.PI) / 180, (12 * Math.PI) / 180];
    const up = v(Math.cos(la) * Math.cos(lo), Math.sin(la), Math.cos(la) * Math.sin(lo));
    const north = v(-Math.sin(la) * Math.cos(lo), Math.cos(la), -Math.sin(la) * Math.sin(lo));
    const east = v(-Math.sin(lo), 0, Math.cos(lo));
    const e = v();
    return knit('earth', (p) => {
      const [x, y, z] = [p.x / R, p.y / R, p.z / R];
      e.set(0, 0, 0).addScaledVector(up, y).addScaledVector(north, -z).addScaledVector(east, x);
      const lat = (Math.asin(clamp(e.y, -1, 1)) * 180) / Math.PI;
      const lon = (Math.atan2(e.z, e.x) * 180) / Math.PI;
      const i = Math.min(1023, Math.floor(((lon + 180) / 360) * 1024));
      const j = Math.min(511, Math.floor(((90 - lat) / 180) * 512));
      const near = y > 0.86;
      const shade = 0.9 + 0.16 * hash(Math.round(Math.acos(clamp(y, -1, 1)) * R * 2), 3);
      if (!near && !map[(j * 1024 + i) * 4 + 3]) return col('#2a7fd8').multiplyScalar(shade);
      if (!near && (lat > 72 || lat < -65)) return CREAM;
      if (!near && lat > 14 && lat < 32 && lon > -20 && lon < 60)
        return col('#edc668').multiplyScalar(shade);
      return col('#5fbf45').multiplyScalar(shade);
    });
  })(),
  tail: knit('tail', (p, _n, _piece, s) => {
    if (s > 0.86) return CREAM;
    return col('#e8862e').lerp(
      col('#a8480f'),
      Math.sin(p.y * 17 + Math.sin(p.x * 6) * 1.3) > 0.35 ? 0.8 : 0,
    );
  }),
};
/** Puts a thing on the ground, its feet to the middle of the planet. */
const stands = (o, [x, z], turn = 0, deep = 0) => {
  const { at, up } = onPlanet(x, z);
  const way = v(...up);
  o.position.set(...at).addScaledVector(way, -deep);
  o.quaternion
    .setFromUnitVectors(v(0, 1, 0), way)
    .multiply(new THREE.Quaternion().setFromAxisAngle(v(0, 1, 0), turn));
  scene.add(o);
  return o;
};
stands(knits.sock.mesh, PLACES.sock, -0.15);
stands(knits.sofa.mesh, PLACES.sofa, 0, 0.1);
stands(knits.house.mesh, PLACES.house, 0.25);
knits.earth.mesh.position.y = -R - YARN.earth.yarn;
knits.sun.mesh.position.set(...SUN.at);
knits.sun.mesh.rotation.set(0.12, -0.2, 0);
knits.sun.mesh.material.emissive.set('#ff9a00');
knits.sun.mesh.material.emissiveIntensity = 0.45;
knits.sun.mesh.castShadow = false;
knits.moon.mesh.material.emissive.set('#aab4d8');
knits.moon.mesh.material.emissiveIntensity = 0.28;
knits.moon.mesh.castShadow = false;
scene.add(knits.earth.mesh, knits.sun.mesh, knits.moon.mesh);

const std = (color, more = {}) =>
  new THREE.MeshPhysicalMaterial({ color, roughness: 0.6, ...more });
const mesh = (g, m, x = 0, y = 0, z = 0) => {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  return o;
};
const egg = (a, b, c) => new THREE.SphereGeometry(1, 56, 40).scale(a, b, c);

// ---- The sheep, and what is under its wool.
const sheep = new THREE.Group();
const nude = new THREE.Group();
const face = new THREE.Group();
const pupils = [];
{
  const skin = std('#ffb3ae', { roughness: 0.5, clearcoat: 0.2 });
  const coal = std('#3a3038', { roughness: 0.75 });
  nude.add(mesh(egg(1.72, 1.12, 1.05), skin, 0, 2.35, 0));
  for (const [x, z] of [
    [-1.05, 0.6],
    [1.05, 0.6],
    [-1.05, -0.6],
    [1.05, -0.6],
  ])
    nude.add(
      mesh(new THREE.CylinderGeometry(0.2, 0.17, 1.7, 24), coal, x, 0.85, z),
      mesh(egg(0.24, 0.13, 0.28), coal, x, 0.08, z + 0.04),
    );
  nude.add(mesh(egg(0.3, 0.24, 0.24), skin, -1.75, 2.75, 0));
  const neck = mesh(new THREE.CapsuleGeometry(0.42, 1.1, 12, 32), skin, 1.6, 3.05, 0.16);
  neck.rotation.z = -0.65;
  nude.add(neck);
  const head = mesh(egg(0.62, 0.78, 0.68), coal);
  face.add(head, mesh(egg(0.42, 0.32, 0.3), std('#54464f'), 0, -0.36, 0.5));
  for (const s of [-1, 1]) {
    const ear = mesh(egg(0.46, 0.16, 0.24), coal, s * 0.78, 0.16, 0);
    ear.rotation.z = -s * 0.35;
    const eye = new THREE.Group();
    eye.position.set(s * 0.27, 0.16, 0.52);
    const pupil = mesh(egg(0.1, 0.13, 0.08), std('#08080c', { roughness: 0.1, clearcoat: 1 }));
    eye.add(mesh(egg(0.24, 0.27, 0.2), std('#ffffff', { roughness: 0.2 })), pupil);
    pupils.push(pupil);
    face.add(ear, eye);
    face.add(mesh(egg(0.045, 0.035, 0.03), coal, s * 0.12, -0.32, 0.8));
  }
  face.position.set(2.05, 3.62, 0.3);
}
sheep.add(nude, face, knits.sheep.mesh);
stands(sheep, PLACES.sheep, Math.PI + 0.45);

// ---- Who bathes there?
const bath = new THREE.Group();
const bird = duck();
{
  const white = std('#ffffff', { roughness: 0.12, clearcoat: 1, side: THREE.DoubleSide });
  const outline = [
    [0, 0.35],
    [1.2, 0.4],
    [1.75, 0.8],
    [2.05, 1.7],
    [2.2, 2.05],
    [2.4, 2.1],
    [2.4, 2.2],
    [2.15, 2.22],
    [1.95, 1.85],
    [0, 1.8],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const tub = mesh(new THREE.LatheGeometry(outline, 72).scale(1.15, 1, 0.68), white);
  const gold = std('#f1c04a', { metalness: 1, roughness: 0.25 });
  bath.add(tub);
  for (const [x, z] of [
    [-1.5, 0.75],
    [1.5, 0.75],
    [-1.5, -0.75],
    [1.5, -0.75],
  ])
    bath.add(mesh(egg(0.24, 0.36, 0.24), gold, x, 0.3, z));
  const foam = std('#f7fcff', { roughness: 0.35, clearcoat: 0.6 });
  for (let i = 0; i < 60; i++) {
    const [a, d] = [hash(i, 1) * TAU, Math.sqrt(hash(i, 2))];
    const r = 0.2 + 0.3 * hash(i, 3);
    bath.add(
      mesh(
        egg(r, r, r),
        foam,
        Math.cos(a) * d * 1.9,
        1.95 + 0.2 * hash(i, 4),
        Math.sin(a) * d * 1.05,
      ),
    );
  }
  bird.scale.setScalar(1);
  bird.updateMatrixWorld(true);
  const size = new THREE.Box3().setFromObject(bird);
  const high = size.max.y - size.min.y;
  const holder = new THREE.Group();
  bird.position.set(-(size.max.x + size.min.x) / 2, -size.min.y, -(size.max.z + size.min.z) / 2);
  holder.add(bird);
  holder.scale.setScalar(1.7 / high);
  holder.position.set(0.1, 2.05, 0.1);
  bath.add(holder);
  bath.duck = holder;
}
stands(bath, PLACES.house, 0.25);

// ---- The car: four tyres, and its engine.
const car = new THREE.Group();
const tyres = [];
car.add(knits.car.mesh);
{
  const black = std('#25252b', { roughness: 0.8 });
  const cap = std('#fff3dc', { roughness: 0.4 });
  const outline = [
    [0.3, -0.2],
    [0.55, -0.21],
    [0.62, -0.13],
    [0.62, 0.13],
    [0.55, 0.21],
    [0.3, 0.2],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  for (const x of [-1.65, 1.65])
    for (const side of [-1, 1]) {
      // It tips over its lower outer edge.
      const edge = new THREE.Group();
      edge.position.set(x, 0, side * 1.31);
      const tyre = new THREE.Group();
      tyre.position.set(0, 0.62, -side * 0.21);
      tyre.rotation.x = Math.PI / 2;
      tyre.add(
        mesh(new THREE.LatheGeometry(outline, 56), black),
        mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.34, 40), cap),
      );
      edge.add(tyre);
      car.add(edge);
      tyres.push({ edge, side });
    }
}
stands(car, PLACES.car);
const RIM = 1.12;
const engine = new THREE.Group();
const [hoop, hamster] = [makeWheel().turning, makeHamster()];
hoop.scale.setScalar(RIM);
hoop.position.y = 1.09 * RIM;
hamster.holder.scale.setScalar(0.967 * RIM);
hamster.holder.rotation.y = -Math.PI / 2;
hamster.holder.position.y = 1.09 * RIM - 0.985 * RIM;
engine.add(hoop, hamster.holder);
for (const o of engine.children) o.home = o.position.y;
stands(engine, PLACES.car);
// He runs round the planet.
const orbit = new THREE.Group();
orbit.position.y = -R;
engine.position.y += R;
orbit.add(engine);
scene.add(orbit);

// ---- What the moon is made of.
const cheese = new THREE.Group();
{
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.absarc(0, 0, 1.85, 0.95, 0.95 + TAU - 0.95, false);
  s.lineTo(0, 0);
  for (const [x, y, r] of [
    [-0.95, 0.55, 0.36],
    [-0.35, -0.95, 0.42],
    [0.75, -0.6, 0.25],
    [-1.15, -0.45, 0.2],
    [-0.15, 1.15, 0.24],
    [0.25, -1.45, 0.16],
  ]) {
    const hole = new THREE.Path();
    hole.absarc(x, y, r, 0, TAU, true);
    s.holes.push(hole);
  }
  const g = new THREE.ExtrudeGeometry(s, {
    depth: 0.75,
    curveSegments: 64,
    bevelSize: 0.07,
    bevelThickness: 0.07,
    bevelSegments: 5,
  }).translate(0, 0, -0.375);
  const o = mesh(
    g,
    std('#ffc93a', {
      roughness: 0.45,
      clearcoat: 0.3,
      emissive: '#ff9d1c',
      emissiveIntensity: 0.16,
    }),
  );
  cheese.add(o);
}
scene.add(cheese);

// ---- What was inside the sun.
const bulb = new THREE.Group();
const glass = new THREE.MeshPhysicalMaterial({
  color: '#fff2cf',
  roughness: 0.1,
  clearcoat: 1,
  emissive: '#ffb84a',
  emissiveIntensity: 0,
});
{
  const outline = [
    [0, -1.15],
    [0.5, -1.05],
    [0.9, -0.65],
    [1.0, -0.15],
    [0.85, 0.4],
    [0.55, 0.85],
    [0.42, 1.2],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const shape = new THREE.SplineCurve(outline).getPoints(50);
  const o = new THREE.Mesh(new THREE.LatheGeometry(shape, 56), glass);
  const metal = std('#b9bfc8', { metalness: 1, roughness: 0.3 });
  bulb.add(o);
  for (let i = 0; i < 4; i++)
    bulb.add(
      mesh(
        new THREE.TorusGeometry(0.42, 0.07, 12, 40).rotateX(Math.PI / 2),
        metal,
        0,
        1.25 + i * 0.14,
        0,
      ),
    );
  bulb.add(
    mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.6, 32), metal, 0, 1.46, 0),
    mesh(new THREE.CylinderGeometry(0.55, 0.62, 0.7, 32), std('#26262c'), 0, 2.0, 0),
    mesh(new THREE.CylinderGeometry(0.07, 0.07, 60, 12), std('#26262c'), 0, 32, 0),
  );
  bulb.halo = new THREE.Mesh(
    new THREE.PlaneGeometry(9, 9),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { on: { value: 0 } },
      vertexShader:
        'varying vec2 v; void main(){ v=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader:
        'varying vec2 v; uniform float on; void main(){ float r=length(v); float a=pow(max(0.,1.-r),2.6); gl_FragColor=vec4(vec3(1.,.62,.24)*a*on*.75,1.); }',
    }),
  );
  bulb.halo.position.set(0, -0.3, -1.2);
  bulb.add(bulb.halo);
  bulb.position.set(...SUN.at);
  bulb.traverse((o2) => {
    o2.castShadow = false;
  });
}
scene.add(bulb);

// ---- Clouds: they belong to the day.
const clouds = new THREE.Group();
{
  const white = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1 });
  for (const [x, y, z, s] of [
    [8.5, 14, -22, 1.25],
    [-13.5, 9.5, -26, 1.1],
    [3, 24, -28, 1.4],
  ])
    for (const [a, b, r] of [
      [0, 0, 1.7],
      [1.9, -0.25, 1.25],
      [-1.9, -0.3, 1.3],
      [0.9, 0.75, 1.15],
      [3.1, -0.6, 0.8],
      [-3.1, -0.65, 0.8],
    ]) {
      const o = new THREE.Mesh(new THREE.SphereGeometry(r * s, 40, 28), white);
      o.position.set(x + a * s, y + b * s, z);
      clouds.add(o);
    }
}
scene.add(clouds);

// ---- The cat.
const cat = sittingCat(SECONDS);
cat.holder.scale.setScalar(CAT);
scene.add(cat.holder);
for (const o of [...cat.tail.children]) o.visible = false;
cat.tail.add(knits.tail.mesh);

// ---- The ball of yarn: turn over turn, each one a little further outside.
const COLOURS = {
  sock: ['#e23b46', '#fff3dc'],
  sofa: ['#f2a71b', '#ffc64a'],
  sheep: ['#fff3dc', '#efe2c8'],
  car: ['#9c5fe0', '#fff3dc'],
  house: ['#7fc4e8', '#d2442f'],
  sun: ['#ffcb1f', '#ffb000'],
  moon: ['#efeadb', '#cfc9b8'],
  earth: ['#5fbf45', '#2a7fd8'],
  tail: ['#e8862e', '#a8480f'],
};
const turns = [];
for (const p of PULLS) {
  const n = { earth: 190, house: 70, sofa: 70, tail: 14 }[p.id] ?? 48;
  for (let i = 0; i < n; i++) {
    const at = p.at + 0.05 + ((p.to - p.at) * (i + 1)) / n;
    turns.push({ at, size: bobbin(at), colour: COLOURS[p.id][hash(i, 5) > 0.55 ? 1 : 0] });
  }
}
for (let i = 0; i < 40; i++)
  turns.unshift({ at: -1, size: 0.3 * (0.9 + 0.1 * (i / 40)), colour: '#e23b46' });
const coil = new THREE.InstancedMesh(
  (() => {
    const g = new THREE.TorusGeometry(1, 0.062, 8, 72);
    const n = g.attributes.position.count;
    const ply = new Float32Array(n * 2);
    for (let i = 0; i < n; i++)
      ply.set([g.attributes.uv.getX(i) * 100, g.attributes.uv.getY(i)], i * 2);
    g.setAttribute('ply', new THREE.BufferAttribute(ply, 2));
    return g;
  })(),
  (() => {
    const m = wool();
    m.vertexColors = false;
    return m;
  })(),
  turns.length,
);
coil.castShadow = coil.receiveShadow = true;
coil.frustumCulled = false;
const core = mesh(
  new THREE.SphereGeometry(1, 48, 32),
  new THREE.MeshStandardMaterial({ roughness: 1 }),
);
const reel = new THREE.Group();
reel.add(coil, core);
scene.add(reel);
{
  const [m, q, e] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Euler()];
  turns.forEach((o, i) => {
    q.setFromEuler(e.set(hash(i, 11) * TAU, hash(i, 12) * TAU, 0));
    m.compose(v(), q, v(1, 1, 1).multiplyScalar(o.size));
    coil.setMatrixAt(i, m);
    coil.setColorAt(i, col(o.colour));
  });
}

// ---- The thread itself.
const LONG = 72;
const string = (() => {
  const g = new THREE.BufferGeometry();
  const n = (LONG + 1) * (ROUND + 1);
  const at = new THREE.BufferAttribute(new Float32Array(n * 3), 3);
  const normal = new THREE.BufferAttribute(new Float32Array(n * 3), 3);
  const ply = new Float32Array(n * 2);
  const index = [];
  for (let i = 0; i <= LONG; i++)
    for (let j = 0; j <= ROUND; j++) {
      const q = i * (ROUND + 1) + j;
      ply.set([i * 4, j / ROUND], q * 2);
      if (i < LONG && j < ROUND)
        index.push(q, q + 1, q + ROUND + 1, q + 1, q + ROUND + 2, q + ROUND + 1);
    }
  g.setAttribute('position', at);
  g.setAttribute('normal', normal);
  g.setAttribute('ply', new THREE.BufferAttribute(ply, 2));
  g.setIndex(index);
  const m = wool();
  m.vertexColors = false;
  m.side = THREE.DoubleSide;
  const o = mesh(g, m);
  o.frustumCulled = false;
  scene.add(o);
  const [a, b, way, side, up] = [v(), v(), v(), v(), v()];
  return (curve, thick, colour) => {
    m.color.copy(colour);
    for (let i = 0; i <= LONG; i++) {
      curve(i / LONG, a);
      curve(i / LONG + 1e-3, b);
      way.subVectors(b, a).normalize();
      side.crossVectors(way, up.set(0, 0, 1)).normalize();
      up.crossVectors(side, way);
      for (let j = 0; j <= ROUND; j++) {
        const angle = (j / ROUND) * TAU;
        const q = i * (ROUND + 1) + j;
        b.set(0, 0, 0).addScaledVector(side, Math.cos(angle)).addScaledVector(up, Math.sin(angle));
        normal.setXYZ(q, b.x, b.y, b.z);
        at.setXYZ(q, a.x + b.x * thick, a.y + b.y * thick, a.z + b.z * thick);
      }
    }
    at.needsUpdate = normal.needsUpdate = true;
  };
})();

const ends = Object.fromEntries(PULLS.map((p) => [p.id, v()]));
const paw = v();
const [mixA, mixB] = [v(), v()];
function place(t) {
  const back = t >= REWIND;
  // The day, the night, the lamp.
  const n = night(t);
  dark.value = n;
  const lamp = back
    ? 1 - smooth(REWIND, REWIND + 0.1, t)
    : t > LAMP
      ? t < LAMP + 0.05 || t > LAMP + 0.1
        ? 1
        : 0.2
      : 0;
  key.intensity = lerp(3, 1.15, n);
  key.color.set('#ffe9c4').lerp(col('#a9c4ff'), n);
  cool.intensity = lerp(0.8, 0.7, n);
  glow.intensity = 1.7 * lamp;
  scene.environmentIntensity = lerp(0.85, 0.34, n);
  glass.emissiveIntensity = 0.95 * lamp;
  bulb.halo.material.uniforms.on.value = lamp;
  bulb.visible = left('sun', t) < 0.8;
  const here = left('sun', t);
  clouds.visible = here > 0.02;
  clouds.scale.setScalar(lerp(0.02, 1, Math.min(1, here * 1.4)));
  clouds.position.set(0, 0, 0).lerp(v(0, 40, -30), 1 - Math.min(1, here * 1.4));

  // The cat on its sofa, on the ground, in space.
  const y = catY(t);
  cat.holder.position.set(0.34 * CAT, y, 2.2);
  const float = during(t, 14.7, 15.5, REWIND, REWIND + 0.2);
  cat.holder.rotation.z = 0.05 * float * Math.sin((t - 14.7) * 1.5);
  const now = pulled(t);
  const s = back ? 0 : stroke(t);
  const bump = Math.exp(-Math.max(0, t - LANDS) * 9) * (t > LANDS && t < LANDS + 1 ? 1 : 0);
  const slack = during(t, 15.55, 15.7, TAUT - 0.12, TAUT);
  const yank = t > TAUT ? Math.exp(-(t - TAUT) * 10) * Math.sin((t - TAUT) * 60) : 0;
  const WHERE = {
    sock: [-0.32, -0.42],
    sofa: [-0.15, -0.3],
    sheep: [0.5, -0.1],
    car: [-0.55, -0.12],
    house: [-0.45, -0.05],
    sun: [0.35, 0.28],
    moon: [-0.35, 0.3],
    earth: [0.1, -0.5],
    tail: [0, -0.2],
  };
  let look = WHERE[now.id];
  const i = PULLS.indexOf(now);
  if (i > 0) {
    const k = smooth(now.at - 0.35, now.at, t);
    look = look.map((x, j) => lerp(WHERE[PULLS[i - 1].id][j], x, k));
  }
  const turnTo = (k, yaw, pitch) => {
    look = [lerp(look[0], yaw, k), lerp(look[1], pitch, k)];
  };
  // At us after the fall; at the sheep; along the thread; at what is left of the tail.
  turnTo(during(t, LANDS, LANDS + 0.08, 3.62, 3.75), 0, 0.05);
  turnTo(during(t, BAA - 0.05, BAA + 0.1, 5.35, 5.5), 0.6, 0.02);
  turnTo(during(t, EEP + 0.1, EEP + 0.25, 8.1, 8.3), -0.75, -0.05);
  turnTo(during(t, CHEESE + 0.15, CHEESE + 0.3, 13.45, 13.6), 0, 0.05);
  turnTo(during(t, 15.6, 15.9, TAUT, TAUT + 0.1), 0.25, -0.25);
  turnTo(during(t, TAUT + 0.02, TAUT + 0.12, OH + 0.35, OH + 0.5), -0.55, -0.2);
  turnTo(during(t, OH + 0.35, OH + 0.5, REWIND, SECONDS - 0.1), 0, 0.02);
  if (back) turnTo(smooth(REWIND, SECONDS - 0.1, t), ...WHERE.sock);
  let lid = 0.36;
  lid = lerp(lid, 0.05, during(t, FALL, FALL + 0.05, 3.62, 3.75));
  lid = lerp(lid, 0.5, during(t, BAA + 0.1, BAA + 0.25, 5.4, 5.6));
  lid = lerp(lid, 0.12, during(t, 13.7, 13.9, 15.5, 15.7));
  lid = lerp(lid, 0.05, during(t, EEP + 0.1, EEP + 0.2, 8.1, 8.3));
  lid = lerp(lid, 0.55, during(t, CHEESE + 0.2, CHEESE + 0.35, 13.45, 13.6));
  lid = lerp(lid, 0.0, during(t, OH - 0.02, OH + 0.04, REWIND, SECONDS - 0.08));
  // The paw reaches for the thread and brings it in, up on the way out, low on the way back.
  const out = [0.08, 0.84 + 0.05 * Math.sin((t * TAU * 28) / SECONDS), 0.34];
  const inn = [0.5, 0.42, 0.26];
  const at = out.map((x, j) => lerp(x, inn[j], s));
  at[2] += 0.16 * Math.sin(Math.PI * s);
  cat.pose({
    at,
    press: 0.5 * s,
    look,
    tilt: 0.05 * Math.sin(t * (TAU / SECONDS) * 5) + 0.16 * during(t, 15.8, 16.1, TAUT, TAUT + 0.1),
    lid,
    bob: -0.07 * bump,
    t,
  });
  if (yank) cat.holder.position.x += 0.03 * yank;
  cat.holder.updateMatrixWorld(true);
  paw.set(at[0], at[1] - 0.03, at[2] + 0.1).applyMatrix4(cat.holder.matrixWorld);

  // The moon rises when it is dark; what it is made of hangs in the same place.
  const [mx, my, mz] = MOON.at;
  knits.moon.mesh.position.set(mx, lerp(MOON.low, my, smooth(0.15, 1, n)), mz);
  knits.moon.mesh.rotation.set(0.1, 0.12, 0.1);
  // Everything that is knitted, as far as it still is.
  for (const p of PULLS) ends[p.id].copy(knits[p.id].show(left(p.id, t)));
  nude.visible = left('sheep', t) < 0.9999;
  if (n < 0.02) knits.moon.mesh.visible = false;
  cheese.visible = left('moon', t) < 0.75;
  cheese.position.copy(knits.moon.mesh.position);
  const drift = back ? 0 : Math.max(0, t - CHEESE);
  cheese.rotation.set(
    0.12,
    -0.42 + 0.35 * Math.sin(drift * 1.6),
    0.12 + 0.05 * Math.sin(drift * 2),
  );
  // Without the car the tyres fall over, and the engine looks at us.
  const gone = pullOf('car').to - 0.04;
  for (const [k, { edge, side }] of tyres.entries()) {
    const d = Math.max(0, t - gone - 0.03 * k);
    const falls = back ? 1 - smooth(REWIND, REWIND + 0.3, t) : clamp(d / 0.36) ** 2;
    const hop = back
      ? 0
      : 0.07 *
        Math.exp(-Math.max(0, d - 0.36) * 9) *
        Math.abs(Math.sin(Math.max(0, d - 0.36) * 22));
    edge.rotation.x = side * (falls * (Math.PI / 2) - hop);
  }
  engine.visible = !back && left('car', t) < 0.8 && t < FLEE + 1.3;
  if (engine.visible) {
    const d = Math.max(0, t - FLEE);
    const way = 0.5 * 17 * d * d;
    orbit.rotation.z = way / R;
    // It hangs in the car and drops out when there is no car any more.
    engine.children.forEach((o) => {
      o.position.y = o.home + Math.max(0, 0.62 - 26 * Math.max(0, t - gone) ** 2);
    });
    hoop.rotation.z = way / (1.09 * RIM);
    const seen = smooth(EEP - 0.06, EEP + 0.04, t) * (1 - smooth(FLEE - 0.12, FLEE, t));
    const runs = smooth(FLEE - 0.16, FLEE + 0.05, t);
    const jump =
      t > EEP ? 0.16 * Math.max(0, Math.sin(Math.min(1, (t - EEP) / 0.22) * Math.PI)) : 0;
    hamster.holder.position.y += jump;
    hamster.pose({
      stride: t < FLEE - 0.16 ? 0 : (t - FLEE + 0.16) * 7,
      run: runs,
      turn: [1.15 * seen, 0.05 * seen],
    });
  }
  bath.visible = left('house', t) < 0.75;
  bath.duck.scale.setScalar(
    bath.duck.size * (1 + 0.16 * Math.exp(-Math.abs(t - QUACK - 0.06) * 14)),
  );
  // The sheep: content, then cold.
  const cold = during(t, 4.55, 4.7, REWIND, REWIND + 0.2);
  sheep.position.copy(sheep.home);
  sheep.position.x += 0.03 * cold * Math.sin(t * 62);
  face.rotation.set(
    0.08,
    lerp(-4.7, -3.75, cold),
    0.06 * Math.sin(t * 2) + 0.05 * cold * Math.sin(t * 60),
  );
  const glance = during(t, BAA - 0.25, BAA - 0.1, 5.3, 5.45);
  for (const o of pupils) {
    o.position.set(0.04 + 0.05 * cold - 0.1 * glance, 0.02 - 0.06 * glance, 0.16);
    o.scale.setScalar(1 - 0.35 * cold);
  }
  // Without ground they all drift a little.
  const lost = during(t, 14.7, 15.5, REWIND, REWIND + 0.15);
  sheep.rotation.copy(sheep.turned);
  sheep.rotation.z += 0.12 * lost * Math.sin((t - 14.7) * 1.2);
  bath.position
    .copy(bath.home)
    .addScaledVector(v(0, 1, 0), 0.5 * lost * Math.sin((t - 14.7) * 1.4));
  bulb.rotation.z = 0.05 * Math.sin(t * 2.3) * smooth(10.2, 10.6, t);

  // The ball of yarn.
  const b = bobbin(t);
  const [x, z] = [2.5 + b, lerp(3.6, 5.2, smooth(1.9, 3.2, back ? 0 : t))];
  reel.position.set(x, b - (x * x + z * z) / 2 / R - 0.05, z);
  // As far as it has wound, it has turned.
  reel.rotation.set(0, 0, 0);
  const spin = back
    ? (SECONDS - t) * 30
    : t * 3 + PULLS.reduce((sum, p) => sum + (1 - left(p.id, t)) * 9, 0);
  reel.rotation.set(spin * 0.55, 0.3, -spin);
  let count = 0;
  while (count < turns.length && turns[count].at <= (back ? -0.5 : t)) count++;
  if (back) count = turns.findIndex((o) => o.size > b);
  coil.count = Math.max(40, count);
  core.scale.setScalar(b * 0.985);
  core.material.color
    .set(turns[Math.max(0, Math.min(turns.length - 14, coil.count) - 1)].colour)
    .multiplyScalar(0.45);

  // The thread: from the thing to the paw, from the paw to the ball.
  const home = back ? smooth(REWIND + 0.05, SECONDS - 0.12, t) : 0;
  const from = mixA.copy(ends[now.id]).lerp(ends.sock, home);
  if (i > 0 && !back) {
    const before = PULLS[i - 1].id;
    const start = now.id === 'tail' ? 15.55 : now.at - 0.35;
    const until = now.id === 'tail' ? TAUT - 0.1 : now.at - 0.05;
    const k = smooth(start, until, t);
    // The end of the last thing is already the beginning of the next one.
    from.copy(ends[before]).lerp(ends[now.id], k);
    from.y += 1.6 * Math.sin(Math.PI * k) * (now.id === 'earth' ? 0 : 1);
  }
  if (now.id === 'tail' && t < 15.55) from.copy(ends.earth);
  const thick =
    lerp(0.05, 0.065, smooth(2, 13.5, t) * (1 - home)) *
    (camera(t).wide > 24 ? 1 + (camera(t).wide - 24) / 18 : 1);
  const far = from.distanceTo(paw);
  const bend = mixB
    .copy(from)
    .lerp(paw, 0.5)
    .add(
      v(
        0.02 * far * Math.sin((t * TAU * 95) / SECONDS),
        0.05 * far * (0.6 - s) + 0.04 * far * Math.sin((t * TAU * 132) / SECONDS),
        0.12 * far,
      ),
    );
  // The thread of the tail goes round in front of her.
  const round = smooth(TAUT - 0.2, TAUT, t) * (1 - home);
  bend.add(v(-0.3 * round, -1.3 * round, 1.9 * round));
  bend.y -= 2.2 * slack;
  const to = reel.position;
  const colour = col(COLOURS[now.id][0]).lerp(col(COLOURS.sock[0]), home);
  string(
    (u, p) => {
      if (u < 0.62) {
        const k = u / 0.62;
        p.set(0, 0, 0)
          .addScaledVector(from, (1 - k) ** 2)
          .addScaledVector(bend, 2 * k * (1 - k))
          .addScaledVector(paw, k * k);
        const loop = slack * Math.sin(Math.PI * k);
        p.x += loop * 0.7 * Math.sin(k * 14 + t * 2);
        p.y += loop * 0.6 * Math.cos(k * 14 + t * 2);
      } else {
        const k = (u - 0.62) / 0.38;
        // It meets the ball on its side towards the cat.
        const ex = to.x - b * 0.55;
        const ey = to.y + b * 0.8;
        const ez = to.z + b * 0.28;
        p.set(
          lerp(paw.x, ex, k),
          lerp(paw.y, ey, k) - (0.25 + 0.5 * slack) * Math.sin(Math.PI * k),
          lerp(paw.z, ez, k) + 0.2 * Math.sin(Math.PI * k),
        );
      }
      return p;
    },
    thick,
    colour,
  );

  const c = camera(t);
  const look3 = v(...c.look);
  look3.y -= 0.12 * bump;
  const away = c.wide * 2.35;
  still.value.lookAt(v(look3.x * 0.8, look3.y + c.up, away), look3, v(0, 1, 0)).invert();
  const fov = (2 * Math.atan((c.wide * H) / W / 2 / away) * 180) / Math.PI;
  return {
    from: v(look3.x * 0.8, look3.y + c.up, away),
    look: look3,
    focus: v(look3.x, look3.y, c.wide > 24 ? 6 : 0.8),
    fov,
    open: 0.012 * Math.min(c.wide, 16),
  };
}
sheep.home = sheep.position.clone();
sheep.turned = sheep.rotation.clone();
bath.home = bath.position.clone();
bath.duck.size = bath.duck.scale.x;

const drawAll = lens({ renderer, scene, W, H, SECONDS, SAMPLES: 28, lights, place, far: 400 });
const canvas = document.createElement('canvas');
canvas.width = W;
canvas.height = H;
document.body.append(canvas);
const g = canvas.getContext('2d');
function text(words, x, y, size, fill, { pop = 0, alpha = 1 } = {}) {
  if (alpha <= 0 || !words) return;
  g.save();
  g.globalAlpha = alpha;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  g.font = `900 ${size}px "Arial Black", Arial`;
  g.translate(x, y);
  const fit = Math.min(1 + pop, 1000 / g.measureText(words).width);
  g.scale(fit, fit);
  g.lineWidth = size * 0.17;
  g.strokeStyle = '#1a2340';
  g.strokeText(words, 0, 0);
  g.fillStyle = fill;
  g.fillText(words, 0, 0);
  g.restore();
}
const popped = (d) => 0.28 * Math.exp(-Math.max(0, d) * 10);
function picture(t) {
  drawAll(t);
  g.drawImage(renderer.domElement, 0, 0);
  const title = t < 2 ? 1 - smooth(1.7, 1.85, t) : smooth(SECONDS - 0.3, SECONDS - 0.12, t);
  text('SHE PULLED', W / 2, 225, 118, '#ffffff', { alpha: title });
  text('ONE THREAD', W / 2, 350, 118, '#ffd23c', { alpha: title });
  for (const [i, p] of PULLS.entries()) {
    if (!i || !p.word) continue;
    const until = Math.min(p.to + 0.75, (PULLS[i + 1]?.at ?? REWIND + 0.25) - 0.25);
    if (t >= p.at && t < until)
      text(p.word, W / 2, 270, 150, '#ffffff', {
        pop: popped(t - p.at),
        alpha: 1 - smooth(until - 0.12, until, t),
      });
  }
}

window.seconds = SECONDS;
window.piece = 240;
window.still = (t) => {
  picture(t);
  return canvas.toDataURL('image/jpeg', 0.92).split(',')[1];
};
window.thumbnail = () => window.still(4.2);
recorder(canvas, picture);
window.ready = true;
