/** Film 040: where does a cat of a hundred metres sleep? */
import * as THREE from 'three';
import { makeCity, NIGHT, taxi } from '/domino/city.js';
import { makeGround } from '/domino/ground.js';
import { at, ball, box, group, mesh, one, pipe, ring, std, TAU } from '/kit/solids.js';
import { clamp, hash, lerp, show, smooth, studio, v } from '/kit/studio.js';
import { anyCat } from './cats.js';
import {
  BED,
  bounce,
  dusk,
  her,
  kid,
  lamps,
  lids,
  lies,
  nods,
  PLACES,
  ROOF,
  roofTop,
  SCALE,
  SECONDS,
  TALL,
  TIMES,
  TOWER,
} from './model.mjs';
import { stadium, tower } from './places.js';

const s = studio({ fine: 2, more: { logarithmicDepthBuffer: true } });
const { renderer, scene, sun, dome } = s;
const HAZE = new THREE.Color('#e9a98f');
scene.fog = new THREE.Fog(HAZE, 40, 420);
const SUN = v(-0.7, 0.42, 0.62).normalize();
const night = { value: 0 };
const sky = new THREE.Mesh(
  new THREE.SphereGeometry(900, 48, 32),
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false,
    fog: false,
    uniforms: { night, haze: { value: HAZE } },
    vertexShader:
      'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.); }',
    fragmentShader: `varying vec3 d; uniform float night; uniform vec3 haze;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*n(p); p=p*2.03+7.; a*=.5; } return s; }
      float h3(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
      void main(){ vec3 e=normalize(d); float y=max(e.y,0.);
        vec3 c=mix(haze, vec3(.86,.52,.60), smoothstep(.0,.16,y)); c=mix(c, vec3(.36,.36,.72), smoothstep(.12,.5,y)); c=mix(c, vec3(.13,.17,.46), smoothstep(.45,1.,y));
        float cl=smoothstep(.5,.76,fbm(e.xz/(y+.2)*1.4+3.))*smoothstep(.04,.2,y);
        c=mix(c, vec3(1.15,.74,.62), cl*.75);
        vec3 q=e*70., id=floor(q); float a=h3(id); vec3 f=fract(q)-.5-(vec3(h3(id+3.),h3(id+7.),h3(id+11.))-.5)*.6;
        vec3 dark=mix(vec3(.05,.06,.17),vec3(.012,.018,.07),smoothstep(0.,.5,y))+step(.95,a)*exp(-dot(f,f)*150.)*vec3(1.,.95,.85)*2.4*(.4+a);
        gl_FragColor=vec4(mix(c,dark,night),1.); }`,
  }),
);
sky.frustumCulled = false;
sky.renderOrder = -10;
{
  const only = new THREE.Scene();
  only.add(sky);
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(only, 0, 0.1, 1e4).texture;
}
scene.add(sky);
sun.color.set('#ffc79a');
dome.color.set('#b9c6ff');

// ---- The town. `scene` units: she is TALL of them, so one of them is a good five metres.
const HOME = 2000;
const X = HOME * SCALE;
const ground = makeGround({ value: 1 / SCALE }, { shift: HOME, lane: '.001' });
ground.position.set(X, 0, 0);
const shift = new THREE.Group();
shift.position.x = -X;
scene.add(shift);
const near = (x, z) => [(x - HOME) * SCALE, z * SCALE];
const city = makeCity((x, z, r, h) => {
  const [a, b] = near(x, z);
  const wide = r * SCALE;
  // Room for her, and a free view from the roof to her.
  if (Math.hypot(a, b) < 11 + wide) return false;
  for (const [id, r] of [
    ['stadium', 18],
    ['tower', 9],
  ]) {
    const [x0, , z0] = PLACES[id];
    if (Math.hypot(a - x0, b - z0) < r + wide) return false;
    if (b > z0 && b < z0 + 70 && Math.abs(a - x0) < 14 + wide) return h * SCALE < 3;
  }
  if (b > -4 && b < 60 && Math.abs(a) < 9 + wide + Math.max(0, b) * 0.35) return h * SCALE < 3.4;
  return true;
});
city.scale.setScalar(SCALE);
shift.add(ground, city);

// ---- The roof with the little bed.
const roof = new THREE.Group();
roof.position.set(ROOF.x, ROOF.y, ROOF.z);
const planks = one(
  Array.from({ length: 13 }, (_, i) => box(0.47, 0.08, 5.2, 0.015, (i - 6) * 0.49, -0.04, 0.6)),
);
roof.add(
  mesh(planks, std('#a9704a', { roughness: 0.6 })),
  mesh(box(6.6, 9, 5.4, 0.05, 0, -4.6, 0.6), std('#c98d6d', { roughness: 0.9 })),
  ...[-1, 1].map((k) =>
    mesh(box(0.2, 0.2, 5.3, 0.04, k * 3.25, 0.1, 0.6), std('#f0dcc4', { roughness: 0.7 })),
  ),
);
// Windows of the people under the roof; they put out their lights one after the other.
const panes = [];
for (let y = 0; y < 3; y++)
  for (let x = 0; x < 4; x++) {
    const at_ = [(x - 1.5) * 1.5, -1.5 - y * 1.9, 3.3];
    const pane = new THREE.Mesh(
      new THREE.BoxGeometry(0.72, 1.05, 0.06),
      new THREE.MeshBasicMaterial(),
    );
    pane.position.set(...at_);
    panes.push(pane);
    roof.add(
      pane,
      mesh(box(0.92, 1.25, 0.05, 0.02, ...at_), std('#f0dcc4', { roughness: 0.7 })),
      mesh(
        box(1.06, 0.12, 0.26, 0.03, at_[0], at_[1] - 0.68, 3.4),
        std('#f0dcc4', { roughness: 0.7 }),
      ),
    );
  }
const cushion = std('#4fb3ad', { roughness: 0.95, sheen: 1, sheenRoughness: 0.4 });
const bed = group(
  mesh(ring(0.52, 0.15, 0, 0.16, 0), cushion),
  mesh(ball(0.5, 0, 0.07, 0, 1, 0.16, 1), std('#fff1df', { roughness: 1, sheen: 1 })),
);
bed.position.set(BED[0] - ROOF.x, 0, BED[2] - ROOF.z);
roof.add(bed);
for (const [x, z, k] of [
  [-1.75, -1.2, 1],
  [1.85, -1.35, 0.8],
])
  roof.add(
    at(
      group(
        mesh(pipe(0.24 * k, 0.17 * k, 0.36 * k, 0, 0.18 * k, 0), std('#d9694a')),
        mesh(
          one(
            [0, 1, 2, 3, 4, 5].map((i) => {
              const a = (i / 6) * TAU;
              return ball(
                0.2 * k,
                0.15 * k * Math.cos(a),
                (0.55 + 0.12 * (i % 2)) * k,
                0.15 * k * Math.sin(a),
              );
            }),
          ),
          std('#6f9f45', { roughness: 0.9 }),
        ),
      ),
      x,
      0,
      z,
    ),
  );
scene.add(roof);

// ---- The places.
const arena = stadium();
arena.position.set(PLACES.stadium[0], 0, PLACES.stadium[2]);
const high = tower();
high.position.set(PLACES.tower[0], 0, PLACES.tower[2]);
high.userData.top = (t) => roofTop(t) - TOWER.high;
scene.add(arena, high);
const spots = [-1, 1].map((k) => {
  const l = new THREE.SpotLight('#fff3dc', 0, 90, 0.7, 0.6, 0);
  l.position.set(PLACES.stadium[0] + k * 14, 17, PLACES.stadium[2] + 14);
  l.target.position.set(PLACES.stadium[0], 6, PLACES.stadium[2]);
  scene.add(l, l.target);
  return l;
});

// ---- The two of them.
const kitten = anyCat(1);
kitten.holder.scale.setScalar(0.74);
const she = anyCat(2.6);
she.holder.scale.setScalar(TALL);
scene.add(kitten.holder, she.holder);

const middle = v();
const lights = [
  { light: sun, dir: SUN, wide: 0.06, centre: middle, reach: 24 },
  { light: dome, dir: v(0.4, 1, 0.5).normalize(), wide: 1, centre: middle, reach: 24 },
];

// Dust under her when she lands and while the house goes down.
const puffs = Array.from({ length: 60 }, (_, i) => {
  const m = mesh(new THREE.SphereGeometry(1, 18, 12), std('#ffeede', { roughness: 1 }));
  m.castShadow = false;
  scene.add(m);
  return { m, i };
});
const cars = Array.from({ length: 9 }, (_, i) => {
  const car = taxi();
  car.scale.setScalar(SCALE * 1.7);
  const [x, , z] = [PLACES.stadium, PLACES.tower, PLACES.home][i % 3];
  const side = i < 3 ? -1 : i < 6 ? 1 : 0.35;
  car.userData = {
    at: [x + side * (i % 3 === 0 ? 11 : 9.5), 0, z + (i % 3 === 0 ? 19 : 11) + 2.5 * hash(i, 4)],
    turn: 0.5 * (hash(i, 5) - 0.5) + (i % 2 ? Math.PI : 0),
    lands: [TIMES.land1, TIMES.land2, TIMES.land3][i % 3],
    n: i,
  };
  scene.add(car);
  return car;
});

const mix = (p, q, k) => p.map((x, i) => lerp(x, q[i], k));
/** [second, from, look, angle of view, opening of the lens] */
const SHOTS = [
  [0, [0.5, 8.15, 17.45], [0.02, 9.55, 13.55], 60, 0.012],
  [1.9, [0.42, 8.15, 17.25], [0.02, 9.6, 13.55], 60, 0.012],
  [2.7, [0.5, 9.2, 22], [-2, 13, 6], 58, 0.02],
  [3.7, [-40, 17, 38], [-43, 9, -6], 50, 0.04],
  [4.9, [-44, 20, 31], [-44, 6.2, -5], 46, 0.04],
  [5.8, [-44, 18.5, 28], [-44, 6.8, -5], 44, 0.04],
  [6.9, [-44, 17.5, 26], [-44, 7.2, -5], 43, 0.04],
  [7.5, [-38, 14, 36], [-36, 16, -6], 52, 0.03],
  [8.5, [30, 11, 50], [39, 27, -8], 54, 0.03],
  [9.3, [31, 12, 48], [40, 29, -8], 50, 0.03],
  [11.5, [38, 9, 30], [40, 10.5, -7], 46, 0.03],
  [12.6, [38.4, 9, 28], [40, 10.8, -7], 45, 0.03],
  [13.7, [3, 13, 36], [0.6, 11.5, 4], 50, 0.03],
  [14.9, [1.6, 10, 28.5], [0.1, 11.4, 9], 54, 0.03],
  [16.4, [1.4, 9.5, 26.5], [0.15, 10.9, 9], 57, 0.03],
  [17.1, [1.4, 9.4, 25.5], [0.15, 10.8, 9], 57, 0.03],
  [17.75, [0.9, 8.85, 19.6], [0.6, 8.95, 12], 46, 0.012],
  [18.25, [0.9, 8.85, 19.5], [0.6, 9.0, 12], 46, 0.012],
  [19.2, [1.2, 14.6, 26], [0.1, 13.6, 9], 52, 0.03],
  [20.2, [0.8, 17.6, 17.5], [0, 16.6, 9], 42, 0.02],
];
function along(t) {
  let i = 0;
  while (i < SHOTS.length - 2 && t > SHOTS[i + 1][0]) i++;
  const [a, b] = [SHOTS[i], SHOTS[i + 1]];
  const k = smooth(a[0], b[0], t);
  return {
    from: mix(a[1], b[1], k),
    look: mix(a[2], b[2], k),
    fov: lerp(a[3], b[3], k),
    open: lerp(a[4], b[4], k),
  };
}
/** So close to the kitten's cheek that there is nothing but fur: there the film goes back to its beginning. */
function cheek() {
  const p = (x, y, z) => kitten.neck.localToWorld(v(x, y, z)).toArray();
  return { from: p(-0.05, 0.27, 0.62), look: p(-0.05, 0.2, 0.2), fov: 30, open: 0.004 };
}
const blend = (a, b, k) => ({
  from: mix(a.from, b.from, k),
  look: mix(a.look, b.look, k),
  fov: lerp(a.fov, b.fov, k),
  open: lerp(a.open, b.open, k),
});
const SEAM = TIMES.close + 0.2;

function place(t) {
  const back = t > SEAM;
  const now = back ? t - SECONDS : t;
  const [awake, dim] = [lamps(t), dusk(t)];
  night.value = dim;
  NIGHT.value = lerp(-0.12, 0.45 + 0.55 * dim, awake);
  const flood =
    smooth(TIMES.light, TIMES.light + 0.05, t) *
    (1 - smooth(TIMES.hop2 + 0.2, TIMES.hop2 + 0.9, t));
  sun.intensity = lerp(3, 0.75, dim);
  sun.color.set('#ffc79a').lerp(new THREE.Color('#8fa4ff'), dim);
  dome.intensity = lerp(1.1, 1.05, dim);
  scene.environmentIntensity = lerp(0.7, 0.4, dim);
  scene.fog.color.set('#e9a98f').lerp(new THREE.Color('#1a2150'), dim);
  arena.light(flood);
  panes.forEach((p, i) => {
    const on = t < TIMES.dark + 0.1 + 0.095 * ((i * 5) % 12) || back;
    p.material.color.set(on ? '#ffd98f' : '#2c3352');
  });
  for (const l of spots) l.intensity = 2 * flood;

  // ---- She.
  const h = her(t);
  const down = lies(t);
  const lid = lids(t);
  she.holder.position.set(...h.at);
  const nose = smooth(TIMES.nose, TIMES.touch, t) * (back ? 0 : 1);
  const doze = nods(now);
  const envy = now > 0 ? smooth(1.5, 1.8, now) * (1 - smooth(2.2, 2.5, now)) : 0;
  const seen = smooth(TIMES.light + 0.15, TIMES.light + 0.3, t) * (t < TIMES.hop2 ? 1 : 0);
  const sees = smooth(TIMES.land3 + 0.5, TIMES.land3 + 0.9, t) * (back ? 0 : 1);
  const atHome = h.where === 'home' && !h.air;
  she.holder.position.z += 2.5 * smooth(TIMES.land3 + 0.1, TIMES.land3 + 0.6, t) * (back ? 0 : 1);
  she.pose({
    down,
    flat: h.flat,
    lid,
    low: down > 0.5 ? (sees ? 0 : 0.55 * (1 - 0.8 * seen)) : 0,
    // The tip of her nose, her lowest point like this, sinks a little into the cushion of the bed.
    neck: doze
      ? [0, 0.5, 0.13]
      : [0, (BED[1] + 0.2 + 2.8) / TALL, (BED[2] + 0.45 - 6.69 - 2.5) / TALL],
    k: doze || nose,
    head: [
      h.air ? 0.35 * h.way * Math.sin(Math.PI * h.air) : 0,
      atHome
        ? lerp(-0.32 - 0.2 * doze - 0.1 * envy, -0.3 - 0.25 * nose, sees)
        : -0.1 - 0.14 * lid * (1 - seen) * (h.air ? 0 : 1),
      0.05 * Math.sin((t / SECONDS) * TAU * 3) * (1 - nose),
    ],
    breath: Math.sin((t / SECONDS) * TAU * 6),
  });
  high.position.y =
    h.where === 'tower' || t > TIMES.sink ? (t > TIMES.sink ? high.userData.top(t) : 0) : 0;
  if (t > TIMES.sink && t < TIMES.bottom)
    high.position.x = PLACES.tower[0] + 0.05 * Math.sin(t * 70);

  // ---- He.
  const k = kid(t);
  const small = 0.74;
  const hop = back ? 0 : bounce(t);
  bed.position.y = hop;
  const inBed = [BED[0], BED[1] + 0.13 + 1.25 * hop, BED[2]];
  const beside = [1.45, ROOF.y, ROOF.z - 0.1];
  scene.updateMatrixWorld(true);
  const crown = she.neck
    .getWorldPosition(v())
    .add(v(0, 5.95, 1.6))
    .toArray();
  const arc = (p, q, u, up) => mix(p, q, u).map((x, i) => x + (i === 1 ? 4 * up * u * (1 - u) : 0));
  let spot = inBed;
  if (!k.home)
    spot = k.climb > 0 ? arc(beside, crown, k.climb, 4) : arc(inBed, beside, k.aside, 0.5);
  kitten.holder.position.set(...spot);
  kitten.holder.scale.setScalar(small);
  const up = k.home
    ? 0
    : smooth(0, 0.3, k.aside) * (1 - smooth(TIMES.top + 0.2, TIMES.top + 0.6, t));
  kitten.holder.rotation.y =
    !k.home && k.climb < 0.9 ? -0.5 * smooth(0, 1, k.aside) + 0.5 * smooth(0, 0.9, k.climb) : 0;
  const stare =
    smooth(TIMES.touch + 0.3, TIMES.touch + 0.6, t) *
    (1 - smooth(TIMES.climb - 0.5, TIMES.climb - 0.2, t));
  kitten.pose({
    down: 1 - up,
    flat:
      (t > TIMES.top ? 0.6 * Math.exp(-(t - TIMES.top) * 6) : 0) +
      (k.home ? 0 : 0.5 * Math.exp(-Math.abs(t - TIMES.aside - 0.45) * 9)),
    lid: lerp(0.97, 0.12, back ? 0 : k.wakes),
    head:
      back || t < TIMES.land3
        ? [0.32, -0.12, 0.1]
        : [
            lerp(0.9, 0.1, Math.max(stare, 1 - k.wakes)),
            lerp(0.42, -0.05, Math.max(stare, 1 - k.wakes)),
            0.1 * stare,
          ],
    low: 0.8 * (1 - (back ? 0 : k.wakes)),
    breath: Math.sin((t / SECONDS) * TAU * 9),
  });
  // The rim of the bed gives way under her nose.
  bed.scale.y = 1 - 0.08 * nose;

  // ---- Dust and taxis.
  for (const { m, i } of puffs) {
    const three = i % 3;
    const t1 = [TIMES.land1, TIMES.land2, TIMES.land3][three];
    let d = t - t1;
    let p = [PLACES.stadium, [PLACES.tower[0], 27, PLACES.tower[2]], PLACES.home][three];
    let far = [17, 7, 9][three];
    if (three === 1 && t > TIMES.sink) {
      d = (t - TIMES.sink - 0.11 * (i % 20)) % 0.9;
      if (t > TIMES.bottom + 0.8) d = -1;
      p = PLACES.tower;
      far = 8;
    }
    m.visible = d > 0 && d < 0.95;
    if (!m.visible) continue;
    const a = hash(i, 1) * TAU;
    const r = far + 3.5 * (1 - Math.exp(-d * 4)) * (0.5 + hash(i, 2));
    m.position.set(
      p[0] + Math.cos(a) * r,
      p[1] + 0.5 + d * (1 + 2 * hash(i, 3)),
      p[2] + Math.sin(a) * r,
    );
    m.scale.setScalar(
      Math.max(0.001, (0.7 + 0.9 * hash(i, 4)) * Math.sin(Math.PI * clamp(d / 0.95) ** 0.6)),
    );
  }
  for (const car of cars) {
    const { at: q, turn, lands, n } = car.userData;
    const d = t - lands - 0.03 * n;
    const jump = d > 0 && d < 0.75 ? Math.sin((d / 0.75) * Math.PI) : 0;
    car.position.set(q[0], 2.2 * jump, q[2]);
    car.rotation.set(0.35 * jump * (n % 2 ? 1 : -1), turn, 0.3 * jump);
  }

  // ---- The camera.
  let shot;
  if (back) {
    const u = smooth(0, 0.97, (t - SEAM) / (SECONDS - SEAM));
    shot = blend(cheek(), along(0), u ** 1.2);
  } else {
    shot = along(t);
    const c = smooth(20.0, SEAM - 0.02, t);
    if (c > 0) shot = blend(shot, cheek(), c);
  }
  if (h.air) {
    const k = smooth(0, 0.3, h.air) * (1 - smooth(0.72, 1, h.air));
    const mid = [h.at[0], h.at[1] + 7, h.at[2]];
    shot.look = mix(shot.look, mid, k);
    const far = Math.hypot(...shot.from.map((x, i) => x - mid[i]));
    shot.fov = lerp(shot.fov, (Math.atan(17 / far) * 360) / Math.PI, k);
  }
  const hit = [TIMES.bump, TIMES.land1, TIMES.land2, TIMES.land3, TIMES.bottom].reduce(
    (m, x) => m + (t >= x ? Math.exp(-(t - x) * 7) : 0),
    0,
  );
  const groan = t > TIMES.sink && t < TIMES.bottom ? 0.05 : 0;
  shot.look = [
    shot.look[0] + (0.25 * hit + groan) * Math.sin(t * 57),
    shot.look[1] + (0.4 * hit + groan) * Math.sin(t * 69 + 2),
    shot.look[2],
  ];
  const near_ = Math.hypot(...shot.from.map((x, i) => x - spot[i])) < 6;
  middle.set(...(near_ ? [0, 9, 8] : [h.at[0], h.at[1] * 0.6 + 5, h.at[2]]));
  return {
    ...shot,
    focus: near_
      ? spot.map((x, i) => x + (i === 1 ? 0.3 : 0))
      : [h.at[0], h.at[1] + 9, h.at[2] + 5],
  };
}
show({ studio: s, SECONDS, lights, place, cover: 0.3, samples: 16, near: 0.05, far: 2000 });
/** Least air in units of the scene (5.5 metres): her head over the roof, she and the seats, she and the high house. */
window.measure = () => {
  const p = v();
  const each = (root, f) =>
    root.traverse((m) => {
      if (!m.isMesh || m.isInstancedMesh || !m.visible || !m.geometry.attributes.position) return;
      for (let q = m.parent; q && q !== root; q = q.parent) if (!q.visible) return;
      const a = m.geometry.attributes.position;
      for (let i = 0; i < a.count; i += 3)
        f(p.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld));
    });
  const out = {};
  const least = (name, x, t) => {
    if (!out[name] || x < out[name][0]) out[name] = [+x.toFixed(3), t];
  };
  for (const t of [
    3.6, 3.9, 4.1, 4.3, 5, 6.5, 6.9, 14.1, 14.5, 15.2, 15.7, 15.9, 16.1, 16.2, 16.3, 16.5, 18,
  ]) {
    place(t);
    scene.updateMatrixWorld(true);
    each(she.holder, (q) => {
      if (t < 7) {
        const r = Math.hypot(q.x - PLACES.stadium[0], q.z - PLACES.stadium[2]);
        const row = Math.floor((r - 9.9) / 0.5);
        if (row >= 0 && row < 10) least('seats', q.y - (0.5 + 0.44 * row), t);
      } else if (Math.abs(q.x) < 3.3 && q.z > ROOF.z - 2.1 && q.z < ROOF.z + 3.3)
        least(
          Math.abs(q.x) > 3.15 ? 'rail' : 'roof',
          q.y - ROOF.y - (Math.abs(q.x) > 3.15 ? 0.2 : 0),
          t,
        );
    });
  }
  return out;
};
