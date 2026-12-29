/** A kitten nods off and tips over. So does everybody else, up to a cat of a hundred metres. */
import * as THREE from 'three';
import { hash, house, makeCity, makeWorld, taxi } from '/domino/city.js';
import { makeGround } from '/domino/ground.js';
import { lens, stage } from '/last/lens.js';
import { recorder } from '/race/encode.js';
import { COATS, sleeper } from './cat.js';
import {
  AWAKE,
  angles,
  BUMP,
  COUNT,
  EDGE,
  FUR,
  focus,
  foot,
  GIANT,
  GROW,
  giantAngle,
  height,
  hits,
  NOD,
  peek,
  SECONDS,
  smooth,
} from './model.mjs';

const [W, H] = [1080, 1920];
const RAD = Math.PI / 180;
const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const lerp = (a, b, k) => a + (b - a) * k;
const renderer = stage(W, H, { logarithmicDepthBuffer: true });
const scene = new THREE.Scene();
// Everything is measured in heights of the cat in view.
const world = new THREE.Group();
scene.add(world);

const HAZE = new THREE.Color('#f3cdb2');
scene.fog = new THREE.FogExp2(HAZE, 0.002);
const SUN = v(-0.55, 0.62, 0.72).normalize();
const sky = new THREE.Mesh(
  new THREE.SphereGeometry(5e4, 48, 32),
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false,
    fog: false,
    uniforms: { sun: { value: SUN }, haze: { value: HAZE } },
    vertexShader:
      'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 sun, haze;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*n(p); p=p*2.03+7.; a*=.5; } return s; }
      void main(){ vec3 e=normalize(d); float y=max(e.y,0.);
        vec3 c=mix(haze, vec3(.50,.66,.92), smoothstep(.0,.3,y)); c=mix(c, vec3(.20,.42,.82), smoothstep(.25,.9,y));
        float s=max(dot(e,sun),0.); c+=vec3(1.,.7,.4)*pow(s,8.)*.22;
        float cl=smoothstep(.5,.76,fbm(e.xz/(y+.18)*1.4+3.))*smoothstep(.03,.2,y);
        c=mix(c, vec3(1.12,.98,.92), cl*.8); gl_FragColor=vec4(c,1.); }`,
  }),
);
sky.frustumCulled = false;
sky.renderOrder = -10;
{
  const only = new THREE.Scene();
  only.add(sky);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(only, 0, 0.1, 1e5).texture;
  scene.environmentIntensity = 0.55;
}
scene.add(sky);
const sun = new THREE.DirectionalLight('#ffe0b6', 3.1);
const dome = new THREE.DirectionalLight('#bcd2ff', 1.1);
for (const [light, size] of [
  [sun, 4096],
  [dome, 2048],
]) {
  light.castShadow = true;
  light.shadow.mapSize.set(size, size);
  light.shadow.bias = -0.0004;
  light.shadow.normalBias = 0.014;
}
const middle = v();
const lights = [
  { light: sun, dir: SUN, wide: 0.06, centre: middle, reach: 9 },
  { light: dome, dir: v(0.3, 1, 0.4), wide: 1.1, centre: middle, reach: 9 },
];

const size = { value: 1 };
const ground = makeGround(size);
scene.add(ground);

// ---- The cats. Each hangs on the edge over which it tips.
const cats = [];
for (let i = 1; i <= COUNT; i++) {
  const coat = COATS[i === 1 ? 0 : 1 + ((i * 2 + (i > 8)) % (COATS.length - 1))];
  // Every cat twice: a light one while it is far off, small or hidden behind others.
  const [cat, light] = [sleeper(coat), sleeper(coat, 1, true)];
  const edge = new THREE.Group();
  for (const c of [cat, light]) {
    c.all.position.x = -EDGE;
    edge.add(c.all);
  }
  edge.position.x = foot(i);
  edge.scale.setScalar(height(i));
  world.add(edge);
  cats.push({ ...cat, light, edge });
}
const giant = sleeper(COATS[0], 2.6, false, 1);
/** She tips forward, over the tip of her tail in front of the paws. */
const TOES = 0.32;
const giantFoot = new THREE.Group();
const giantLean = new THREE.Group();
giant.all.position.z = -TOES;
giantLean.position.z = TOES;
giantLean.add(giant.all);
giantFoot.add(giantLean);
giantFoot.position.set(GIANT.x, 0, GIANT.z);
giantFoot.rotation.y = GIANT.turn;
giantFoot.scale.setScalar(GIANT.tall);
world.add(giantFoot);
/** Which way the giant looks and falls. */
const WAY = v(Math.sin(GIANT.turn), 0, Math.cos(GIANT.turn));

// ---- The camera while the chain runs, in heights of the cat in view: [cat, around, up, away, look x, look y, lens opening, angle of view].
// In between it looks along the row from below: the giant must not be forgotten.
const PATH = [
  [1, 150, 3, 5.6, 1.9, 1.35, 0.03, 40],
  [2.2, 140, 2, 5.6, 2.1, 1.35, 0.035, 40],
  [4.5, 118, 9, 6.0, 2.3, 1.15, 0.03, 40],
  [7, 106, 2, 4.9, 2.2, 1.05, 0.025, 40],
  [8, 112, 3, 5.2, 2.4, 1.1, 0.02, 41],
  [10, 158, -20, 4.6, 2.8, 2.0, 0.016, 60],
  [12, 167, -26, 4.5, 2.95, 2.25, 0.014, 65],
  [13, 160, -20, 4.9, 2.9, 2.0, 0.014, 60],
  [15, 114, 3, 6.2, 2.6, 1.3, 0.012, 41],
  [17, 118, 3, 7.6, 3.3, 1.9, 0.01, 40],
];
function along(k) {
  let i = 0;
  while (i < PATH.length - 2 && k > PATH[i + 1][0]) i++;
  const [a, b, c, d] = [-1, 0, 1, 2].map(
    (n) => PATH[Math.min(PATH.length - 1, Math.max(0, i + n))],
  );
  const u = Math.min(1, Math.max(0, (k - b[0]) / (c[0] - b[0])));
  const span = c[0] - b[0];
  return b.map((x, n) => {
    if (!n) return k;
    const m0 = i ? ((c[n] - a[n]) / (c[0] - a[0])) * span : 0;
    const m1 = i < PATH.length - 2 ? ((d[n] - b[n]) / (d[0] - b[0])) * span : 0;
    return (
      (2 * u ** 3 - 3 * u * u + 1) * x +
      (u ** 3 - 2 * u * u + u) * m0 +
      (3 * u * u - 2 * u ** 3) * c[n] +
      (u ** 3 - u * u) * m1
    );
  });
}
const mix = (a, b, k) => ({
  S: a.S * (b.S / a.S) ** k,
  from: a.from.clone().lerp(b.from, k),
  look: a.look.clone().lerp(b.look, k),
  open: lerp(a.open, b.open, k),
  fov: lerp(a.fov, b.fov, k),
});
/** The first picture: the kitten close by, the row behind it, and over everything the face of the giant. */
const h1 = height(1);
const START = {
  S: h1,
  from: v(foot(1) - 3.1 * h1, 0.3 * h1, 1.15 * h1),
  look: v(foot(1) + 0.6 * h1, 2.32 * h1, 0.42 * h1),
  open: 0.016,
  fov: 72,
};
/** All shots are in metres; `open` is in units of S. */
function running(t) {
  const k = focus(t);
  const [, az, el, away, x, y, open, fov] = along(k);
  const S = height(1) * GROW ** (k - 1);
  const look = v(x * S, y * S, 0);
  const from = v(
    Math.cos(az * RAD) * Math.cos(el * RAD),
    Math.sin(el * RAD),
    Math.sin(az * RAD) * Math.cos(el * RAD),
  )
    .multiplyScalar(away * S)
    .add(look);
  from.y = Math.max(from.y, 0.3 * S);
  const usual = { S, from, look, open, fov };
  // The first picture stays while the first three go over: it is the whole promise of the film.
  const gone = smooth(0.4, 2.5, t) ** 1.7;
  return gone < 1 ? mix(START, usual, gone) : usual;
}
const spot = (ahead, side, y) =>
  v(GIANT.x, y, GIANT.z)
    .addScaledVector(WAY, ahead)
    .add(v(WAY.z, 0, -WAY.x).multiplyScalar(side));
/** The whole giant with the row leaning on her; then her face; then from the street where she will land. */
const WHOLE = { S: 45, from: spot(225, -46, 38), look: spot(0, -16, 50), open: 0.004, fov: 38 };
const FACE = { S: 40, from: spot(120, -8, 62), look: spot(0, 0, 80), open: 0.006, fov: 36 };
const STREET = { S: 40, from: spot(112, 3, 5), look: spot(12, 0, 42), open: 0.004, fov: 66 };
/** Close to the cheek of a sleeper, in its own measure: nothing but fur. */
function cheek(cat, S) {
  const at = (x, y, z) => cat.neck.localToWorld(v(x, y, z)).divideScalar(world.scale.x);
  return { S, from: at(-0.03, 0.25, 0.5), look: at(-0.03, 0.17, 0.2), open: 0.01, fov: 30 };
}
function shot(t) {
  if (t < FUR) {
    let s = running(t);
    s = mix(s, WHOLE, smooth(BUMP - 0.7, BUMP + 0.65, t));
    s = mix(s, FACE, smooth(BUMP + 0.55, BUMP + 1.25, t));
    s = mix(s, STREET, smooth(NOD - 0.35, NOD + 1.1, t));
    const near = smooth(FUR - 0.42, FUR - 0.04, t);
    return near ? mix(s, cheek(giant, 40), near) : s;
  }
  const k = smooth(0, 0.96, (t - FUR) / (SECONDS - FUR));
  // First away from the fur, then up to the giant.
  const [a, b] = [cheek(cats[0], height(1)), running(0)];
  return { ...mix(a, b, k ** 1.3), look: a.look.clone().lerp(b.look, smooth(0.35, 1, k)) };
}

// ---- Things along the way, the town, cars and birds.
const { props } = makeWorld();
for (const p of props) world.add(p.thing);
// The giant is in the very first picture: nothing stands in front of her.
props[2].thing.position.set(0.1, 0, -0.42);
props[3].thing.position.set(0.45, 0, -0.62);
props[4].thing.position.set(1.1, 0, -1.3);
props[5].thing.position.set(3.2, 0, -1.6);
const landing = (x, z, r) => {
  const [dx, dz] = [x - GIANT.x, z - GIANT.z];
  const ahead = dx * WAY.x + dz * WAY.z;
  const side = Math.abs(dx * WAY.z - dz * WAY.x);
  return ahead > -45 - r && ahead < 250 + r && side < 48 + r + Math.max(0, ahead - 60) * 0.35;
};
const free = (x, z, r) => {
  if (landing(x, z, r)) return false;
  // The row, and where the camera looks at it from.
  return !(x - r < foot(COUNT) + 25 && z - r < 175 && z + r > -Math.max(2, x) * 0.42);
};
world.add(makeCity(free));
/** Taxis under the giant: how far ahead of her, to which side, turned how far. */
const CARS = [
  [46, -9, 0.2],
  [58, 9, 1.9],
  [76, -8, 1.2],
  [66, 15, 0.4],
  [40, 6, 2.6],
];
const cars = [];
for (let n = 0; n < CARS.length; n++) {
  const car = taxi();
  car.scale.setScalar(1.25);
  world.add(car);
  cars.push(car);
}
for (const [ahead, side, tint, turn] of [
  [50, -31, '#f1e2c4', 1.2],
  [58, 30, '#c9dfe2', -1.1],
]) {
  const home = house(tint);
  home.position.copy(spot(ahead, side, 0));
  home.rotation.y = turn;
  world.add(home);
}
const birds = new THREE.InstancedMesh(
  new THREE.BufferGeometry().setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      [0, 0, 0.35, 0, 0, -0.35, 1, 0, -0.1, 0, 0, 0.35, -1, 0, -0.1, 0, 0, -0.35],
      3,
    ),
  ),
  new THREE.MeshBasicMaterial({ color: '#3a3640', side: THREE.DoubleSide }),
  70,
);
birds.frustumCulled = false;
world.add(birds);
const soft = (() => {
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
  return new THREE.CanvasTexture(c);
})();
// Clouds at the height of her chin: only something enormous sits among clouds.
const clouds = [];
for (let n = 0; n < 16; n++) {
  const c = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: soft,
      color: '#fff4ea',
      transparent: true,
      depthWrite: false,
      opacity: 0.9,
      rotation: hash(n, 70) * 6,
    }),
  );
  const left = n % 2 ? 1 : -1;
  const group = Math.floor(n / 4);
  c.position.copy(
    spot(
      [12, -30, 26, -20][group] + hash(n, 71) * 8,
      ([44, -50, 40, -58][group] ?? 40) * 1 + (hash(n, 72) - 0.5) * 26 + left,
      [62, 72, 84, 50][group] + (hash(n, 73) - 0.5) * 7,
    ),
  );
  c.scale.set(26 + 14 * hash(n, 74), 14 + 6 * hash(n, 75), 1);
  world.add(c);
  clouds.push(c);
}
const puffs = [];
for (let i = 10; i <= COUNT + 1; i++)
  for (let n = 0; n < 12; n++) {
    const s = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: soft,
        color: '#f6e2ca',
        transparent: true,
        depthWrite: false,
        rotation: hash(i, n) * 6,
      }),
    );
    s.visible = false;
    world.add(s);
    puffs.push({ s, i, n });
  }

function place(t) {
  // After the fur the film is back before its first picture.
  const now = t >= FUR ? t - SECONDS : t;
  const a = angles(now);
  cats.forEach(({ edge, all, neck, look, light }, n) => {
    const i = n + 1;
    const d = now - hits[i];
    edge.rotation.z = -a[i];
    // Soft bodies: they give way when they are bumped and when they land on the next one.
    const land = now - hits[i + 1];
    const jelly =
      (d > 0 && i > 1 ? Math.sin(d * 21) * Math.exp(-d * 5) * 0.035 : 0) +
      (land > 0 ? Math.sin(land * 19) * Math.exp(-land * 4.5) * 0.05 : 0);
    const breath = 0.012 * Math.sin((t / SECONDS) * Math.PI * 2 * 6 + i * 1.3);
    all.scale.set(1 + jelly * 0.5 - breath * 0.4, 1 - jelly + breath, 1 + jelly * 0.5);
    neck.rotation.set(
      0.1,
      -0.32 - 0.5 * smooth(5, 1, i) * (1 - smooth(1, 2.6, now)),
      -0.1 * smooth(-0.6, 0.25, d) - 0.12 * smooth(0, 0.5, land),
    );
    if (i === 1) {
      // The kitten fights its sleep: the lids come down, the head sinks.
      const doze = smooth(-0.9, -0.05, now);
      look(0.55 + 0.45 * doze);
      neck.rotation.x = 0.1 + 0.1 * doze;
    }
    if (i === AWAKE) {
      const seen = smooth(hits[AWAKE - 3], hits[AWAKE - 2], now);
      const gone = smooth(hits[AWAKE + 1], hits[AWAKE + 1] + 0.7, now);
      look(0.45 - 0.45 * seen + gone);
      neck.rotation.set(
        0.05,
        -0.32 - 0.75 * seen * (1 - smooth(0.1, 0.4, d)),
        0.12 * smooth(0.1, 0.5, d) * (1 - gone),
      );
    }
    light.all.scale.copy(all.scale);
    light.neck.rotation.copy(neck.rotation);
    light.look(i === AWAKE ? 0.45 : 1);
  });
  giantLean.rotation.x = giantAngle(now);
  giant.look(peek(now), 1);
  const g0 = now - BUMP;
  const wobble = g0 > 0 ? Math.sin(g0 * 13) * Math.exp(-g0 * 3.4) * 0.03 : 0;
  giant.all.scale.set(
    1 + wobble,
    1 - wobble + 0.006 * Math.sin((t / SECONDS) * Math.PI * 2 * 5),
    1,
  );
  const nod = smooth(NOD - 0.4, NOD + 0.5, now);
  // At first she faces the kitten far below, later the street.
  const down = 1 - smooth(hits[12], BUMP + 0.6, now);
  giant.neck.rotation.set(
    0.08 + 0.42 * down + 0.2 * nod * (1 - smooth(NOD + 1.2, FUR - 0.5, now)),
    -1.1 * down,
    0.05 * Math.sin(now * 1.1) * (1 - nod) - 4 * wobble,
  );

  world.scale.setScalar(1);
  world.updateMatrixWorld(true);
  const s = shot(t);
  world.scale.setScalar(1 / s.S);
  size.value = s.S;
  scene.fog.density = 0.0021 * s.S;
  cats.forEach(({ edge, all, light }, n) => {
    const seen = height(n + 1) / s.S;
    edge.visible = seen > 0.05;
    all.visible = seen > 0.17 && seen < 7;
    light.all.visible = !all.visible;
  });
  for (const p of props) {
    p.thing.visible = p.size / s.S > 0.02 && p.size / s.S < 900;
  }
  for (const c of clouds) c.visible = now < NOD + 2.2;
  const flight = now - hits[14] + 0.25;
  birds.visible = flight > 0 && flight < 7;
  if (birds.visible) {
    const m = new THREE.Matrix4();
    for (let i = 0; i < birds.count; i++) {
      const away = flight * (9 + 7 * hash(i, 4));
      const dir = hash(i, 5) * 2.6 - 0.2;
      const wing = Math.sin(flight * (17 + 5 * hash(i, 6)) + i);
      m.compose(
        v(
          foot(15) + hash(i, 1) * 9 + Math.cos(dir) * away,
          6 + hash(i, 2) * 6 + away * (0.45 + 0.5 * hash(i, 7)),
          -6 - hash(i, 3) * 9 - Math.sin(dir) * away * 0.6,
        ),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(0.5 * wing, dir, 0)),
        v(0.8, 0.8 + 0.7 * wing, 0.8),
      );
      birds.setMatrixAt(i, m);
    }
    birds.instanceMatrix.needsUpdate = true;
  }
  for (const { s: puff, i, n } of puffs) {
    const d = now - hits[i];
    puff.visible = d > 0 && d < 1.5;
    if (!puff.visible) continue;
    const h = height(i);
    const out = 1 - Math.exp(-d * 3);
    puff.position.set(
      foot(i) - h * 0.45 + (hash(i, n + 40) - 0.5) * h * 0.8 * out,
      h * (0.03 + 0.12 * out * hash(i, n + 60)),
      (hash(i, n + 20) - 0.5) * h * (0.7 + 0.5 * out),
    );
    puff.scale.setScalar(h * (0.1 + 0.4 * out * (0.6 + 0.6 * hash(i, n + 80))));
    puff.material.opacity = 0.5 * (1 - d / 1.5) ** 1.5;
  }
  let shake = 0;
  for (let i = 9; i <= COUNT + 1; i++) {
    const d = now - hits[i];
    if (d > 0 && d < 1.2) {
      const hard = Math.exp(-d * 6);
      shake += 0.02 * (i / COUNT) ** 3 * hard;
    }
  }
  cars.forEach((c, n) => {
    let y = 0;
    for (const i of [15, 16, 17, 18]) {
      const d = now - hits[i] - n * 0.02;
      if (d > 0 && d < 0.4) y += Math.sin((d / 0.4) * Math.PI) * (0.5 + 0.35 * (i - 15));
    }
    // The air she pushes in front of her takes the taxis along.
    const gust = Math.max(0, (now - (FUR - 1.5 + n * 0.07)) / 1.4);
    const [ahead, side, turn] = CARS[n];
    c.position.copy(
      spot(ahead + 46 * gust ** 2, side * (1 + 0.7 * gust ** 2), y + 15 * gust ** 1.6),
    );
    c.rotation.set(gust ** 1.3 * (2.4 + n * 0.5), turn + gust * (n % 2 ? 1.6 : -1.4), y * 0.04);
  });
  const wave = (n) => Math.sin(now * 61 + n * 2.1) + Math.sin(now * 97 + n * 4.7);
  const from = s.from
    .divideScalar(s.S)
    .add(v(wave(1), wave(2), wave(3)).multiplyScalar(shake * 0.5));
  const look = s.look
    .divideScalar(s.S)
    .add(v(wave(4), wave(5), wave(6)).multiplyScalar(shake * 0.4));
  middle.set(look.x, 0.8, 0).lerp(v(from.x, 0, from.z), 0.12);
  if (t > BUMP && t < FUR) middle.copy(look);
  ground.position.set(look.x, 0, 0);
  return { from, look, focus: look, open: s.open, fov: s.fov };
}

const render = lens({
  renderer,
  scene,
  W,
  H,
  SECONDS,
  SAMPLES: 16,
  lights,
  place,
  near: 0.02,
  far: 1e5,
});
const canvas = document.createElement('canvas');
canvas.width = W;
canvas.height = H;
document.body.append(canvas);
const pen = canvas.getContext('2d');
function picture(t) {
  const t0 = render(t);
  pen.globalAlpha = 1;
  pen.drawImage(renderer.domElement, 0, 0);
  // Under her it is dark for a moment.
  const dark = smooth(FUR - 0.3, FUR - 0.02, t0) * (1 - smooth(FUR + 0.02, FUR + 0.5, t0));
  if (dark > 0) {
    pen.fillStyle = `rgba(20,8,2,${0.8 * dark})`;
    pen.fillRect(0, 0, W, H);
  }
}

/** Deepest place where a cat is inside the next one or the ground, in parts of her height, over the whole chain. */
window.measure = () => {
  const parts = (cat, edge) =>
    [...cat.all.children, cat.neck.children[0].children[0]]
      .map((g) => (g === cat.neck ? null : g.children?.[0]))
      .filter((m) => m?.isMesh)
      .map((m) => {
        m.geometry.computeBoundingBox();
        const box = m.geometry.boundingBox;
        return { m, edge, half: box.getSize(v()).multiplyScalar(0.5), mid: box.getCenter(v()) };
      });
  const all = cats.map((c) => parts(c, c.edge));
  all.push(parts(giant, giantFoot));
  const worst = { cat: { deep: -Infinity }, ground: { deep: 0 }, end: {} };
  const [p, q, m] = [v(), v(), new THREE.Matrix4()];
  for (let t = 0; t < NOD; t += 0.1) {
    place(t);
    world.updateMatrixWorld(true);
    const S = world.scale.x;
    for (let i = 0; i < COUNT; i++) {
      const h = height(i + 1) * S;
      for (const { m: a } of all[i]) {
        const at = a.geometry.attributes.position;
        for (let k = 0; k < at.count; k += 7) {
          p.fromBufferAttribute(at, k).applyMatrix4(a.matrixWorld);
          if (-p.y / h > worst.ground.deep) worst.ground = { deep: -p.y / h, cat: i + 1, t };
          for (const [j, { m: b, half, mid }] of all[i + 1].entries()) {
            // The tail is a ring, not an egg.
            if (b.geometry.type === 'TubeGeometry') continue;
            q.copy(p).applyMatrix4(m.copy(b.matrixWorld).invert()).sub(mid).divide(half);
            const inside = 1 - q.length();

            const deep = (inside * Math.min(half.x, half.z) * b.getWorldScale(v()).x) / h;
            if (deep > worst.cat.deep) worst.cat = { deep, cat: i + 1, part: j, t };
            if (t > NOD - 0.15) worst.end[i + 1] = Math.max(worst.end[i + 1] ?? -9, deep);
          }
        }
      }
    }
  }
  return worst;
};

window.seconds = SECONDS;
window.piece = 240;
window.still = (t) => {
  picture(t);
  return canvas.toDataURL('image/jpeg', 0.92).split(',')[1];
};
window.thumbnail = () => window.still(0.2);
recorder(canvas, picture);
window.ready = true;
