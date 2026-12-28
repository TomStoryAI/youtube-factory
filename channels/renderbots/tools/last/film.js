import * as THREE from 'three';
import { hash } from '/domino/city.js';
import { recorder } from '/race/encode.js';
import { sittingCat } from '/table/cat.js';
import { balls, board, room, sign } from './board.js';
import { lens, stage } from './lens.js';
import {
  BURST,
  ball,
  bar,
  by,
  clamp,
  clock,
  END,
  L,
  LAUNCH,
  lerp,
  MIDNIGHT,
  POPS,
  paw,
  R,
  SECONDS,
  SLOPE,
  smooth,
  THUMP,
} from './model.mjs';

const [W, H] = [1080, 1920];
const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const renderer = stage(W, H);
const scene = new THREE.Scene();
{
  // Soft boxes that only the glass and the gold can see.
  const s = new THREE.Scene();
  s.background = new THREE.Color('#1a1838');
  for (const [x, y, z, w, h, c, k] of [
    [-6, 6, 4, 5, 3, '#ffd9a8', 7],
    [7, 4, 3, 2, 6, '#8fb4ff', 4],
    [0, 3, -8, 10, 2, '#ff9a4a', 2.4],
    [0, 9, 0, 6, 6, '#ffe9cf', 1.6],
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
  scene.environmentIntensity = 0.6;
}
const key = new THREE.DirectionalLight('#ffdcae', 2.3);
const cool = new THREE.DirectionalLight('#7f9dff', 0.75);
for (const [light, size] of [
  [key, 4096],
  [cool, 2048],
]) {
  light.castShadow = true;
  light.shadow.mapSize.set(size, size);
  light.shadow.bias = -0.0005;
  light.shadow.normalBias = 0.012;
}
const lights = [
  { light: key, dir: v(-0.6, 0.85, 0.75), wide: 0.22, centre: v(0, 0.4, 0.8), reach: 4 },
  { light: cool, dir: v(0.9, 0.7, 0.1), wide: 0.5, centre: v(0, 0.4, 0.8), reach: 4 },
];

scene.add(room());
const track = new THREE.Group();
track.position.set(...END);
track.rotation.x = -Math.atan(SLOPE);
const { all, coat, bar: rod, slot } = board();
const IN = new THREE.Color('#ffb52e').multiplyScalar(1.5);
track.add(all);
const marbles = balls();
for (const m of marbles) track.add(m.body, m.lamp);
const year = sign();
year.all.position.set(-0.2, 0, END[2] - 0.46);
scene.add(track, year.all);
const glow = new THREE.PointLight('#ffb040', 0.8, 3, 1.6);
glow.position.set(0, 0.4, 0.5);
const boomLight = new THREE.PointLight('#5dff8f', 0, 0, 1.4);
boomLight.position.set(0.2, 3, 0.2);
scene.add(glow, boomLight);
const cat = sittingCat(SECONDS);
cat.holder.position.set(0.34, 0, 0.24);
scene.add(cat.holder);
/** From the board to the room. */
const world = (x, h, s) => track.localToWorld(v(x, h, L - s));
track.updateMatrixWorld(true);

function sparks(count, colours, { speed, life, fall, size, up = 0.4 }) {
  const o = new THREE.InstancedMesh(
    new THREE.SphereGeometry(1, 8, 6),
    new THREE.MeshBasicMaterial(),
    count,
  );
  o.frustumCulled = false;
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const c = new THREE.Color();
  for (let i = 0; i < count; i++)
    o.setColorAt(i, c.set(colours[i % colours.length]).multiplyScalar(4));
  scene.add(o);
  return (d, at) => {
    o.visible = d > 0 && d < life * 1.3;
    if (!o.visible) return;
    for (let i = 0; i < count; i++) {
      const a = hash(i, 1) * Math.PI * 2;
      const y = hash(i, 2) * (2 - up) - (1 - up);
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const s = speed * (0.35 + 0.65 * hash(i, 3)) * ((1 - Math.exp(-d * 3.4)) / 3.4);
      const left = clamp(1 - d / (life * (0.6 + 0.7 * hash(i, 4))));
      const p = v(
        at.x + Math.cos(a) * r * s,
        at.y + y * s - (fall * d * d) / 2,
        at.z + Math.sin(a) * r * s,
      );
      o.setMatrixAt(i, m.compose(p, q, v(1, 1, 1).multiplyScalar(size * left ** 0.6)));
    }
    o.instanceMatrix.needsUpdate = true;
  };
}
const SKY = v(0.1, 2.72, -1.2);
const boom = sparks(520, ['#5dff8f', '#d6ffe0', '#3ce0ff', '#ffd23c'], {
  speed: 7.5,
  life: 0.95,
  fall: 1.5,
  size: 0.03,
  up: 1,
});
const tail = sparks(60, ['#ffd23c', '#fff2c0'], { speed: 1.6, life: 0.5, fall: 5, size: 0.014 });
const splashes = POPS.map((b) => ({
  b,
  play: sparks(70, [b.color, '#ffffff', b.color], {
    speed: 3.4,
    life: 0.45,
    fall: 7,
    size: 0.015,
    up: 0.3,
  }),
}));

// Paper snow at midnight.
const PAPER = 240;
const paper = new THREE.InstancedMesh(
  new THREE.PlaneGeometry(0.055, 0.035),
  new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.4 }),
  PAPER,
);
paper.frustumCulled = false;
for (let i = 0; i < PAPER; i++)
  paper.setColorAt(
    i,
    new THREE.Color(['#ff3b6b', '#ffd23c', '#3ce0ff', '#b45cff', '#ffffff', '#5dff8f'][i % 6]),
  );
scene.add(paper);
function snow(t) {
  const d = t - MIDNIGHT;
  paper.visible = d > 0 && t < 15.75;
  if (!paper.visible) return;
  const m = new THREE.Matrix4();
  const gone = 1 - smooth(15.2, 15.7, t);
  for (let i = 0; i < PAPER; i++) {
    const side = i % 2 ? 1 : -1;
    const k = 1 - Math.exp(-d * 3);
    const [a, b, c] = [hash(i, 1), hash(i, 2), hash(i, 3)];
    const x = side * (1.5 - (0.3 + 1.5 * a) * k) + 0.06 * Math.sin(t * 5 + i);
    const y = 0.2 + (1.2 + 2 * b) * k - 0.62 * (0.7 + 0.5 * c) * d;
    const q = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(t * (3 + 5 * a) + i, t * (2 + 4 * b), i),
    );
    paper.setMatrixAt(
      i,
      m.compose(v(x, Math.max(0.3, y), -0.5 + 2.4 * c), q, v(1, 1, 1).multiplyScalar(gone)),
    );
  }
  paper.instanceMatrix.needsUpdate = true;
}

const pulse = (t, at, wide = 0.1) => Math.max(0, 1 - Math.abs(t - at) / wide);
/** The cat: bored, scheming, innocent, amazed. */
function acting(t) {
  let look = [0, -0.02];
  let tilt = 0.03 * Math.sin((t * Math.PI * 4) / SECONDS);
  let lid = 0.38;
  const to = (k, yaw, pitch) => {
    look = [lerp(look[0], yaw, k), lerp(look[1], pitch, k)];
  };
  const during = (a, b, c, d) => smooth(a, b, t) * (1 - smooth(c, d, t));
  // It follows the race, then stares at us when it does something forbidden.
  to(during(0.5, 0.9, 2.7, 3), -0.12, -0.5);
  to(during(3, 3.2, 3.6, 3.9), -0.2, -0.62);
  to(during(6.9, 7.15, 7.4, 7.6), 0.4, -0.5);
  lid = lerp(lid, 0.05, during(THUMP - 0.02, THUMP + 0.06, 8.8, 9.2));
  to(during(8.35, 8.6, 10.9, 11.2), 0.18, -0.52);
  to(during(10.95, 11.1, 11.35, 11.45), 0, -0.6);
  to(during(11.5, 11.62, 12.3, 12.45), 0, -0.02);
  tilt = lerp(tilt, 0.24, during(11.6, 11.8, 12.3, 12.5));
  lid = lerp(lid, 0.5, during(12.3, 12.5, 12.9, 13));
  lid = lerp(lid, 0, during(13, 13.08, 15.2, 15.6));
  to(during(LAUNCH + 0.1, BURST, 15.2, 15.6), 0.1, 0.5);
  for (const b of [2, 5.4, 9.8, 11.95, 15.95]) lid = lerp(lid, 1, smooth(0, 1, pulse(t, b)));
  return { look, tilt, lid };
}

/** Pictures of the film: until when, from where, to where. */
const near = (x, s, y = 0.1) => world(x, y, s);
const CLOSE = {
  from: v(0, 2.35, 8.7),
  look: v(0, 0.92, 2.2),
  focus: near(0, 0),
  fov: 36,
  open: 0.03,
};
const WIDE = { from: v(0, 4.9, 8.6), look: v(0, 0.9, 0.75), focus: near(0, 2), fov: 33.5 };
const mix = (a, b, k) => ({
  from: a.from.clone().lerp(b.from, k),
  look: a.look.clone().lerp(b.look, k),
  focus: a.focus.clone().lerp(b.focus, k),
  fov: lerp(a.fov, b.fov, k),
  open: lerp(a.open ?? 0.05, b.open ?? 0.05, k),
});
const drift = (t, a, b, from, to) => mix(from, to, clamp((t - a) / (b - a)));
const shot = (from, look, fov = 30) => ({ from, look, focus: look, fov });
const CUTS = [
  [2.65, (t) => mix(CLOSE, WIDE, smooth(0.35, 1.7, t))],
  // Red, the fast one, is the first to lose.
  [
    3.75,
    (t) =>
      drift(
        t,
        2.65,
        3.75,
        shot(v(-1.5, 1.7, 4.1), v(-0.25, 0.3, 0.55)),
        shot(v(-1.2, 1.6, 3.9), v(-0.22, 0.33, 0.5)),
      ),
  ],
  // Green in honey.
  [
    5.15,
    (t) =>
      drift(
        t,
        3.75,
        5.15,
        shot(v(-1.9, 1.75, 4.7), near(-0.74, 0.9), 24),
        shot(v(-1.6, 1.6, 4.5), near(-0.74, 0.92), 21),
      ),
  ],
  // Purple goes round and round.
  [
    6.45,
    (t) =>
      drift(
        t,
        5.15,
        6.45,
        shot(v(1.5, 2.5, 4.3), near(0.82, 1.15), 26),
        shot(v(1.3, 2.5, 4), near(0.82, 1.2), 24),
      ),
  ],
  [
    7.45,
    (t) =>
      drift(
        t,
        6.45,
        7.45,
        shot(v(1.6, 1.5, 3.6), near(0.7, 2.6), 33),
        shot(v(1.5, 1.5, 3.4), near(0.7, 2.8), 33),
      ),
  ],
  // The cat has had enough.
  [
    8.75,
    (t) => mix(WIDE, { ...WIDE, from: v(0, 4.3, 7.8), look: v(0, 0.9, 0.7) }, smooth(7.45, 8.2, t)),
  ],
  [
    10.95,
    (t) => {
      const b = ball('blue', t);
      const at = near(0.3, Math.min(L, b.s), 0.2);
      return shot(at.clone().add(v(1.15, 1.05, 2.75)), at, 27);
    },
  ],
  // A hair before the edge.
  [
    15.05,
    (t) => {
      const a = { from: v(0, 1.75, 6.2), look: v(0, 0.98, 0.1), focus: near(0, 2.95), fov: 31 };
      const b = { ...a, from: v(0, 1.75, 5.7), look: v(0, 1, 0.1) };
      const c = { from: v(0, 1.9, 8.8), look: v(0, 1.72, 0), focus: v(0, 1.3, -0.4), fov: 30 };
      return mix(drift(t, 10.95, 12.9, a, b), c, smooth(13.05, 14.5, t));
    },
  ],
  [
    99,
    (t) =>
      mix(
        { from: v(0, 1.9, 8.8), look: v(0, 1.72, 0), focus: v(0, 1.3, -0.4), fov: 30 },
        CLOSE,
        smooth(15.05, 16.1, t),
      ),
  ],
];

function place(t) {
  for (const m of marbles) {
    const p = ball(m.id, t);
    m.body.visible = p.on;
    m.lamp.intensity = p.on ? 0.55 : 0;
    m.body.position.set(p.x, p.h, L - p.s);
    m.body.rotation.set(-p.turn, 0, m.id === 'purple' ? 0.5 : 0);
    m.skin.emissiveIntensity = 0.62;
    if (m.id === 'green') {
      const k = clamp((t - LAUNCH) / (BURST - LAUNCH));
      if (k > 0 && t < BURST) {
        const start = world(p.x, R, ball('green', LAUNCH).s);
        const at = start.lerp(SKY, k ** 1.5);
        at.y += 0.5 * Math.sin(k * Math.PI);
        m.body.position.copy(track.worldToLocal(at.clone()));
        tail(((t * 5) % 1) * 0.3 + 0.03, at);
      } else tail(-1, SKY);
      m.skin.emissiveIntensity = 0.62 + 2 * smooth(LAUNCH - 0.5, LAUNCH, t) * (t < BURST ? 1 : 0);
      const stuck = p.on && t > 1.1 && t < LAUNCH + 0.02;
      coat.visible = stuck;
      if (stuck) {
        const g = smooth(1.1, 1.7, t);
        coat.position.set(p.x, 0.02, L - p.s + 0.06);
        coat.scale.set(0.155 * g, 0.1 * g, 0.2 * g);
      }
    }
    m.lamp.position.copy(m.body.position).add(v(0, 0.16, 0));
  }
  rod.position.set(0, 0.17 * bar(t) - 0.12 * (1 - bar(t)), L - 0.16);
  rod.visible = bar(t) > 0.02;

  // At the start the slot itself shows where "in" is.
  const here = 1 - smooth(2.2, 2.7, t) + smooth(15.8, 16.2, t);
  slot.material.color.set('#03040c').lerp(IN, here * (0.6 + 0.4 * Math.cos(t * Math.PI * 4)));

  // The blow shakes the board.
  const d = t - THUMP;
  const hit = d > 0 ? Math.exp(-d * 7) * Math.sin(d * 46) : 0;
  track.position.y = END[1] + 0.03 * hit;
  track.rotation.z = 0.012 * hit;
  track.updateMatrixWorld(true);

  const p = paw(t);
  const at = world(p.x, p.h, p.s).sub(cat.holder.position);
  cat.pose({ at: [at.x, at.y, at.z], press: p.press, ...acting(t), t });

  const after = t - MIDNIGHT;
  const on = after > 0 && t < 15.75;
  const beat = 1 - (((t % 1) + 1) % 1 < 0.5 ? 0 : 0.25);
  const shine = on ? 2.6 + 1.6 * Math.exp(-after * 3) : 1.35 * beat;
  year.light.color.set('#ffb52e').multiplyScalar(shine);
  glow.intensity = 0.55 * shine;
  boom(t - BURST, SKY);
  const b = t - BURST;
  boomLight.intensity = b > 0 ? 26 * Math.exp(-b * 4) : 0;
  for (const { b: one, play } of splashes) play(t - one.in - 0.16, world(one.x, 0.02, L + 0.16));
  snow(t);

  const s = CUTS.find(([to]) => t < to)[1](t);
  let shake = d > 0 ? 0.05 * Math.exp(-d * 7) : 0;
  if (b > 0) shake += 0.03 * Math.exp(-b * 7);
  const wave = (n) => Math.sin(t * 61 + n * 2.1) + Math.sin(t * 97 + n * 4.7);
  s.from.add(v(wave(1), wave(2), 0).multiplyScalar(shake * 0.5));
  s.look = s.look.clone().add(v(wave(4), wave(5), 0).multiplyScalar(shake * 0.5));
  return { open: 0.045, ...s };
}

const draw = lens({ renderer, scene, W, H, SECONDS, SAMPLES: 32, lights, place });
const canvas = document.createElement('canvas');
canvas.width = W;
canvas.height = H;
document.body.append(canvas);
const g = canvas.getContext('2d');

function text(words, y, size, fill, pop = 0, alpha = 1) {
  if (alpha <= 0) return;
  g.save();
  g.globalAlpha = alpha;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  g.font = `900 ${size}px "Arial Black", Arial`;
  g.translate(W / 2, y);
  const fit = Math.min(1, 960 / g.measureText(words).width);
  g.scale(fit * (1 + pop), fit * (1 + pop));
  g.shadowColor = 'rgba(0,0,0,.5)';
  g.shadowBlur = 24;
  g.lineWidth = size * 0.17;
  g.strokeStyle = '#120a24';
  g.strokeText(words, 0, 0);
  g.shadowBlur = 0;
  g.fillStyle = fill;
  g.fillText(words, 0, 0);
  g.restore();
}
function picture(time) {
  const t = draw(time);
  g.drawImage(renderer.domElement, 0, 0);
  const words = clock(t);
  const beat = Math.exp(-(t % 1) * 9);
  if (words === '2027') text('2027', 250, 230, '#ffd23c', 0.35 * Math.exp(-(t - MIDNIGHT) * 5));
  else
    text(
      words,
      230,
      150,
      t > 9.95 && t < MIDNIGHT ? '#ff5a4c' : '#ffffff',
      (t > 9.95 ? 0.09 : 0.03) * beat,
    );
  const start = 1 - smooth(2.3, 2.6, t) + smooth(16, 16.2, t);
  text('LAST ONE IN WINS', 372, 76, '#ffd23c', 0, start);
  if (t > by.gold.in + 0.1 && t < 14.2)
    text(
      'GOLD WINS!',
      430,
      104,
      '#ffc21f',
      0.4 * Math.exp(-(t - by.gold.in - 0.1) * 8),
      1 - smooth(13.95, 14.15, t),
    );
  if (t > LAUNCH && t < 15.6)
    text(
      'GREEN: TOO LATE',
      430,
      88,
      '#3dff6e',
      0.3 * Math.exp((LAUNCH - t) * 9),
      1 - smooth(15.4, 15.6, t),
    );
  POPS.forEach((b, i) => {
    const d = t - b.in - 0.1;
    if (d < 0 || d > 1.15 || i === POPS.length - 1) return;
    text(
      `${b.id.toUpperCase()} IS OUT!`,
      372,
      84,
      b.color,
      0.3 * Math.exp(-d * 9),
      1 - smooth(0.95, 1.15, d),
    );
  });
}

window.seconds = SECONDS;
window.piece = 240;
window.still = (t) => {
  picture(t);
  return canvas.toDataURL('image/jpeg', 0.92).split(',')[1];
};
window.thumbnail = () => window.still(0.2);
recorder(canvas, picture);
window.ready = true;
