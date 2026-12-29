/** Film 030: a hamster and nine tuning forks, each twice as big. The last one is too low to hear, and still something hums. */
import * as THREE from 'three';
import { lens, stage } from '/last/lens.js';
import { recorder } from '/race/encode.js';
import { sittingCat } from '/table/cat.js';
import { makeHamster } from '/wheel/hamster.js';
import {
  BOOP,
  bent,
  CAT,
  CATPLACE,
  camera,
  clamp,
  FORKS,
  hash,
  lerp,
  PAW,
  PURR,
  purr,
  REVEAL,
  RUMBLE,
  SECONDS,
  smooth,
  TOUCH,
  hamster as walk,
} from './model.mjs';
import { COLOURS, fork, pebbles, ripple, seeds, v, world } from './props.js';

const [W, H] = [1080, 1920];
const TAU = Math.PI * 2;
const renderer = stage(W, H);
const scene = new THREE.Scene();
{
  const s = new THREE.Scene();
  s.background = new THREE.Color('#7fb4ea');
  for (const [x, y, z, w, h, c, k] of [
    [-6, 6, 5, 5, 4, '#fff0d8', 9],
    [7, 4, 4, 2, 6, '#e4f0ff', 5],
    [0, 9, 0, 6, 6, '#ffffff', 2.5],
    [0, -4, 0, 30, 30, '#7f9a5a', 0.4],
    [-9, 3, -3, 3, 8, '#ffffff', 3],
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
  scene.environmentIntensity = 0.62;
}
const sun = new THREE.DirectionalLight('#ffe9c6', 2.7);
const dome = new THREE.DirectionalLight('#c4dcff', 0.9);
for (const [light, size] of [
  [sun, 4096],
  [dome, 2048],
]) {
  light.castShadow = true;
  light.shadow.mapSize.set(size, size);
  light.shadow.bias = -0.0006;
  light.shadow.normalBias = 0.03;
}
const lights = [
  { light: sun, dir: v(-0.75, 0.85, 0.8), wide: 0.08, centre: v(0, 2, -4), reach: 15 },
  { light: dome, dir: v(0.3, 1, 0.4), wide: 0.8, centre: v(0, 2, -4), reach: 15 },
];
scene.fog = new THREE.Fog('#7fc3fb', 100, 1000);

const all = new THREE.Group();
scene.add(all);
const { g: land, dome: heaven } = world(FORKS);
scene.add(heaven);
all.add(land);
const row = FORKS.map((f, i) => {
  const o = fork(COLOURS[i]);
  o.scale.setScalar(f.high);
  o.position.set(...f.centre);
  // The front looks at the first picture.
  o.rotation.y = i ? Math.atan2(-f.centre[0], 8 - f.centre[2]) : 0.12;
  all.add(o);
  return o;
});

const SIZE = 2.08;
const hamster = makeHamster();
const fur = ripple(hamster.holder);
all.add(hamster.holder);
const cat = sittingCat(SECONDS);
cat.holder.scale.setScalar(CAT);
all.add(cat.holder);

const stones = pebbles(
  [5, 6, 7, 8].map((n) => [FORKS[n].spot[0], FORKS[n].spot[2], n]),
  46,
);
all.add(stones.o);
const SEEDS = 9;
const food = seeds(SEEDS);
all.add(food);
const helper = new THREE.Object3D();

/** How strongly a fork shakes him now: which one, how long ago, how much. */
function shaken(t) {
  let n = 0;
  TOUCH.forEach((at, i) => {
    if (t >= at) n = i;
  });
  const d = t - TOUCH[n];
  const k =
    d < 0 || n === 8
      ? 0
      : Math.min(1, d * 40) * Math.exp(-d * (2.6 - 0.12 * n)) * (1 - smooth(0.8, 1.15, d));
  return { n, d, k };
}

function place(t) {
  const c = camera(t);
  const z = 1 / c.zoom;
  all.scale.setScalar(z);
  all.position.set(-c.centre[0] * z, 0, -c.centre[2] * z);
  scene.fog.near = 500 * z;
  scene.fog.far = 9000 * z;
  heaven.scale.setScalar(11000);
  row.forEach((o, i) => {
    o.morphTargetInfluences[0] = bent(FORKS[i], t);
  });

  const h = walk(t);
  const { n, d, k } = shaken(t);
  const hum = purr(t);
  const rung = t >= BOOP ? Math.exp(-(t - BOOP) * 1.1) * Math.min(1, (t - BOOP) * 60) : 0;
  const f = FORKS[n].hertz;
  const low = n / 7;
  // Rings in the coat: short and quick for the high ones, long and slow for the low ones.
  const amp = lerp(0.006, 0.05, low ** 1.3);
  fur.wave.value.set(
    k * amp + hum * 0.03 + rung * 0.014,
    lerp(60, 9, low ** 0.6),
    (k ? f * d : PURR * t) * TAU,
    0,
  );
  // At 128 Hz every hair stands on end.
  const fluffy =
    n === 5
      ? (smooth(0, 0.1, d) + 0.25 * Math.sin(d * 34) * Math.exp(-d * 7)) * (1 - smooth(1.2, 1.5, d))
      : 0;
  const proud =
    smooth(RUMBLE + 0.3, RUMBLE + 0.9, t) * (1 - smooth(REVEAL[1] + 0.05, REVEAL[1] + 0.2, t));
  fur.hair.value = 1 + 3.6 * fluffy + 0.5 * proud;
  fur.face.value = 1 + 0.9 * fluffy + 0.3 * proud;

  const buzz = (m, q) => Math.sin(TAU * q * t + m * 2.1);
  // 256 Hz: his belly is a jelly. 64 Hz: the ground throws him up. 32 Hz: he slides away like a phone on a table.
  const jelly =
    n === 4 ? 0.2 * Math.exp(-d * 2.2) * Math.sin(d * TAU * 5) * (1 - smooth(0.8, 1.0, d)) : 0;
  // The very first ting makes him jump.
  const fright = n === 0 && d > 0.05 && d < 0.47;
  const leap = n === 6 ? (d % 0.4) / 0.4 : fright ? (d - 0.05) / 0.42 : 0;
  const high = n === 6 && d < 1.2 ? 1.5 - 0.5 * Math.floor(d / 0.4) : fright ? 0.85 : 0;
  const hop = 4 * high * leap * (1 - leap);
  const squash = high
    ? 0.16 * Math.max(0, 1 - Math.min(leap, 1 - leap) * 7) - 0.07 * Math.sin(leap * Math.PI)
    : 0;
  const slip = n === 7 ? smooth(0.05, 0.95, d) * (1 - smooth(1.25, 1.6, d)) : 0;
  const shake = (n >= 3 ? k * lerp(0.012, 0.11, (n - 3) / 4) : k * 0.006) + hum * 0.045;
  const q = n === 7 ? 32 : n === 6 ? 64 : 47;
  hamster.holder.position.set(
    h.at[0] - slip * 0.5 + shake * buzz(1, q) + rung * 0.05 * buzz(1, 173),
    hop + shake * 0.6 * Math.abs(buzz(2, q)),
    h.at[2] + slip * 0.8 + shake * 0.5 * buzz(3, q),
  );
  hamster.holder.rotation.y = h.yaw + (n === 7 ? -slip * TAU + k * 0.2 * buzz(5, 9) : 0);
  hamster.holder.rotation.z = high
    ? 0.22 * Math.sin(leap * TAU) * (Math.floor(d / 0.4) % 2 ? -1 : 1)
    : 0;
  const press = h.lean ?? 0;
  const thin = 1 + rung * 0.06 * buzz(4, 173);
  hamster.holder.scale.set(
    SIZE * (1 + 0.07 * shake * 8 * buzz(6, q) + 0.13 * fluffy + 0.6 * squash - 0.7 * jelly) * thin,
    (SIZE * (1 - 0.05 * press + 0.1 * fluffy - squash + jelly)) / thin,
    SIZE * (1 + 0.1 * fluffy + 0.6 * squash - 0.7 * jelly),
  );
  const blink = (at) => 1 - Math.min(1, Math.abs(t - at) / 0.07);
  const seen = smooth(REVEAL[1] + 0.05, REVEAL[1] + 0.35, t);
  const wonder = smooth(15.05, 15.3, t) * (1 - smooth(15.75, 15.95, t));
  const shut = Math.max(
    0.9 * clamp(press * 1.5 - 0.5) * (t > 1 && t < 13 ? 1 : 0),
    n === 2 ? 0.85 * smooth(0.1, 0.2, d) * (1 - smooth(0.6, 0.75, d)) : 0,
    proud > 0.5 ? 1 : 0,
    blink(15.6),
    blink(REVEAL[1] + 0.75),
    blink(BOOP),
    smooth(BOOP + 0.75, BOOP + 0.85, t),
  );
  // Between two touches he looks at us, then up at the next one.
  const after = h.run ? 0 : smooth(0.15, 0.4, d) * (n < 8 ? 1 : 0);
  let turn = [lerp(-0.1, -0.62, after) * (h.run ? 0.2 : 1), lerp(-0.12 * press, 0.06, after)];
  if (n === 8) {
    const up = smooth(13.8, 14.1, t) * (1 - smooth(14.8, 15.1, t));
    turn = [lerp(-0.25, -0.75, wonder), 0.55 * up + 0.05 * wonder];
    const front = smooth(15.75, 16.2, t);
    turn = [lerp(turn[0], -0.15, front), lerp(turn[1], 0.12, front)];
    turn = [
      lerp(turn[0], -0.85, seen * (1 - smooth(18.9, 19.1, t))),
      lerp(turn[1], 0.34, seen * (1 - smooth(18.9, 19.1, t))),
    ];
    const small = smooth(18.95, 19.15, t);
    turn = [lerp(turn[0], -0.1, small), lerp(turn[1], 0.02, small)];
  }
  hamster.pose({
    stride: t * 7.5,
    run: h.run,
    turn,
    tilt:
      0.16 * wonder * Math.sin((t - 15.05) * 6) +
      0.09 * proud * Math.sin(t * 9) +
      k * low * 0.08 * buzz(7, 21),
    shut,
    puff:
      (n === 2 ? 1.6 * k * (0.7 + buzz(8, 13)) : 0) +
      0.9 * fluffy +
      hum * 0.4 * buzz(9, 27) +
      0.5 * proud,
  });

  // Sunflower seeds jump out of his cheeks at 512 Hz.
  for (let i = 0; i < SEEDS; i++) {
    const born = TOUCH[3] + 0.06 + i * 0.075;
    const e = t - born;
    const s = FORKS[3];
    const side = i % 2 ? 1 : -1;
    const a = s.yaw - 0.45 + side * (0.35 + 0.5 * hash(i, 2));
    const go = [
      Math.sin(a) * (1.6 + 1.6 * hash(i, 3)),
      4.2 + 2.4 * hash(i, 4),
      Math.cos(a) * (1.8 + 1.6 * hash(i, 3)),
    ];
    const from = [s.spot[0] + s.n[0] * 1.35, 1.12, s.spot[2] + s.n[1] * 1.35];
    const land = (go[1] + Math.sqrt(go[1] ** 2 + 2 * 15 * (from[1] - 0.12))) / 15;
    const u = clamp(e, 0, land);
    helper.position.set(
      from[0] + go[0] * u,
      from[1] + go[1] * u - 7.5 * u * u,
      from[2] + go[2] * u,
    );
    const w = u * (9 + 8 * hash(i, 5));
    helper.rotation.set(e > land ? Math.PI / 2 : w, 0.4 * i, w * 0.6);
    helper.scale.setScalar(e > 0 ? 1 : 0);
    helper.updateMatrix();
    food.setMatrixAt(i, helper.matrix);
  }
  food.instanceMatrix.needsUpdate = true;
  // Pebbles dance when it gets low.
  stones.list.forEach((s, i) => {
    const mine = s.n === 8 ? hum : n === s.n ? k : 0;
    const beat = s.n === 6 ? 3.1 : s.n === 5 ? 4.2 : 3.6;
    const jump = mine * (0.25 + 0.5 * s.q) * Math.abs(Math.sin((t * beat + s.q * 3) * Math.PI));
    helper.position.set(s.x, s.s * 0.4 + jump, s.z);
    helper.rotation.set(mine * 3 * Math.sin(t * 9 + i), s.q * 6, 0);
    helper.scale.setScalar(s.s);
    helper.updateMatrix();
    stones.o.setMatrixAt(i, helper.matrix);
  });
  stones.o.instanceMatrix.needsUpdate = true;

  // The cat slips in behind him while he is busy being proud.
  cat.holder.visible = t > 16.1;
  const come = smooth(16.15, 16.95, t);
  cat.holder.position.set(CATPLACE[0] - 16 * (1 - come), 0, CATPLACE[2]);
  const reach = smooth(PAW, BOOP - 0.18, t);
  const tap = smooth(BOOP - 0.18, BOOP, t) - 0.85 * smooth(BOOP + 0.06, BOOP + 0.4, t);
  const at = [0.24, 0.08, 0.02].map((x, i) =>
    lerp(lerp(x, [-0.22, 0.95, 0.18][i], reach), [-0.32, 0.53, 0.2][i], clamp(tap)),
  );
  cat.pose({
    at,
    press: clamp(tap),
    look: [0.0, lerp(-0.2, -0.36, smooth(REVEAL[1], REVEAL[1] + 0.4, t))],
    tilt: 0.05 * Math.sin(t * 1.4),
    lid: lerp(0.44, 0.26, smooth(18.8, 19.2, t)) + 0.4 * blink(19.4),
    sly: 0.18,
    t,
    bob: hum * 0.006 * buzz(3, PURR),
  });

  const jolt = (n >= 6 ? k * 0.02 : 0) + hum * 0.012;
  const from = v(...c.off).add(v(jolt * buzz(1, 21), jolt * buzz(2, 26), 0));
  const look = v(...c.look).add(v(jolt * buzz(3, 23), jolt * buzz(4, 19), 0));
  const wide = c.zoom > 3 || (t > 13.95 && t < 15.4);
  return {
    from,
    look,
    focus: v(0, 1, 0.3 * z),
    open: wide
      ? 0.004
      : lerp(0.07, 0.16, smooth(15.6, 16.2, t) * (1 - smooth(REVEAL[0], REVEAL[1], t))),
    fov: c.fov,
  };
}

const drawAll = lens({
  renderer,
  scene,
  W,
  H,
  SECONDS,
  SAMPLES: 24,
  lights,
  place,
  near: 0.35,
  far: 16000,
});
const canvas = document.createElement('canvas');
canvas.width = W;
canvas.height = H;
document.body.append(canvas);
const g = canvas.getContext('2d');
function text(words, x, y, size, fill, { pop = 0, alpha = 1, turn = 0 } = {}) {
  if (alpha <= 0 || !words) return;
  g.save();
  g.globalAlpha = alpha;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  g.font = `900 ${size}px "Arial Black", Arial`;
  g.translate(x, y);
  g.rotate(turn);
  const fit = Math.min(1 + pop, 1000 / g.measureText(words).width);
  g.scale(fit, fit);
  g.lineWidth = size * 0.17;
  g.strokeStyle = '#1b1420';
  g.strokeText(words, 0, 0);
  g.fillStyle = fill;
  g.fillText(words, 0, 0);
  g.restore();
}
const pop = (t, at) => 0.3 * Math.exp(-Math.max(0, t - at) * 10);
function picture(t) {
  drawAll(t);
  g.drawImage(renderer.domElement, 0, 0);
  const title = 1 - smooth(1.4, 1.58, t);
  text('EVERY FORK IS', W / 2, 160, 88, '#ffffff', { alpha: title });
  text('2X BIGGER', W / 2, 268, 124, '#ffd23c', { alpha: title });
  let n = 0;
  TOUCH.forEach((at, i) => {
    if (t >= at) n = i;
  });
  const d = t - TOUCH[n];
  const wobble = Math.sin(t * 160) * 0.02 * Math.exp(-Math.max(0, d) * 3);
  if (n > 0 && t < RUMBLE + 0.35)
    text(`${FORKS[n].hertz} HZ`, W / 2, 250, 156, COLOURS[n], {
      pop: pop(t, TOUCH[n]),
      turn: wobble,
    });
  if (t > 14.35 && t < 15.3) {
    text('TOO LOW', W / 2, 1290, 124, '#ffffff', { pop: pop(t, 14.35) });
    text('TO HEAR', W / 2, 1420, 124, '#ffffff', { pop: pop(t, 14.35) });
  }
  if (t > RUMBLE + 0.5 && t < REVEAL[1])
    text('27 HZ ???', W / 2, 250, 150, '#ffffff', {
      pop: pop(t, RUMBLE + 0.5),
      turn: 0.014 * Math.sin(t * 150),
    });
  if (t >= REVEAL[1] && t < PAW + 0.1)
    text('PURRRRR', W / 2, 170, 170, '#ff8a1c', {
      pop: pop(t, REVEAL[1]),
      turn: 0.022 * Math.sin(t * 150),
    });
  if (t > BOOP) {
    text('4096 HZ', W / 2, 250, 156, COLOURS[0], {
      pop: pop(t, BOOP),
      turn: Math.sin(t * 160) * 0.02 * Math.exp(-(t - BOOP) * 3),
    });
  }
}

window.seconds = SECONDS;
window.piece = 240;
window.still = (t) => {
  picture(t);
  return canvas.toDataURL('image/jpeg', 0.92).split(',')[1];
};
window.thumbnail = () => window.still(18.6);
recorder(canvas, picture);
window.ready = true;
