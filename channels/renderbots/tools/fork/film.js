/** Film 030: a hamster tries to stay awake. Five soft forks, each one octave lower, and then the cat purrs. */
import * as THREE from 'three';
import { lens, stage } from '/last/lens.js';
import { recorder } from '/race/encode.js';
import { duck } from '/snow/props.js';
import { sittingCat } from '/table/cat.js';
import { makeHamster } from '/wheel/hamster.js';
import {
  awake,
  BLOWBALLS,
  BUMP,
  bent,
  CAT,
  CATPLACE,
  camera,
  clamp,
  FORKS,
  LEAVE,
  lerp,
  NOD,
  PAW,
  purr,
  SECONDS,
  SHIFT,
  smooth,
  THINGS,
  TOUCH,
  tone,
  hamster as walk,
} from './model.mjs';
import { COLOURS, dandelions, fork, jelly, ripple, sand, v, water, world } from './props.js';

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
cat.holder.position.set(...CATPLACE);
all.add(cat.holder);

const bowl = water();
const plate = sand();
const pudding = jelly();
[bowl, plate, pudding].forEach((o, i) => {
  o.g.position.set(...THINGS[i].at);
  all.add(o.g);
});
const boat = duck();
boat.scale.setScalar(0.3);
bowl.g.add(boat);
const blow = dandelions(BLOWBALLS);
all.add(blow.g);
const helper = new THREE.Object3D();
const UP = v(0, 1, 0);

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
  const n = h.i;
  const d = t - TOUCH[n];
  const k = tone(n, t);
  const hum = purr(t);
  const tired = 1 - awake(t);
  const buzz = (m, q) => Math.sin(TAU * q * t + m * 2.1);

  // Water: rings run outwards, then the star of a singing bowl stands in them.
  const w = Math.max(0, t - TOUCH[0]);
  bowl.wave.value.set(0.02 * tone(0, t), w, w * 0.8, 0.026 * smooth(0.5, 1.5, w) * tone(0, t));
  boat.position.set(
    -0.5 + 0.03 * Math.sin(w * 1.3),
    bowl.level - 0.045 + 0.02 * tone(0, t) * Math.sin(w * 7),
    0.3 + 0.03 * Math.cos(w * 1.1),
  );
  boat.rotation.set(
    0.07 * tone(0, t) * Math.sin(w * 6),
    0.5 + 0.5 * w * 0.5,
    0.06 * tone(0, t) * Math.sin(w * 7 + 1),
  );
  // Sand: grain by grain into the first pattern, then into the second.
  plate.go.value.set(clamp((t - TOUCH[1] - 0.08) / 1.15), clamp((t - SHIFT) / 1.35), tone(1, t), t);
  // Jelly: swings slower than it sounds, or nobody could see it.
  const j = t - TOUCH[2];
  const swing = j < 0 ? 0 : Math.min(1, j * 14) * Math.exp(-j * 0.75);
  pudding.bend.value.set(
    0.24 * swing * Math.sin(j * TAU * 2.3),
    0.12 * swing * Math.sin(j * TAU * 2.3 + 1.3),
    0.12 * swing * Math.sin(j * TAU * 4.6 + 0.6),
    swing * Math.sin(j * 60),
  );

  // Fluff: every hair stands up softly and lies down again.
  const e = t - TOUCH[3];
  const fluffy =
    n === 3 && e > 0
      ? smooth(0, 0.35, e) *
        (1 + 0.06 * Math.sin(e * 9) * Math.exp(-e)) *
        (1 - smooth(1.75, 2.45, e))
      : 0;
  fur.wave.value.set(
    k * lerp(0.004, 0.016, n / 4) + hum * 0.007,
    lerp(46, 12, n / 4),
    (hum ? 27 * t : (FORKS[n].hertz / 2 ** Math.max(0, 5 - n)) * Math.max(0, d)) * TAU,
    0,
  );
  fur.hair.value = 1 + 2.3 * fluffy;
  fur.face.value = 1 + 0.8 * fluffy;

  // His head sinks, he sleeps, he jerks up as if nothing had happened.
  const nod = smooth(NOD - 1.05, NOD - 0.12, t) * (1 - smooth(NOD - 0.02, NOD + 0.08, t));
  const start = t > NOD && t < NOD + 0.34 ? (t - NOD) / 0.34 : 0;
  const wide = smooth(NOD, NOD + 0.06, t) * (1 - smooth(NOD + 0.75, NOD + 1.0, t));
  const wobble = n === 2 && j > 0 ? 0.085 * swing * Math.sin(j * TAU * 2.3 - 0.5) : 0;

  const melt = n === 4 ? smooth(TOUCH[4] + 0.15, LEAVE[4] + 0.1, t) : 0;
  const slide = h.slide ?? 0;
  const bump = t > BUMP ? Math.exp(-(t - BUMP) * 5) * Math.sin((t - BUMP) * 17) : 0;
  const shake = slide * 0.022 + hum * 0.007 + (n >= 2 ? k * 0.006 : 0);
  hamster.holder.position.set(
    h.at[0] + shake * buzz(1, 32),
    4 * 0.32 * start * (1 - start) + shake * 0.5 * Math.abs(buzz(2, 32)),
    h.at[2] + shake * 0.5 * buzz(3, 32) - 0.06 * bump,
  );
  hamster.holder.rotation.set(0, h.yaw, wobble * 1.3);
  const press = h.lean ?? 0;
  const breath = 0.018 * melt * Math.sin((t - BUMP) * TAU * 0.42);
  hamster.holder.scale.set(
    SIZE * (1 + 0.1 * fluffy + 0.1 * melt - wobble * 0.5 + 0.05 * bump),
    SIZE * (1 - 0.04 * press + 0.08 * fluffy - 0.17 * melt + wobble * 0.7 + breath - 0.04 * bump),
    SIZE * (1 + 0.08 * fluffy + 0.07 * melt - 0.06 * bump),
  );
  const blink = (at, long = 0.09) => 1 - Math.min(1, Math.abs(t - at) / long);
  const sleepy = clamp(tired * 0.95) * (press > 0 ? 0.6 : 1);
  const shut = Math.max(
    sleepy * (1 - wide),
    nod > 0.55 ? 1 : nod * 1.2,
    clamp(press * 1.6 - 0.7),
    fluffy > 0.5 ? 1 : 0,
    melt > 0.6 ? 1 : 0,
    blink(2.4, 0.16),
    blink(5.9, 0.2),
    blink(NOD + 0.5, 0.06),
  );
  // He watches the thing, the head a little heavier every time.
  const see = h.run || press > 0.4 ? 0 : smooth(0.25, 0.7, d);
  const front = n < 3 ? see : 0;
  const turn = [
    lerp(-0.12, 0.08 + 0.1 * Math.sin(t * 1.1), front) * (n === 3 ? 0.4 : 1),
    lerp(-0.05 - 0.1 * press, -0.27 + 0.1 * tired, front) -
      0.42 * nod +
      0.42 * wide -
      0.16 * melt +
      0.12 * fluffy,
  ];
  hamster.pose({
    stride: t * lerp(6.6, 4.8, tired),
    run: h.run * 0.92,
    turn,
    tilt:
      front * 0.13 * Math.sin(t * 1.9) +
      0.16 * nod -
      wobble * 0.9 +
      0.1 * melt * smooth(BUMP, BUMP + 0.8, t),
    shut: clamp(shut),
    puff: 0.5 * fluffy + 0.25 * melt + (n === 2 ? 3.2 * wobble : 0) + 0.12 * hum * buzz(9, 27),
  });

  // Blowballs: the tone comes, and the seeds let go one after the other.
  blow.list.forEach((s, i) => {
    const off = TOUCH[3] + 0.12 + 1.5 * s.q ** 1.3 + 0.12 * s.k;
    const u = Math.max(0, t - off);
    const free = s.p > 0.16 ? u : 0;
    const go = 1 - Math.exp(-free * 1.6);
    const dir = s.dir;
    helper.position.set(
      s.head.x +
        dir.x * (0.06 + 0.5 * go) -
        0.34 * free * go +
        0.16 * Math.sin(free * 1.7 + s.p * 6) * go,
      s.head.y + dir.y * (0.06 + 0.3 * go) + 0.62 * free * go * (0.7 + 0.6 * s.p),
      s.head.z +
        dir.z * (0.06 + 0.5 * go) -
        0.3 * free * go +
        0.14 * Math.cos(free * 1.4 + s.q * 6) * go,
    );
    helper.quaternion.setFromUnitVectors(
      UP,
      dir
        .clone()
        .lerp(v(0.35 * Math.sin(free * 1.3 + s.p * 9), 1, 0.3 * Math.cos(free + s.q * 9)), go)
        .normalize(),
    );
    helper.scale.setScalar(t > TOUCH[3] + 5 ? 0 : 0.82);
    helper.updateMatrix();
    blow.o.setMatrixAt(i, helper.matrix);
  });
  blow.o.instanceMatrix.needsUpdate = true;

  // The cat: she only looks down, then puts her paw over him.
  const lay = smooth(PAW[0], PAW[1], t);
  const arc = 4 * lay * (1 - lay);
  cat.pose({
    // Up beside him, over, and down.
    at: [
      lerp(0.24, -0.13, smooth(0.3, 0.85, lay)),
      lerp(0.08, 0.514, smooth(0, 0.55, lay)) + 0.22 * arc,
      lerp(0.04, 0.0, lay) + 0.03 * arc,
    ],
    press: lay * 0.9,
    look: [
      lerp(0.05, -0.08, smooth(BUMP, BUMP + 0.9, t)),
      lerp(-0.02, -0.42, smooth(BUMP + 0.1, BUMP + 1.0, t)),
    ],
    tilt: 0.05 * Math.sin(t * 0.9) - 0.06 * smooth(19, 20, t),
    // Never quite shut: her lids are half balls and would look like oranges.
    lid: lerp(0.42, 0.5, smooth(20.1, 21.4, t)),
    sly: 0.06,
    t,
    bob: hum * 0.0018 * buzz(3, 27),
  });

  const jolt = hum * 0.0015;
  const low = c.off[1] > 2.9;
  return {
    from: v(...c.off).add(v(jolt * buzz(1, 21), jolt * buzz(2, 26), 0)),
    look: v(...c.look),
    focus: v(0, 0.8 * z, (low ? 1.6 : 0.7) * z),
    open: c.zoom > 1.35 ? 0.02 : 0.06,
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
const pop = (t, at) => 0.16 * Math.exp(-Math.max(0, t - at) * 7);
const fade = (a, b, t) => smooth(a, a + 0.25, t) * (1 - smooth(b - 0.25, b, t));

/** The meter: from green to a sleepy violet. */
function meter(t) {
  if (window.wordless) return;
  const left = awake(t);
  const [x, y, w, h] = [190, 372, 700, 62];
  const c = new THREE.Color().setHSL(lerp(0.72, 0.34, left), 0.75, 0.58);
  g.save();
  g.lineJoin = 'round';
  g.fillStyle = 'rgba(27,20,32,.78)';
  g.beginPath();
  g.roundRect(x - 12, y - 12, w + 24, h + 24, 43);
  g.fill();
  g.fillStyle = `#${c.getHexString(THREE.LinearSRGBColorSpace)}`;
  if (left > 0.012) {
    g.beginPath();
    g.roundRect(x, y, Math.max(h, w * left), h, 31);
    g.fill();
  }
  g.fillStyle = '#ffffff';
  g.textBaseline = 'middle';
  g.font = '900 40px "Arial Black", Arial';
  g.textAlign = 'left';
  g.fillText('AWAKE', x + 28, y + h / 2 + 3);
  g.textAlign = 'right';
  g.fillText(`${Math.round(left * 100)} %`, x + w - 26, y + h / 2 + 3);
  g.restore();
}

function picture(t) {
  drawAll(t);
  g.drawImage(renderer.domElement, 0, 0);
  const title = 1 - smooth(1.9, 2.15, t);
  text('TRY TO', W / 2, 150, 92, '#ffffff', { alpha: title });
  text('STAY AWAKE', W / 2, 262, 132, '#ffe08a', { alpha: title });
  TOUCH.forEach((at, i) => {
    const from = i ? at : 2.15;
    const to = i < 4 ? LEAVE[i] + 0.2 : BUMP;
    if (t < from || t > to) return;
    text(`${FORKS[i].hertz} HZ`, W / 2, 226, 150, COLOURS[i], {
      pop: pop(t, from),
      alpha: fade(from - 0.2, to, t),
    });
  });
  if (t > 18.1)
    text('CAT: 27 HZ', W / 2, 226, 138, '#ffb45c', { pop: pop(t, 18.1), alpha: fade(18, 21.1, t) });
  if (t > 21.1) text('ARE YOU STILL', W / 2, 150, 84, '#ffffff', { alpha: smooth(21.1, 21.35, t) });
  if (t > 21.1)
    text('AWAKE?', W / 2, 258, 140, '#ffe08a', {
      alpha: smooth(21.1, 21.35, t),
      pop: pop(t, 21.1),
    });
  meter(t);
  // Zzz, on the clock of his breath.
  for (let i = 0; i < 5; i++) {
    const u = (t - (18.3 + i * 0.95)) / 2.1;
    if (u <= 0 || u >= 1) continue;
    text('Z', 800 + 110 * u + 26 * Math.sin(u * 7 + i), 1290 - 420 * u, 70 + 80 * u, '#c9bbff', {
      alpha: Math.min(1, u * 5) * (1 - u) ** 0.7,
      turn: 0.25 * Math.sin(u * 5 + i),
    });
  }
}

/** How far the cat's legs stay away from him while he glides in and sleeps: 0 = they touch his skin, in units. */
window.measure = () => {
  const p = v();
  const q = v();
  const out = {};
  for (let t = 15.7; t < SECONDS; t += 0.05) {
    place(t);
    all.updateMatrixWorld(true);
    const parts = [hamster.holder.children[0], hamster.holder.children[1]];
    const size = [v(0.43, 0.4, 0.5), v(0.45, 0.41, 0.42)];
    [cat.sitsOn, cat.strikes].forEach((leg, l) => {
      let low = 9;
      leg.traverse((o) => {
        if (!o.isMesh || o.isInstancedMesh) return;
        const at = o.geometry.attributes.position;
        for (let i = 0; i < at.count; i += 5) {
          p.fromBufferAttribute(at, i).applyMatrix4(o.matrixWorld);
          parts.forEach((part, n) => {
            q.copy(p);
            part.worldToLocal(q);
            const long = q.length();
            low = Math.min(low, (long - long / q.divide(size[n]).length()) * SIZE);
          });
        }
      });
      const name = ['standing leg', 'other paw'][l];
      if (!out[name] || low < out[name][0])
        out[name] = [Number(low.toFixed(3)), Number(t.toFixed(2))];
    });
  }
  return out;
};
window.seconds = SECONDS;
window.piece = 240;
window.still = (t) => {
  picture(t);
  return canvas.toDataURL('image/jpeg', 0.92).split(',')[1];
};
window.thumbnail = () => window.still(20.95);
recorder(canvas, picture);
window.ready = true;
