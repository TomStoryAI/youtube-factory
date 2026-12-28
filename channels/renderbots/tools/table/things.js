/** Everything the cat pushes: whole, and in the pieces it breaks into. Each is about one unit tall, its middle is 0. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { hash, house } from '/domino/city.js';
import { earthMap } from './earth.js';
import { FLOOR, TABLE } from './model.mjs';

const v = (x, y, z) => new THREE.Vector3(x, y, z);
const std = (color, more = {}) =>
  new THREE.MeshPhysicalMaterial({ color, roughness: 0.5, ...more });
const mesh = (g, m) => {
  const o = new THREE.Mesh(g, m);
  o.castShadow = o.receiveShadow = true;
  return o;
};
const group = (...parts) => new THREE.Group().add(...parts);
const block = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const round = (w, h, d, r, x = 0, y = 0, z = 0) =>
  new RoundedBoxGeometry(w, h, d, 5, r).translate(x, y, z);
const pipe = (a, b, h, x = 0, y = 0, z = 0, n = 48) =>
  new THREE.CylinderGeometry(a, b, h, n).translate(x, y, z);
const one = (list) => mergeGeometries(list.map((g) => (g.index ? g.toNonIndexed() : g)));
const paint = (w, h, draw) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 12;
  return t;
};
const lit = (map, power = 1) =>
  new THREE.MeshPhysicalMaterial({
    color: '#000',
    emissive: '#fff',
    emissiveMap: map,
    emissiveIntensity: power,
    roughness: 0.12,
    clearcoat: 1,
  });
const glassy = (color, opacity) =>
  new THREE.MeshPhysicalMaterial({
    color,
    transparent: true,
    opacity,
    roughness: 0.04,
    clearcoat: 1,
    envMapIntensity: 2.2,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

/** Flat splinters of a sheet of glass. */
const splinter = (i, size) => {
  const s = new THREE.Shape();
  for (let k = 0; k < 3 + (i % 2); k++) {
    const a = ((k + hash(i, k) * 0.6) / (3 + (i % 2))) * Math.PI * 2;
    const r = size * (0.5 + 0.7 * hash(i, k + 9));
    if (k) s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    else s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  return new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false });
};
function cracks(g, w, x, y) {
  g.lineCap = 'round';
  for (const [colour, wide] of [
    ['rgba(0,0,0,.75)', 9],
    ['rgba(255,255,255,.95)', 4],
  ]) {
    g.strokeStyle = colour;
    for (let i = 0; i < 17; i++) {
      const a = (i / 17) * Math.PI * 2 + hash(i, 5) * 0.3;
      let [px, py] = [x, y];
      g.lineWidth = wide;
      g.beginPath();
      g.moveTo(px, py);
      for (let k = 1; k < 9; k++) {
        const b = a + (hash(i, k) - 0.5) * 0.7;
        px += Math.cos(b) * w * 0.12;
        py += Math.sin(b) * w * 0.12;
        g.lineTo(px, py);
      }
      g.stroke();
    }
    for (const r of [0.09, 0.2, 0.36]) {
      g.beginPath();
      for (let k = 0; k <= 17; k++) {
        const a = (k / 17) * Math.PI * 2;
        const q = r * w * (0.8 + 0.4 * hash(k % 17, r * 50));
        g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
      }
      g.lineWidth = wide * 0.7;
      g.stroke();
    }
  }
}

function glass() {
  const wall = [
    [0, -0.34],
    [0.2, -0.34],
    [0.215, -0.32],
    [0.26, 0.36],
    [0.245, 0.36],
    [0.2, -0.27],
    [0, -0.27],
  ];
  const cup = new THREE.Mesh(
    new THREE.LatheGeometry(
      wall.map((p) => new THREE.Vector2(...p)),
      64,
    ),
    glassy('#d8f1f6', 0.2),
  );
  const water = new THREE.Mesh(pipe(0.236, 0.2, 0.46, 0, -0.03), glassy('#0f74c8', 0.85));
  const top = new THREE.Mesh(
    new THREE.CircleGeometry(0.236, 48).rotateX(-Math.PI / 2).translate(0, 0.2, 0),
    glassy('#8fdcff', 0.85),
  );
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(0.253, 0.009, 10, 64).rotateX(Math.PI / 2).translate(0, 0.36, 0),
    glassy('#ffffff', 0.85),
  );
  water.material.envMapIntensity = 0.3;
  water.material.side = THREE.FrontSide;
  water.renderOrder = 1;
  top.renderOrder = 2;
  cup.renderOrder = 3;
  rim.renderOrder = 4;
  const pieces = [];
  for (let i = 0; i < 46; i++)
    pieces.push({
      mesh: mesh(splinter(i, 0.085), glassy('#dff6fb', 0.62)),
      wide: 0.25,
      power: 2.6,
      flat: true,
    });
  for (let i = 0; i < 60; i++)
    pieces.push({
      mesh: mesh(
        new THREE.SphereGeometry(0.018 + 0.035 * hash(i, 3), 14, 10),
        glassy('#6cc6f0', 0.8),
      ),
      wide: 0.2,
      power: 3.2,
      sinks: true,
    });
  return { whole: group(water, top, cup, rim), pieces, puddle: '#58b4e2' };
}
function phone() {
  const screen = (broken) =>
    paint(512, 1080, (g, w, h) => {
      const f = g.createLinearGradient(0, 0, w, h);
      f.addColorStop(0, '#ff7eb3');
      f.addColorStop(0.5, '#7a5cff');
      f.addColorStop(1, '#22c1ee');
      g.fillStyle = f;
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#fff';
      g.textAlign = 'center';
      g.font = '700 130px Arial';
      g.fillText('9:41', w / 2, 240);
      const tint = [
        '#ffcf33',
        '#34c759',
        '#ff3b30',
        '#0a84ff',
        '#ffffff',
        '#ff9f0a',
        '#5e5ce6',
        '#30d5c8',
      ];
      for (let i = 0; i < 16; i++) {
        g.fillStyle = tint[(i * 3) % 8];
        g.beginPath();
        g.roundRect(48 + (i % 4) * 110, 430 + Math.floor(i / 4) * 140, 84, 84, 20);
        g.fill();
      }
      g.fillStyle = '#000';
      g.beginPath();
      g.roundRect(w / 2 - 70, 26, 140, 40, 20);
      g.fill();
      if (broken) {
        g.fillStyle = 'rgba(0,0,0,.35)';
        g.fillRect(0, 0, w, h);
        cracks(g, w, 330, 700);
      }
    });
  const face = () => new THREE.PlaneGeometry(0.44, 0.93).translate(0, 0, 0.0262);
  const body = () =>
    mesh(round(0.48, 0.98, 0.05, 0.024), std('#23252b', { metalness: 0.8, roughness: 0.25 }));
  const pieces = [];
  for (let i = 0; i < 26; i++)
    pieces.push({
      mesh: mesh(splinter(i, 0.04), glassy('#cfe6ff', 0.8)),
      wide: 0.3,
      power: 2,
      flat: true,
    });
  return {
    whole: group(body(), mesh(face(), lit(screen(false), 1.1))),
    rest: {
      body: group(body(), mesh(face(), lit(screen(true), 0.8))),
      stand: 0.16,
      lie: -1.5,
      low: 0.04,
    },
    pieces,
  };
}
function screen() {
  const show = (broken) =>
    paint(1024, 600, (g, w, h) => {
      const f = g.createLinearGradient(0, 0, 0, h);
      f.addColorStop(0, '#2aa7ff');
      f.addColorStop(1, '#bdf0ff');
      g.fillStyle = f;
      g.fillRect(0, 0, w, h);
      // It is watching birds.
      g.fillStyle = '#5bbf4a';
      g.fillRect(0, 470, w, 130);
      g.fillStyle = '#ffd23c';
      g.beginPath();
      g.arc(850, 130, 66, 0, 7);
      g.fill();
      for (const [x, y, s, c] of [
        [300, 330, 1.5, '#ff4d4d'],
        [620, 270, 1.1, '#ffd000'],
        [800, 420, 0.9, '#7a5cff'],
      ]) {
        g.save();
        g.translate(x, y);
        g.scale(s, s);
        g.fillStyle = c;
        g.beginPath();
        g.ellipse(0, 0, 70, 50, 0, 0, 7);
        g.arc(58, -40, 34, 0, 7);
        g.fill();
        g.beginPath();
        g.moveTo(-10, -10);
        g.lineTo(-80, -90);
        g.lineTo(30, -30);
        g.fill();
        g.fillStyle = '#ff9f0a';
        g.beginPath();
        g.moveTo(88, -48);
        g.lineTo(122, -36);
        g.lineTo(86, -26);
        g.fill();
        g.fillStyle = '#fff';
        g.beginPath();
        g.arc(68, -48, 11, 0, 7);
        g.fill();
        g.fillStyle = '#000';
        g.beginPath();
        g.arc(71, -48, 6, 0, 7);
        g.fill();
        g.restore();
      }
      if (!broken) return;
      g.fillStyle = 'rgba(4,4,10,.86)';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 70; i++) {
        g.fillStyle = ['#ff2a6d', '#05ffa1', '#01cdfe', '#fff', '#b967ff'][i % 5];
        g.globalAlpha = 0.85;
        g.fillRect(hash(i, 1) * w, 0, 2 + hash(i, 2) * 9, h * (0.3 + 0.7 * hash(i, 4)));
      }
      g.globalAlpha = 1;
      cracks(g, w * 0.8, 390, 330);
    });
  const face = () => new THREE.PlaneGeometry(1.24, 0.7).translate(0, 0.07, 0.034);
  const body = () =>
    mesh(
      one([
        round(1.32, 0.78, 0.06, 0.02, 0, 0.07),
        block(0.1, 0.12, 0.05, 0, -0.36),
        round(0.5, 0.035, 0.18, 0.015, 0, -0.42),
      ]),
      std('#15161a', { roughness: 0.3 }),
    );
  const pieces = [];
  for (let i = 0; i < 40; i++)
    pieces.push({
      mesh: mesh(splinter(i, 0.06), glassy('#a9b8d8', 0.85)),
      wide: 0.55,
      power: 2.4,
      flat: true,
    });
  return {
    whole: group(body(), mesh(face(), lit(show(false), 1.05))),
    rest: {
      body: group(body(), mesh(face(), lit(show(true), 1.2))),
      stand: 0.5,
      lie: -0.42,
      low: 0.4,
    },
    pieces,
    sparks: 40,
  };
}
function car() {
  const side = new THREE.Shape();
  // Nose at the right; the car looks at the viewer.
  [
    [-0.98, -0.1],
    [-1, 0.06],
    [-0.86, 0.13],
    [-0.5, 0.15],
    [-0.18, 0.3],
    [0.2, 0.3],
    [0.52, 0.1],
    [0.92, 0.01],
    [1, -0.07],
    [0.96, -0.12],
  ].forEach(([x, y], i) => {
    if (i) side.lineTo(x, y);
    else side.moveTo(x, y);
  });
  const cut = { bevelEnabled: true, bevelSize: 0.035, bevelThickness: 0.06, bevelSegments: 6 };
  const body = new THREE.ExtrudeGeometry(side, { depth: 0.66, ...cut }).translate(0, 0, -0.33);
  const at = body.attributes.position;
  // Narrow roof, wide hips.
  for (let i = 0; i < at.count; i++)
    if (at.getY(i) > 0.1) at.setZ(i, at.getZ(i) * (1 - (at.getY(i) - 0.1) * 1.15));
  body.computeVertexNormals();
  const pane = new THREE.Shape();
  [
    [-0.42, 0.155],
    [-0.16, 0.275],
    [0.18, 0.275],
    [0.46, 0.125],
  ].forEach(([x, y], i) => {
    if (i) pane.lineTo(x, y);
    else pane.moveTo(x, y);
  });
  const window = new THREE.ExtrudeGeometry(pane, { depth: 0.665, bevelEnabled: false }).translate(
    0,
    0,
    -0.3325,
  );
  const front = new THREE.BufferGeometry();
  const p = [
    [0.22, 0.342, -0.24],
    [0.22, 0.342, 0.24],
    [0.54, 0.142, 0.31],
    [0.54, 0.142, -0.31],
  ];
  front.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      [0, 1, 2, 0, 2, 3].flatMap((i) => p[i]),
      3,
    ),
  );
  front.computeVertexNormals();
  const red = std('#e3141c', {
    roughness: 0.22,
    metalness: 0.25,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
  });
  const dark = std('#0d1016', { roughness: 0.08, clearcoat: 1, side: THREE.DoubleSide });
  const turn = (o) => {
    o.rotation.y = -Math.PI / 2;
    return group(o);
  };
  const wheel = () =>
    group(
      mesh(
        new THREE.CylinderGeometry(0.155, 0.155, 0.13, 40).rotateX(Math.PI / 2),
        std('#141416', { roughness: 0.8 }),
      ),
      mesh(
        new THREE.CylinderGeometry(0.1, 0.1, 0.14, 5).rotateX(Math.PI / 2),
        std('#d6dae2', { metalness: 0.9, roughness: 0.2 }),
      ),
    );
  const shell = () =>
    group(
      mesh(body, red),
      mesh(window, dark),
      mesh(front, dark),
      mesh(
        one([
          block(0.05, 0.05, 0.6, 1.02, -0.1),
          block(0.28, 0.03, 0.74, -0.9, 0.24),
          block(0.04, 0.1, 0.04, -0.88, 0.18, 0.25),
          block(0.04, 0.1, 0.04, -0.88, 0.18, -0.25),
        ]),
        dark,
      ),
      mesh(
        one([-0.25, 0.25].map((z) => round(0.16, 0.035, 0.13, 0.015, 0.88, 0.055, z))),
        std('#fff', { emissive: '#fff3cf', emissiveIntensity: 1.8 }),
      ),
    );
  const places = [
    [0.6, 0.32],
    [0.6, -0.32],
    [-0.6, 0.32],
    [-0.6, -0.32],
  ];
  const full = shell();
  for (const [x, z] of places) {
    const w = wheel();
    w.position.set(x, -0.1, z);
    full.add(w);
  }
  const wreck = shell();
  wreck.traverse((o) => {
    if (!o.isMesh) return;
    o.geometry = o.geometry.clone();
    const q = o.geometry.attributes.position;
    for (let i = 0; i < q.count; i++) {
      const [x, y, z] = [q.getX(i), q.getY(i), q.getZ(i)];
      const c = Math.max(0, x - 0.1);
      q.setXYZ(
        i,
        x - c * 0.5,
        y + c * 0.16 * Math.sin(z * 17 + x * 9) + c * 0.12,
        z * (1 + c * 0.25) + c * 0.07 * Math.sin(x * 31),
      );
    }
    o.geometry.computeVertexNormals();
  });
  const pieces = places.map(() => ({ mesh: turn(wheel()), wide: 0.3, power: 2.4, rolls: 0.15 }));
  for (let i = 0; i < 24; i++)
    pieces.push({
      mesh: mesh(splinter(i, 0.07), i % 3 ? red : dark),
      wide: 0.4,
      power: 2.7,
      flat: true,
    });
  const a = turn(full);
  const b = turn(wreck);
  a.scale.setScalar(0.78);
  b.scale.setScalar(0.78);
  return {
    whole: group(a),
    rest: { body: group(b), stand: 1.75, lie: 0.12, low: 0.2 },
    pieces,
    sparks: 60,
    smoke: '#6b6b70',
  };
}
function home() {
  const make = () => {
    const h = house('#f3dfb8');
    h.scale.setScalar(0.107);
    h.position.y = -0.5;
    return group(h);
  };
  const wall = std('#f3dfb8');
  const roof = std('#8d3b2c', { flatShading: true });
  const pieces = [];
  for (let i = 0; i < 70; i++) {
    const s = 0.06 + 0.13 * hash(i, 1) ** 2;
    pieces.push({
      mesh: mesh(block(s * 1.6, s, s * 0.8), i % 5 === 0 ? std('#fff') : i % 3 ? wall : roof),
      wide: 0.45,
      power: 1.9,
      flat: true,
      high: 0.6,
    });
  }
  const lid = mesh(new THREE.ConeGeometry(0.62, 0.36, 4), roof);
  pieces.push({ mesh: lid, wide: 0.02, power: 0.9, high: 0.6, rest: 0.16 });
  return { whole: make(), pieces, smoke: '#e6d3b4', dust: 26 };
}
export function rocketBody() {
  const white = std('#f7f8fb', { roughness: 0.28, clearcoat: 0.7 });
  const red = std('#e8332a', { roughness: 0.3, clearcoat: 0.7 });
  const dark = std('#20242c', { metalness: 0.6, roughness: 0.3 });
  const nose = [];
  for (let i = 0; i <= 14; i++)
    nose.push(
      new THREE.Vector2(0.15 * Math.cos((i / 14) * Math.PI * 0.5) ** 0.8, 0.3 + 0.35 * (i / 14)),
    );
  const fin = new THREE.Shape();
  [
    [0.13, -0.25],
    [0.34, -0.5],
    [0.34, -0.63],
    [0.13, -0.5],
  ].forEach(([x, y], i) => {
    if (i) fin.lineTo(x, y);
    else fin.moveTo(x, y);
  });
  const fins = [0, 1, 2].map((i) =>
    new THREE.ExtrudeGeometry(fin, { depth: 0.03, bevelSize: 0.008, bevelThickness: 0.008 })
      .translate(0, 0, -0.015)
      .rotateY((i / 3) * Math.PI * 2 + Math.PI / 6),
  );
  return group(
    mesh(pipe(0.15, 0.15, 0.82, 0, -0.11), white),
    mesh(new THREE.LatheGeometry(nose, 48), red),
    mesh(one([pipe(0.153, 0.153, 0.05, 0, 0.24), pipe(0.153, 0.153, 0.04, 0, -0.34)]), red),
    mesh(one(fins), red),
    mesh(pipe(0.07, 0.115, 0.12, 0, -0.58), dark),
    mesh(new THREE.TorusGeometry(0.062, 0.016, 12, 32).translate(0, 0.08, 0.148), dark),
    mesh(
      new THREE.SphereGeometry(0.058, 24, 16).scale(1, 1, 0.35).translate(0, 0.08, 0.148),
      std('#58c8ff', { roughness: 0.05, clearcoat: 1 }),
    ),
  );
}
function tower() {
  const marble = std('#fbf3e2', { roughness: 0.55 });
  const shade = std('#a08f78', { roughness: 0.9 });
  const tier = (r, h) => {
    const list = [
      pipe(r, r, h * 0.12, 0, h * 0.44, 0, 40),
      pipe(r * 1.03, r * 1.03, h * 0.07, 0, -h * 0.465, 0, 40),
    ];
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      list.push(pipe(0.011, 0.013, h * 0.86, Math.cos(a) * r * 0.93, 0, Math.sin(a) * r * 0.93, 8));
    }
    return group(
      mesh(one(list), marble),
      mesh(pipe(r * 0.74, r * 0.74, h * 0.96, 0, 0, 0, 32), shade),
    );
  };
  const whole = new THREE.Group();
  const pieces = [];
  const sizes = [[0.235, 0.2], ...Array.from({ length: 6 }, () => [0.215, 0.132]), [0.15, 0.16]];
  let y = -0.6;
  for (const [r, h] of sizes) {
    const a = tier(r, h);
    a.position.y = y + h / 2;
    whole.add(a);
    pieces.push({
      mesh: tier(r, h),
      from: v(0, y + h / 2, 0),
      wide: 0.05,
      power: 1.5,
      rest: r * 0.9,
      slow: 0.5,
    });
    y += h;
  }
  for (let i = 0; i < 44; i++)
    pieces.push({
      mesh: mesh(block(0.06 + 0.06 * hash(i, 1), 0.05, 0.05), marble),
      wide: 0.35,
      power: 2,
      flat: true,
      high: 0.6,
    });
  const lean = group(whole);
  whole.rotation.z = -0.085;
  return { whole: lean, pieces, smoke: '#efe3cd', dust: 24 };
}
function earth() {
  const { map, rough } = earthMap();
  const ball = mesh(
    new THREE.SphereGeometry(0.5, 96, 64),
    new THREE.MeshPhysicalMaterial({ map, roughnessMap: rough, roughness: 1, clearcoat: 0.25 }),
  );
  // North up, Africa and Europe in front.
  ball.rotation.set(0.3, -1.85, 0, 'XYZ');
  const air = new THREE.Mesh(
    new THREE.SphereGeometry(0.535, 64, 48),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader:
        'varying vec3 n, e; void main(){ n=normalize(normalMatrix*normal); vec4 p=modelViewMatrix*vec4(position,1.); e=normalize(-p.xyz); gl_Position=projectionMatrix*p; }',
      fragmentShader:
        'varying vec3 n, e; void main(){ float d=dot(n,e); gl_FragColor=vec4(vec3(.25,.6,1.4)*smoothstep(0.,.36,d)*pow(1.-d,2.6)*1.6,1.); }',
    }),
  );
  return { whole: group(ball), air, pieces: [] };
}

/** The table itself: legs, apron and a top with real grain. Also as the planks it ends as. */
export const WOOD = () => {
  const m = std('#fff', { roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.3 });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vW;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vW;
        float h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
        float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }`,
      )
      .replace(
        '#include <color_fragment>',
        `vec2 g=vec2(vW.x, vW.z+vW.y*1.7); float k=floor(g.y/.4), f=abs(fract(g.y/.4)-.5);
        float grain=n2(vec2(g.x*2.+k*9.,g.y*26.))*.5+n2(vec2(g.x*7.+k*5.,g.y*120.))*.3+.2*sin(g.y*38.+n2(vec2(g.x*1.1+k*3.,g.y*4.))*8.);
        vec3 w=mix(vec3(.34,.15,.06),vec3(.72,.40,.18),clamp(grain,0.,1.))*(.88+.2*h2(vec2(k,2.)));
        diffuseColor.rgb=pow(w,vec3(2.))*(1.-.7*smoothstep(.485,.497,f));`,
      );
  };
  return m;
};
export function table() {
  const { half, front, back, tall } = TABLE;
  const wood = WOOD();
  const deep = front - back;
  const top = () => mesh(round(half * 2, 0.13, deep, 0.045), wood);
  const leg = () => mesh(new THREE.CylinderGeometry(0.11, 0.075, tall - 0.12, 28), wood);
  const whole = new THREE.Group();
  const plate = top();
  plate.position.set(0, -0.065, (front + back) / 2);
  const apron = mesh(
    one([
      block(half * 1.8, 0.2, 0.06, 0, -0.22, front - 0.16),
      block(0.06, 0.2, deep * 0.9, half - 0.15, -0.22, (front + back) / 2),
      block(0.06, 0.2, deep * 0.9, 0.15 - half, -0.22, (front + back) / 2),
    ]),
    wood,
  );
  whole.add(plate, apron);
  const pieces = [];
  for (const x of [-1, 1])
    for (const z of [front - 0.2, back + 0.2]) {
      const l = leg();
      l.position.set(x * (half - 0.2), FLOOR + (tall - 0.12) / 2, z);
      whole.add(l);
      pieces.push({
        mesh: leg(),
        from: v(x * 0.9, 0.2, 0),
        wide: 0.3,
        power: 2.4,
        flat: true,
        long: true,
      });
    }
  for (const x of [-0.7, 0.72]) {
    const p = mesh(round(half * 0.98, 0.13, deep, 0.045), wood);
    pieces.push({ mesh: p, from: v(x, 0, 0), wide: 0, power: 0.35, plank: x < 0 ? 0.07 : -0.1 });
  }
  return { whole, pieces };
}

export const MAKE = {
  glass,
  phone,
  screen,
  car,
  house: home,
  rocket: () => ({ whole: rocketBody(), pieces: [] }),
  tower,
  earth,
};

/** Ways of the pieces after the crash, worked out once: 90 places a second, with bounces, until all lie still. */
export function scatter(pieces, item, crash, seconds = 3) {
  const turn = new THREE.Quaternion().setFromEuler(new THREE.Euler(crash.rx, 0, 0));
  return pieces.map((p, i) => {
    const r = (k) => hash(i * 3.1 + item.crash * 17, k) - 0.5;
    const from =
      p.from?.clone() ??
      v(r(1) * 2 * p.wide, (r(2) + 0.5) * (p.high ?? item.tall * 0.5), r(3) * 1.4 * p.wide);
    if (!p.high) from.applyQuaternion(turn);
    const at = from.clone().add(v(crash.x, crash.y, crash.z));
    const box = new THREE.Box3().setFromObject(p.mesh).getSize(v(0, 0, 0));
    const low = p.rest ?? p.rolls ?? (p.long ? 0.1 : Math.min(box.x, box.y, box.z) / 2 + 0.004);
    at.y = Math.max(at.y, FLOOR + low);
    const away = v(r(4) * 2, 0, r(5) * 1.1 + 0.12).normalize();
    const speed = p.power * (0.35 + 1.1 * (r(6) + 0.5));
    const go = away.multiplyScalar(speed);
    go.y = p.power * (p.slow ?? 1) * (0.5 + 1.5 * (r(7) + 0.5));
    if (p.plank !== undefined) go.set(p.plank * 3, 0.6, 0);
    const q =
      p.plank === undefined
        ? new THREE.Quaternion().setFromEuler(new THREE.Euler(r(8) * 6, r(9) * 6, r(10) * 6))
        : new THREE.Quaternion();
    if (p.from && p.plank === undefined) q.copy(turn);
    const spin = v(r(11), r(12), r(13)).multiplyScalar(p.plank === undefined ? 26 : 0);
    // How it lies in the end: on its flat side, turned at random.
    const thin =
      box.y <= box.x && box.y <= box.z
        ? new THREE.Quaternion()
        : new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0));
    const lying = new THREE.Quaternion().setFromAxisAngle(v(0, 1, 0), r(14) * 6).multiply(thin);
    if (p.plank !== undefined) lying.setFromEuler(new THREE.Euler(0, p.plank, p.plank * 1.6));
    const way = [];
    const step = 1 / 90;
    let still = 0;
    for (let n = 0; n <= seconds * 90; n++) {
      way.push([at.x, at.y, at.z, ...q.toArray(), p.sinks && still > 0.05 ? 0 : 1]);
      go.y -= 22 * step;
      at.addScaledVector(go, step);
      // Nothing flies back into the table.
      if (at.z < TABLE.front + 0.1 && at.y < 0 && go.z < 0) go.z *= -0.4;
      const w = spin.length();
      if (w > 1e-3)
        q.premultiply(new THREE.Quaternion().setFromAxisAngle(spin.clone().normalize(), w * step));
      if (at.y <= FLOOR + low) {
        at.y = FLOOR + low;
        go.y = go.y < -0.7 ? -go.y * 0.32 : 0;
        const keep = p.rolls ? 0.99 : 0.9;
        go.x *= keep;
        go.z *= keep;
        spin.multiplyScalar(0.8);
        still += step;
        if (p.flat || p.plank !== undefined) q.slerp(lying, Math.min(1, still * 1.6));
      }
    }
    return way;
  });
}
