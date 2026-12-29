/** What the ball eats. Everything stands on 0, is one unit tall and looks towards -x, where the ball comes from. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { taxi } from '/domino/city.js';
import { hash, meals } from './model.mjs';

const c = new THREE.Color();
const SNOW = '#f8fbff';
/** Paints a shape; all painted shapes of a thing become one. */
const paint = (g, color) => {
  const one = g.index ? g.toNonIndexed() : g;
  const n = one.attributes.position.count;
  const list = new Float32Array(n * 3);
  c.set(color);
  for (let i = 0; i < n; i++) list.set([c.r, c.g, c.b], i * 3);
  one.setAttribute('color', new THREE.BufferAttribute(list, 3));
  one.deleteAttribute('uv');
  return one;
};
const box = (w, h, d, x, y, z, color) =>
  paint(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z), color);
const tube = (a, b, h, x, y, z, color, n = 24) =>
  paint(new THREE.CylinderGeometry(a, b, h, n).translate(x, y + h / 2, z), color);
const ball = (r, x, y, z, color, sx = 1, sy = 1, sz = 1) =>
  paint(new THREE.SphereGeometry(r, 32, 22).scale(sx, sy, sz).translate(x, y, z), color);
const stick = (from, to, r, color) => {
  const [a, b] = [new THREE.Vector3(...from), new THREE.Vector3(...to)];
  const way = b.clone().sub(a);
  const g = new THREE.CylinderGeometry(r * 0.75, r, way.length(), 10);
  g.applyQuaternion(
    new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.normalize()),
  );
  return paint(g.translate(...a.add(b).multiplyScalar(0.5).toArray()), color);
};
/** A roof: a lying prism along x. */
const roof = (long, high, wide, x, y, z, color) => {
  const s = new THREE.Shape();
  s.moveTo(-wide / 2, 0);
  s.lineTo(wide / 2, 0);
  s.lineTo(0, high);
  return paint(
    new THREE.ExtrudeGeometry(s, { depth: long, bevelEnabled: false })
      .rotateY(Math.PI / 2)
      .translate(x - long / 2, y, z),
    color,
  );
};
const thing = (parts, tall, glow) => {
  const g = mergeGeometries(parts);
  g.scale(1 / tall, 1 / tall, 1 / tall);
  g.computeVertexNormals();
  const m = new THREE.Mesh(
    g,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62 }),
  );
  m.castShadow = m.receiveShadow = true;
  if (!glow) return m;
  const l = mergeGeometries(glow);
  l.scale(1 / tall, 1 / tall, 1 / tall);
  const all = new THREE.Group();
  all.add(
    m,
    new THREE.Mesh(
      l,
      new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(2.4, 2.4, 2.4) }),
    ),
  );
  return all;
};

function mitten() {
  const red = '#d8302f';
  return thing(
    [
      ball(0.5, 0, 0.42, 0.35, red, 0.75, 0.8, 1.25),
      ball(0.22, 0.05, 0.42, -0.02, red, 0.9, 0.9, 1.9),
      ball(0.2, -0.05, 0.36, 0.72, red, 1, 1, 1.5),
      tube(0.36, 0.38, 0.34, 0, 0, 0, SNOW)
        .rotateX(Math.PI / 2)
        .translate(0, 0.4, -0.72),
    ],
    1,
  );
}
export function duck() {
  const yellow = '#ffd21f';
  return thing(
    [
      ball(0.42, 0.04, 0.32, 0, yellow, 1.15, 0.78, 0.9),
      paint(new THREE.ConeGeometry(0.2, 0.42, 20).rotateZ(-0.9).translate(0.5, 0.52, 0), yellow),
      ball(0.28, -0.24, 0.74, 0, yellow),
      ball(0.13, -0.53, 0.7, 0, '#ff7a1c', 1.15, 0.42, 1),
      ball(0.045, -0.45, 0.83, 0.13, '#111111'),
      ball(0.045, -0.45, 0.83, -0.13, '#111111'),
      ball(0.2, 0.08, 0.38, 0.36, '#f4b400', 1.3, 0.8, 0.4),
      ball(0.2, 0.08, 0.38, -0.36, '#f4b400', 1.3, 0.8, 0.4),
    ],
    1.02,
  );
}
function gnome() {
  const skin = '#f0b48c';
  return thing(
    [
      tube(0.22, 0.34, 0.62, 0, 0.06, 0, '#2f6fc0'),
      tube(0.335, 0.345, 0.09, 0, 0.2, 0, '#2a2220'),
      ball(0.15, -0.16, 0.08, 0.15, '#2a2220', 1.5, 0.7, 0.9),
      ball(0.15, -0.16, 0.08, -0.15, '#2a2220', 1.5, 0.7, 0.9),
      ball(0.2, 0, 0.78, 0, skin),
      ball(0.2, -0.09, 0.62, 0, '#ffffff', 0.85, 1.25, 1),
      ball(0.06, -0.21, 0.78, 0, '#e8836a'),
      ball(0.026, -0.18, 0.86, 0.075, '#111111'),
      ball(0.026, -0.18, 0.86, -0.075, '#111111'),
      paint(new THREE.ConeGeometry(0.23, 0.62, 28).translate(0, 1.2, 0), '#d92f28'),
      stick([0, 0.6, 0.2], [-0.2, 0.36, 0.34], 0.07, '#2f6fc0'),
      stick([0, 0.6, -0.2], [-0.2, 0.36, -0.34], 0.07, '#2f6fc0'),
    ],
    1.5,
  );
}
function sled() {
  const [red, wood] = ['#c92a2a', '#c98a4a'];
  const runner = (z) => [
    stick([-0.85, 0.05, z], [0.7, 0.05, z], 0.035, red),
    stick([-0.85, 0.05, z], [-1.02, 0.2, z], 0.035, red),
    stick([-1.02, 0.2, z], [-0.95, 0.42, z], 0.035, red),
    stick([-0.5, 0.05, z], [-0.5, 0.36, z], 0.03, red),
    stick([0.45, 0.05, z], [0.45, 0.36, z], 0.03, red),
  ];
  return thing(
    [
      ...runner(-0.3),
      ...runner(0.3),
      ...[-0.28, -0.095, 0.095, 0.28].map((z) => box(1.5, 0.05, 0.15, -0.05, 0.36, z, wood)),
      box(0.5, 0.42, 0.42, 0.1, 0.42, 0, '#2c9a5b'),
      box(0.52, 0.43, 0.09, 0.1, 0.42, 0, '#ffd23c'),
      box(0.09, 0.43, 0.44, 0.1, 0.42, 0, '#ffd23c'),
      ball(0.1, 0.1, 0.9, 0.09, '#ffd23c', 0.6, 0.7, 1.2),
      ball(0.1, 0.1, 0.9, -0.09, '#ffd23c', 0.6, 0.7, 1.2),
    ],
    1,
  );
}
function snowman() {
  const coal = '#15161a';
  const face = [];
  for (const z of [-0.12, 0.12]) face.push(ball(0.055, -0.27, 1.62, z, coal, 0.6, 1.25, 1));
  // He sees it coming.
  face.push(ball(0.075, -0.295, 1.36, 0, coal, 0.5, 1.2, 1));
  for (const y of [0.75, 0.95, 1.13]) face.push(ball(0.045, -0.41 + (y - 0.75) * 0.09, y, 0, coal));
  return thing(
    [
      ball(0.52, 0, 0.42, 0, SNOW),
      ball(0.4, 0, 1.0, 0, SNOW),
      ball(0.31, 0, 1.5, 0, SNOW),
      ...face,
      paint(
        new THREE.ConeGeometry(0.055, 0.36, 16).rotateZ(Math.PI / 2).translate(-0.44, 1.5, 0),
        '#ff7a1c',
      ),
      stick([0, 1.1, 0.34], [-0.1, 1.62, 0.86], 0.03, '#5b3a22'),
      stick([0, 1.1, -0.34], [-0.1, 1.62, -0.86], 0.03, '#5b3a22'),
      stick([-0.07, 1.48, 0.72], [-0.05, 1.68, 0.66], 0.02, '#5b3a22'),
      stick([-0.07, 1.48, -0.72], [-0.05, 1.68, -0.66], 0.02, '#5b3a22'),
      paint(
        new THREE.TorusGeometry(0.29, 0.075, 14, 36).rotateX(Math.PI / 2).translate(0, 1.27, 0),
        '#d92f28',
      ),
      box(0.05, 0.42, 0.14, -0.35, 0.86, 0.16, '#d92f28'),
      tube(0.33, 0.33, 0.04, 0, 1.75, 0, coal),
      tube(0.22, 0.22, 0.32, 0, 1.79, 0, coal),
      tube(0.225, 0.225, 0.07, 0, 1.8, 0, '#d92f28'),
    ],
    2.12,
  );
}
/** Firs: `lights` hangs glowing balls into it. */
function fir(lights) {
  const parts = [tube(0.05, 0.07, 0.2, 0, 0, 0, '#5a3a24', 10)];
  const glow = [];
  const colours = ['#ff4040', '#ffc62e', '#4aa8ff', '#ff62c0', '#ffffff'];
  for (let i = 0; i < 5; i++) {
    const [y, r] = [0.14 + i * 0.155, 0.29 * (1 - i * 0.165)];
    const cone = new THREE.ConeGeometry(r, 0.3, 13, 1).rotateY(i * 0.7).translate(0, y + 0.15, 0);
    parts.push(paint(cone, i % 2 ? '#1f5c3a' : '#246b42'));
    // Snow lies on the upper half of every branch.
    parts.push(
      paint(
        new THREE.ConeGeometry(r * 0.66, 0.2, 13, 1)
          .rotateY(i * 0.7 + 0.2)
          .translate(0, y + 0.215, 0),
        SNOW,
      ),
    );
    if (lights)
      for (let k = 0; k < 9 - i; k++) {
        const a = (k / (9 - i)) * Math.PI * 2 + i;
        glow.push(
          ball(
            0.02,
            Math.cos(a) * r * 0.93,
            y + 0.03,
            Math.sin(a) * r * 0.93,
            colours[(k + i) % 5],
          ),
        );
      }
  }
  if (lights) glow.push(ball(0.045, 0, 1.0, 0, '#ffc62e'));
  return thing(parts, 1, lights ? glow : undefined);
}
/** A wooden house in deep snow; the lights are on. */
function hut(wide, deep, floors, wall) {
  const parts = [];
  const glow = [];
  const h = floors * 2.7;
  parts.push(box(deep, h, wide, 0, 0, 0, wall));
  for (let y = 0.4; y < h; y += 0.45)
    parts.push(box(deep + 0.08, 0.09, wide + 0.08, 0, y, 0, '#4a2a16'));
  parts.push(roof(deep + 1.2, wide * 0.52, wide + 1.8, 0, h, 0, '#5a3520'));
  parts.push(roof(deep + 1.5, wide * 0.52, wide + 2.2, 0, h + 0.42, 0, SNOW));
  parts.push(box(1, wide * 0.62, 1, deep * 0.2, h, wide * 0.24, '#8d5040'));
  parts.push(box(1.25, 0.35, 1.25, deep * 0.2, h + wide * 0.62, wide * 0.24, SNOW));
  for (let f = 0; f < floors; f++)
    for (let k = -1; k <= 1; k++) {
      const z = (k * wide) / 3.1;
      if (f === 0 && k === 0) {
        parts.push(box(0.14, 2, 1.15, -deep / 2 - 0.04, 0, z, '#b8322c'));
        continue;
      }
      parts.push(box(0.12, 1.45, 1.35, -deep / 2 - 0.03, f * 2.7 + 0.72, z, '#f4ead8'));
      glow.push(box(0.12, 1.1, 1.0, -deep / 2 - 0.07, f * 2.7 + 0.9, z, '#ffb545'));
    }
  if (floors > 1) parts.push(box(1.1, 0.16, wide * 0.94, -deep / 2 - 0.5, 2.6, 0, '#6b4026'));
  return thing(parts, h + wide * 0.62 + 0.42, glow);
}
function church() {
  const [wall, slate] = ['#efe6d4', '#5a6b7c'];
  const glow = [];
  for (const y of [5, 13]) glow.push(box(0.4, y === 5 ? 3.4 : 2.6, 1.8, -10.6, y, 0, '#ffb545'));
  return thing(
    [
      box(16, 10, 10, 2.5, 0, 0, wall),
      roof(16.6, 6.4, 11.6, 2.5, 10, 0, slate),
      roof(16.8, 6.4, 12, 2.5, 10.6, 0, SNOW),
      box(7, 21, 7, -7, 0, 0, wall),
      box(7.8, 0.7, 7.8, -7, 21, 0, SNOW),
      paint(
        new THREE.ConeGeometry(5.2, 13.5, 4).rotateY(Math.PI / 4).translate(-7, 28.4, 0),
        slate,
      ),
      paint(
        new THREE.ConeGeometry(3.4, 8.2, 4).rotateY(Math.PI / 4 + 0.02).translate(-7, 31.4, 0),
        SNOW,
      ),
      box(0.35, 3, 0.35, -7, 35, 0, '#d8a93a'),
      box(0.35, 0.35, 1.7, -7, 36.6, 0, '#d8a93a'),
      box(0.3, 3.4, 2.4, -10.55, 0, 0, '#7a3f22'),
    ],
    38,
    glow,
  );
}
function cab() {
  const t = taxi();
  t.rotation.y = 0;
  t.scale.setScalar(1 / 1.74);
  const all = new THREE.Group();
  all.add(t);
  const lid = new THREE.Mesh(
    new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.42, 0.1, 0.42),
    new THREE.MeshStandardMaterial({ color: SNOW, roughness: 0.8 }),
  );
  lid.position.set(0.12, 0.86, 0);
  lid.castShadow = true;
  all.add(lid);
  return all;
}
const MAKE = {
  mitten,
  duck,
  gnome,
  sled,
  snowman,
  tree: () => fir(true),
  taxi: cab,
  cabin: () => hut(7.2, 6.4, 1, '#8a5530'),
  chalet: () => hut(11, 9, 2, '#a56a3a'),
  church,
};
export const dishes = meals.map((m) => ({ ...m, mesh: MAKE[m.id]() }));

function rock() {
  const g = new THREE.IcosahedronGeometry(1, 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const k = 0.8 + 0.3 * hash(Math.round(x * 50), Math.round(y * 50) + Math.round(z * 50) * 3);
    p.setXYZ(i, x * k * 0.72, y * k * 0.62 + 0.3, z * k * 0.62);
  }
  const snow = new THREE.SphereGeometry(0.6, 20, 12, 0, 7, 0, 1.4)
    .scale(1, 0.55, 0.9)
    .translate(0, 0.62, 0);
  return thing([paint(g, '#6c7280'), paint(snow, SNOW)], 1);
}
/** 1 x 1 x 1; stretched to its size, so the windows are drawn in the shader. metre: metres per unit there. */
export function block(metre = 1) {
  const wall = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6 });
  wall.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vW, vN2; varying float vS;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vW = position*vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz)); vN2 = normal; vS = float(gl_InstanceID);`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vW, vN2; varying float vS; float lamp;
        float r2(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        { vec2 q=vec2(abs(vN2.x)>.5?vW.z:vW.x, vW.y)*${metre.toFixed(1)}/vec2(5.2,7.); vec2 f=fract(q), w=fwidth(q); vec2 e=max(w,vec2(.03));
          vec2 m=smoothstep(vec2(.16)-e,vec2(.16)+e,f)*(1.-smoothstep(vec2(.84)-e,vec2(.84)+e,f));
          float far=clamp(max(w.x,w.y)*1.3-.3,0.,1.); float pane=mix(m.x*m.y,.46,far)*step(abs(vN2.y),.5);
          lamp=mix(step(.66,r2(floor(q)+vS*7.)),.3,far)*pane;
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.06,.12,.24),pane*.85);
          if(vN2.y>.5) diffuseColor.rgb=vec3(.95,.97,1.); }`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        'totalEmissiveRadiance += vec3(1.,.66,.28)*lamp*.9;',
      );
  };
  const m = new THREE.Mesh(
    // A tower gets narrower twice and carries a mast.
    mergeGeometries(
      [
        [1, 0.62, 0],
        [0.74, 0.26, 0.62],
        [0.46, 0.08, 0.88],
        [0.05, 0.12, 0.94],
      ].map(([w, h, y]) => new THREE.BoxGeometry(w, h, w).translate(0, y + h / 2, 0)),
    ),
    wall,
  );
  return m;
}
export const TINT = ['#e8b45a', '#d0563c', '#4f8fd0', '#2f5f9e', '#f0dcc0', '#3fa7a0'];
export const DOZEN = {
  rock: rock(),
  pine: fir(false),
  cabin: hut(7.2, 6.4, 1, '#94603a'),
  block: block(),
};
