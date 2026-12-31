/** Film 031: the cat was always the boss. She sits still, the ages change; today nobody bows, except everybody inside the machine. */
import * as THREE from 'three';
import { lens, stage } from '/last/lens.js';
import { recorder } from '/race/encode.js';
import { sittingCat } from '/table/cat.js';
import {
  AGES,
  BACK,
  bow,
  by,
  clamp,
  cup,
  DESK,
  elbow,
  FLOOR,
  HALL,
  hash,
  lerp,
  mug,
  now,
  paw,
  SECONDS,
  shoulder,
  smooth,
  typed,
  wrist,
} from './model.mjs';
import { cups, hats, PEOPLE, PLACES, SCREEN, SETS, shards, v } from './props.js';
import { gap, outline } from './touch.js';

const [W, H] = [1080, 1920];
/** 4K: everything is planned in 1080 by 1920 and drawn twice as fine. */
const FINE = 2;
const renderer = stage(W * FINE, H * FINE);
const scene = new THREE.Scene();
const envOf = (sky, soil, key, cool) => {
  const s = new THREE.Scene();
  s.background = new THREE.Color(sky);
  for (const [x, y, z, w, h, c, k] of [
    [-6, 6, 5, 5, 4, key, 8],
    [7, 4, 4, 2, 6, cool, 5],
    [0, 9, 0, 6, 6, '#ffffff', 2.2],
    [0, -5, 2, 14, 14, soil, 0.7],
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
  return new THREE.PMREMGenerator(renderer).fromScene(s, 0.02).texture;
};
const sun = new THREE.DirectionalLight('#ffe6c4', 2.6);
const dome = new THREE.DirectionalLight('#c4d8ff', 0.9);
for (const [light, size] of [
  [sun, 4096],
  [dome, 2048],
]) {
  light.castShadow = true;
  light.shadow.mapSize.set(size, size);
  light.shadow.bias = -0.0006;
  light.shadow.normalBias = 0.02;
}
const lights = [
  { light: sun, dir: v(-0.5, 0.75, 0.85), wide: 0.12, centre: v(0, 0.8, -1), reach: 8.5 },
  { light: dome, dir: v(0.4, 1, 0.5), wide: 0.8, centre: v(0, 0.8, -1), reach: 8.5 },
];
/** Light of an age: sun, strength, dome, strength, what is mirrored. */
const LIGHT = {
  cave: ['#ffe0bc', 2.1, '#ffe8d0', 0.7, envOf('#5a5048', '#6a5440', '#ffe4c4', '#d8d0c8'), 0.62],
  egypt: ['#ffe0a8', 2.5, '#bfe0ff', 0.7, envOf('#8fc4ea', '#d8a860', '#fff0d0', '#e4f0ff'), 0.48],
  rome: ['#ffe8c8', 2.1, '#c4dcff', 0.6, envOf('#8abff0', '#cfc4b8', '#fff4e0', '#e4f0ff'), 0.42],
  castle: ['#ffd09a', 2.1, '#b8c4ff', 0.7, envOf('#565264', '#6a2030', '#ffd8a0', '#b0c0ff'), 0.7],
  moon: ['#ffffff', 2.7, '#9fc0ff', 0.35, envOf('#0c1020', '#8a8a90', '#ffffff', '#6fa0ff'), 0.62],
  today: ['#fff0dc', 2.4, '#c4dcff', 0.9, envOf('#7f98b0', '#b88858', '#fff0d8', '#d8e8ff'), 0.62],
  inside: ['#d8e0ff', 1.7, '#ff9fe8', 0.6, envOf('#18205a', '#101a48', '#c8d8ff', '#ff9fe8'), 0.75],
};
const setOf = (id) => (id === 'back' ? 'today' : id);

const sets = Object.fromEntries(
  Object.entries(SETS).map(([id, make]) => {
    const set = make();
    const who = PEOPLE[id];
    set.people = who
      ? PLACES.map(([x, z], i) => {
          const p = who(i);
          p.scale.setScalar(1.12);
          // The front two of the hall leave the question free.
          p.position.set(id === 'inside' && i < 2 ? x * 1.36 : x, FLOOR, z);
          p.rotation.y = Math.atan2(-0.34 - x, -0.92 - z);
          return p;
        })
      : [];
    if (set.people.length) set.add(...set.people);
    // In the hall nobody kneels in front of the question.
    if (id === 'inside') set.people[2].visible = false;
    set.visible = false;
    scene.add(set);
    return [id, set];
  }),
);
window.fineFur = 2;
const cat = sittingCat(SECONDS);
scene.add(cat.holder);
const hat = hats();
for (const o of Object.values(hat)) cat.eyes[0].parent.add(o);
const vessels = cups();
for (const o of Object.values(vessels)) scene.add(o);
const pieces = {
  cave: shards('#b5653a'),
  egypt: shards('#1f63d8'),
  today: shards('#ffffff'),
};
for (const o of Object.values(pieces)) scene.add(o);
// Coffee floats when there is no weight.
const drops = Array.from({ length: 7 }, (_, i) => {
  const o = new THREE.Mesh(
    new THREE.SphereGeometry(0.035 + 0.045 * hash(i, 3), 28, 20),
    new THREE.MeshPhysicalMaterial({ color: '#4a2412', roughness: 0.08, clearcoat: 1 }),
  );
  o.castShadow = true;
  scene.add(o);
  return o;
});
const helper = new THREE.Object3D();

/** The screen of the desk: he asks, it asks somebody else. */
const FONT = '"Arial Black", Arial';
function bubble(g, x, y, w, h, colour) {
  g.fillStyle = colour;
  g.beginPath();
  g.roundRect(x, y, w, h, 34);
  g.fill();
}
let shown = '';
function screen(t) {
  const words = typed(t);
  const caret = Math.floor(t * 4) % 2;
  const stage_ =
    t >= by.back.from
      ? 'no'
      : t >= DESK.answer + 0.12
        ? 'ask'
        : t >= DESK.typed + 0.08
          ? 'wait'
          : 'type';
  const dots = stage_ === 'ask' ? Math.floor((t - DESK.answer) * 6) % 4 : 0;
  const key = `${words}|${caret}|${stage_}|${dots}`;
  if (key === shown) return;
  shown = key;
  const { canvas: c, map } = sets.today;
  const g = c.getContext('2d');
  g.fillStyle = '#f3f6fb';
  g.fillRect(0, 0, 1160, 800);
  g.fillStyle = '#20263a';
  g.fillRect(0, 0, 1160, 92);
  g.fillStyle = '#ffffff';
  g.font = `900 46px ${FONT}`;
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  g.fillText('MY AI AGENT', 44, 48);
  g.fillStyle = '#4be08a';
  g.beginPath();
  g.arc(1100, 46, 15, 0, 7);
  g.fill();
  if (stage_ === 'no') {
    bubble(g, 330, 130, 790, 150, '#2f7bff');
    g.fillStyle = '#ffffff';
    g.font = `900 78px ${FONT}`;
    g.fillText('AM I THE BOSS?', 372, 208);
    bubble(g, 40, 320, 760, 420, '#ff3344');
    g.fillStyle = '#ffffff';
    g.font = `900 300px ${FONT}`;
    g.fillText('NO.', 105, 540);
    map.needsUpdate = true;
    return;
  }
  if (stage_ === 'ask') {
    // The whole screen says it, or nobody reads it on a phone.
    bubble(g, 40, 130, 1080, 630, '#ff7a1c');
    g.fillStyle = '#ffffff';
    g.font = `900 178px ${FONT}`;
    g.fillText('ASKING', 100, 270, 960);
    g.fillText('THE BOSS', 100, 450, 960);
    for (let i = 0; i < dots; i++) g.fillRect(110 + i * 110, 600, 66, 66);
  } else if (words) {
    bubble(g, 40, 200, 1080, 260, '#2f7bff');
    g.fillStyle = '#ffffff';
    g.font = `900 112px ${FONT}`;
    g.fillText(words + (stage_ === 'type' && caret ? '|' : ''), 84, 336, 1000);
  }
  map.needsUpdate = true;
}
let paper = '';
function question(t) {
  const no = t >= HALL.stamp;
  const on = t >= HALL.paper;
  const key = `${no}|${on}|${no ? Math.floor((t - HALL.stamp) * 9) % 2 && t < HALL.stamp + 0.6 : ''}`;
  if (key === paper) return;
  paper = key;
  const { canvas: c, map } = sets.inside;
  const g = c.getContext('2d');
  g.fillStyle = no ? '#ff2f3f' : '#0d1638';
  g.fillRect(0, 0, 1360, 660);
  g.strokeStyle = no ? '#ffffff' : '#38e8ff';
  g.lineWidth = 16;
  g.strokeRect(22, 22, 1316, 616);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#ffffff';
  if (no) {
    g.font = `900 430px ${FONT}`;
    g.fillText('NO.', 680, 355);
  } else if (on) {
    g.fillStyle = '#9fdcff';
    g.font = `900 92px ${FONT}`;
    g.fillText('A HUMAN ASKS:', 680, 180);
    g.fillStyle = '#ffffff';
    g.font = `900 150px ${FONT}`;
    g.fillText('“AM I THE BOSS?”', 680, 390, 1240);
  } else {
    g.fillStyle = '#38e8ff';
    g.font = `900 150px ${FONT}`;
    g.fillText('THE BOSS', 680, 340);
  }
  map.needsUpdate = true;
}

const pulse = (t, at, wide = 0.09) => Math.max(0, 1 - Math.abs(t - at) / wide);
/** Her face. While she pushes she looks at the cup, then at us, and never at what she broke. */
function acting(t, x) {
  let look = [0.05, 0];
  let lid = 0.36;
  const to = (from, until, yaw, pitch, wide = 0.36) => {
    const k = smooth(from, from + 0.16, t) * (1 - smooth(until, until + 0.16, t));
    look = [lerp(look[0], yaw, k), lerp(look[1], pitch, k)];
    lid = lerp(lid, wide, k);
  };
  if (x.edge < 90) {
    const long = x.edge - x.touch;
    if (x.from > 0) to(x.from - 0.3, x.touch + 0.3 * long, 0.42, -0.24, 0.3);
    else to(-0.3, 0.5, 0.42, -0.24, 0.3);
    to(x.touch + 0.34 * long, x.touch + 0.72 * long, 0.04, 0.04, 0.42);
    if (x.id === 'moon') to(x.edge + 0.15, x.to + 0.5, 0.62, 0.4, 0.12);
  }
  if (x.id === 'today') {
    to(x.from - 0.3, DESK.grab, 0.42, -0.22, 0.3);
    to(DESK.grab + 0.05, DESK.saved + 0.1, -0.35, 0.1, 0);
    to(DESK.saved + 0.25, DESK.typed, 0.02, 0.05, 0.5);
    to(DESK.answer, 13.6, -0.75, -0.02, 0.4);
  }
  if (x.id === 'inside') {
    to(x.from - 0.3, HALL.paper + 0.1, 0.02, 0.08, 0.45);
    to(HALL.paper + 0.2, HALL.stamp - 0.4, 0.05, -0.36, 0.3);
    to(HALL.stamp - 0.3, x.to + 0.4, 0.05, 0.02, 0.42);
  }
  if (x.id === 'back') to(x.from - 0.3, BACK.given + 0.05, -0.28, 0.08, 0.42);
  for (const b of [0.95, 3.1, 4.65, 6.0, 7.6, 11.3, 13.8, 16.5, 17.6, 19.5])
    lid = lerp(lid, 1, pulse(t, b));
  return { look, lid };
}

const CAMERA = {
  row: { from: [0.05, 1.75, 9.3], look: [-0.02, 0.95, 0], fov: 38 },
  desk: { from: [-0.75, 1.95, 9.3], look: [-0.8, 0.95, 0], fov: 38 },
  glass: {
    from: [SCREEN.at[0], SCREEN.at[1] + 0.02, SCREEN.at[2] + 0.75],
    look: SCREEN.at,
    fov: 38,
  },
};
const between = (a, b, k) => ({
  from: a.from.map((p, i) => lerp(p, b.from[i], k)),
  look: a.look.map((p, i) => lerp(p, b.look[i], k)),
  fov: lerp(a.fov, b.fov, k),
});
function view(t, x) {
  if (x.id === 'today')
    return between(CAMERA.desk, CAMERA.glass, clamp((t - DESK.dive) / (x.to - DESK.dive)) ** 2.4);
  if (x.id === 'back') {
    // Out of the glass, back to the desk; then slowly closer to the mug.
    const out = between(
      CAMERA.glass,
      CAMERA.desk,
      1 - (1 - clamp((t - x.from - 0.25) / 0.55)) ** 3,
    );
    return between(out, CAMERA.row, smooth(BACK.given - 0.3, x.edge, t));
  }
  if (x.id === 'inside') {
    const c = between(
      { from: [0, 3.4, 17], look: [-0.3, 1.4, -4], fov: 44 },
      CAMERA.row,
      1 - (1 - clamp((t - x.from) / 0.85)) ** 3,
    );
    const near =
      smooth(HALL.paper + 0.1, HALL.paper + 0.6, t) *
      (1 - smooth(HALL.stamp + 0.2, HALL.stamp + 0.6, t));
    return between(c, { from: [-0.16, 1.9, 8.2], look: [-0.27, 0.62, 0], fov: 37 }, near);
  }
  // The first second: only her and the bowl, then everybody who kneels.
  if (x.id === 'cave')
    return between(
      { from: [0.34, 1.35, 5.9], look: [0.16, 0.86, 0], fov: 34 },
      CAMERA.row,
      smooth(0.35, 1.25, t),
    );
  // A slow walk towards her in every age.
  const k = (t - x.from) / (x.to - x.from);
  const c = between(CAMERA.row, { from: [0.12, 1.65, 8.7], look: [0.05, 0.9, 0], fov: 38 }, k);
  if (x.id === 'moon') c.look[1] += 0.35 * smooth(x.edge, x.to, t);
  return c;
}

let last = '';
function place(t) {
  const x = now(t);
  const id = setOf(x.id);
  if (id !== last) {
    last = id;
    for (const [n, s] of Object.entries(sets)) s.visible = n === id;
    for (const [n, h] of Object.entries(hat)) h.visible = n === id;
    const [a, b, c, d, env, k] = LIGHT[id];
    sun.color.set(a);
    sun.intensity = b;
    dome.color.set(c);
    dome.intensity = d;
    scene.environment = env;
    scene.environmentIntensity = k;
  }
  const set = sets[id];
  if (id === 'cave') set.move(t);
  set.people.forEach((p, i) => {
    let k = bow(t, i);
    // The cup breaks: everybody goes flat.
    if (x.edge < 90) k = lerp(k, 1, smooth(x.edge + 0.1, x.edge + 0.35, t));
    if (x.id === 'inside') {
      k *=
        1 -
        0.75 *
          smooth(HALL.paper - 0.1, HALL.paper + 0.2, t) *
          (1 - smooth(HALL.stamp, HALL.stamp + 0.15, t));
      k = Math.max(
        k,
        smooth(HALL.stamp + 0.02, HALL.stamp + 0.25, t) *
          (1 - smooth(HALL.stamp + 0.75, HALL.stamp + 1, t)),
      );
    }
    p.pose(k);
    p.position.y = FLOOR + (id === 'moon' ? 0.22 * Math.sin(Math.PI * bow(t, i + 1)) : 0);
  });

  // The cup of this age.
  for (const [n, o] of Object.entries(vessels)) o.visible = n === id;
  for (const o of drops) o.visible = false;
  for (const [n, o] of Object.entries(pieces)) o.visible = n === id;
  let crash = null;
  if (vessels[id]) {
    const c = id === 'today' ? mug(t) : cup(x, t);
    const o = vessels[id];
    o.position.set(...c.p);
    // It tips over its foot, not over its middle.
    o.rotation.set(0.5 * c.turn * 0.4, id === 'today' || id === 'moon' ? 0.15 : 0, -c.turn);
    const metal = id === 'rome' || id === 'castle';
    if (id !== 'moon' && c.fall && c.p[1] < FLOOR + 0.12) {
      crash = c;
      o.position.y = FLOOR + 0.12;
      if (!metal) o.visible = false;
    }
    if (id === 'moon' && c.fall > 0.1)
      drops.forEach((d, i) => {
        const u = c.fall - 0.1 - i * 0.05;
        d.visible = u > 0;
        const w = Math.max(0, u);
        d.position.set(
          c.p[0] + 0.1 + w * (0.25 + 0.35 * hash(i, 5)),
          c.p[1] + 0.35 + w * (0.55 + 0.4 * hash(i, 6)),
          c.p[2] + w * (hash(i, 7) - 0.2) * 0.6,
        );
        d.scale.set(1 + 0.16 * Math.sin(t * 11 + i), 1 - 0.16 * Math.sin(t * 11 + i), 1);
      });
  }
  const bits = pieces[id];
  if (bits) {
    const fall = Math.sqrt((-2 * FLOOR) / 13);
    const edge = id === 'today' ? by.back.edge : x.edge;
    const u = t - edge - fall + 0.03;
    bits.visible = Boolean(crash) && u > 0;
    if (bits.visible) {
      for (let i = 0; i < 26; i++) {
        const a = hash(i, 1) * 6.283;
        const f = 1.2 + 2.6 * hash(i, 2);
        helper.position.set(
          crash.p[0] + Math.cos(a) * f * u,
          FLOOR + 0.06 + (2 + 3 * hash(i, 3)) * u - 6.5 * u * u,
          crash.p[2] + Math.sin(a) * f * u,
        );
        helper.rotation.set(i + u * 14, i * 2 + u * 9, 0);
        helper.scale.setScalar(0.05 + 0.07 * hash(i, 4));
        helper.updateMatrix();
        bits.setMatrixAt(i, helper.matrix);
      }
      bits.instanceMatrix.needsUpdate = true;
    }
  }

  if (id === 'today') {
    screen(t);
    const { head, arms, hands } = set;
    const m = mug(t);
    const turn =
      -0.62 *
        smooth(DESK.grab - 0.1, DESK.grab + 0.1, t) *
        (1 - smooth(DESK.saved, DESK.saved + 0.25, t)) -
      0.66 * smooth(BACK.look, BACK.look + 0.35, t);
    head.rotation.set(
      0.05 * Math.sin(t * 7) * (t > DESK.type && t < DESK.typed ? 1 : 0) +
        0.1 * smooth(BACK.given, BACK.given + 0.3, t),
      turn,
      0,
    );
    const tap = t > DESK.type && t < DESK.typed ? 1 : 0;
    const keys = [-1, 1].map((k) =>
      v(-1.78 + k * 0.3, 0.25 + 0.06 * tap * Math.max(0, Math.sin(t * 34 + k * 1.6)), 0.52),
    );
    const reach = Math.max(
      smooth(DESK.grab - 0.32, DESK.grab, t) * (1 - smooth(DESK.saved + 0.05, DESK.saved + 0.3, t)),
      smooth(BACK.give - 0.3, BACK.give, t) * (1 - smooth(BACK.given + 0.05, BACK.given + 0.4, t)),
    );
    // He takes it by the handle and reaches around it, not through it.
    const grip = v(m.p[0] + 0.35, m.p[1] + 0.19, m.p[2] + 0.05);
    const right = keys[1].clone().lerp(grip, reach);
    // Letting go, he first lifts his hand and only then crosses the mug.
    right.x = lerp(keys[1].x, grip.x, 1 - (1 - reach) ** 2);
    right.y += 0.55 * Math.sin(Math.PI * reach);
    right.z += 0.95 * Math.sin(Math.PI * reach ** 2.6);
    const left = keys[0];
    [left, right].forEach((p, i) => {
      const k = i ? 1 : -1;
      hands[i].position.copy(p);
      hands[i].scale.setScalar(1.3);
      hands[i].rotation.set(0, i ? 0.35 * reach : 0, 0);
      arms[i].reach(v(...shoulder(k)), v(...wrist(p.toArray())), v(...elbow(p.toArray(), k)));
    });
  }
  if (id === 'inside') {
    question(t);
    set.move(bow(t));
    const hit =
      smooth(HALL.stamp - 0.05, HALL.stamp, t) *
      (1 - smooth(HALL.stamp + 0.58, HALL.stamp + 0.75, t));
    set.no.move.position.y = -0.07 * hit;
    set.no.cap.material.emissiveIntensity = 0.4 + 1.6 * hit;
  }

  const p = paw(t);
  const { look, lid } = acting(t, x);
  cat.pose({ at: p.at, press: p.press, look, lid, tilt: 0.03 * Math.sin(t * 1.1), sly: 0.12, t });

  const c = view(t, x);
  const jolt = 0.05 * Math.exp(-Math.max(0, t - HALL.stamp) * 9) * (t >= HALL.stamp ? 1 : 0);
  const from = v(...c.from).add(v(jolt * Math.sin(t * 90), jolt * Math.sin(t * 117), 0));
  const target = v(...c.look).add(v(jolt * Math.sin(t * 101), jolt * Math.sin(t * 83), 0));
  const glass =
    x.id === 'today'
      ? smooth(DESK.dive, DESK.dive + 0.3, t)
      : x.id === 'back'
        ? 1 - smooth(x.from + 0.25, x.from + 0.6, t)
        : 0;
  return {
    from,
    look: target,
    focus: v(-0.3, 1, -0.45).lerp(v(...SCREEN.at), glass),
    // No air on the moon: the stars are points, not blurred circles.
    open: x.id === 'moon' ? 0.009 : 0.05 * (1 - glass) + 0.004,
    fov: c.fov,
  };
}

const drawAll = lens({
  renderer,
  scene,
  W: W * FINE,
  H: H * FINE,
  SECONDS,
  SAMPLES: 24,
  lights,
  place,
  near: 0.2,
  far: 260,
});
const canvas = document.createElement('canvas');
canvas.width = W * FINE;
canvas.height = H * FINE;
document.body.append(canvas);
const g = canvas.getContext('2d');
g.scale(FINE, FINE);
function text(words, x, y, size, fill, { pop = 0, alpha = 1, turn = 0 } = {}) {
  if (alpha <= 0 || !words) return;
  g.save();
  g.globalAlpha = alpha;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  g.font = `900 ${size}px ${FONT}`;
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
const pop = (t, at) => 0.25 * Math.exp(-Math.max(0, t - at) * 11);
function picture(t) {
  drawAll(t);
  g.drawImage(renderer.domElement, 0, 0, W, H);
  const x = now(t);
  const dive =
    x.id === 'today'
      ? smooth(DESK.dive, DESK.dive + 0.2, t)
      : x.id === 'back'
        ? 1 - smooth(x.from + 0.45, x.from + 0.65, t)
        : 0;
  const alpha = 1 - dive;
  const year = x.from === 0 ? 0 : pop(t, x.from);
  text(x.year, W / 2, 150, 104, '#ffffff', { pop: year, alpha });
  if (x.id === 'today') {
    if (t > DESK.saved + 0.05)
      text('BOSS: HUMAN?', W / 2, 275, 124, '#8fd0ff', { pop: pop(t, DESK.saved + 0.05), alpha });
    else text('BOSS: ???', W / 2, 275, 124, '#ffffff', { pop: year, alpha });
  } else if (x.id === 'back') {
    if (t > BACK.given) text('BOSS: CAT', W / 2, 275, 136, '#ffd23c', { pop: pop(t, BACK.given) });
  } else text('BOSS: CAT', W / 2, 275, 136, '#ffd23c', { pop: year, alpha });
  // Into the machine and out of it: a short flash of its own light.
  const flash = Math.max(
    x.id === 'today' ? smooth(x.to - 0.12, x.to, t) : 0,
    x.id === 'inside' ? 1 - smooth(x.from, x.from + 0.22, t) : 0,
  );
  if (flash > 0) {
    g.fillStyle = `rgba(200,240,255,${flash})`;
    g.fillRect(0, 0, W, H);
  }
}

window.seconds = SECONDS;
window.piece = 120;
window.still = (t) => {
  picture(t);
  return canvas.toDataURL('image/jpeg', 0.92).split(',')[1];
};
window.thumbnail = () => window.still(14.3);
recorder(canvas, picture);
/** Air between the cup and everybody else, per age: [least, when, who]. Below 0 they touch. */
window.measure = () => {
  const least = {};
  const p = v();
  const middle = v();
  const spans = [
    ...AGES.filter((x) => x.edge < 90).map((x) => [x.edge, Math.min(x.to, x.edge + 0.5)]),
    [by.moon.edge, by.moon.to],
    [DESK.grab, DESK.saved + 0.05],
    [BACK.give, BACK.given + 0.05],
  ];
  for (const [from, to] of spans)
    for (let t = from; t < to; t += 1 / 40) {
      place(t);
      const id = setOf(now(t).id);
      const cup_ = vessels[id];
      if (!cup_.visible) continue;
      scene.updateMatrixWorld(true);
      middle.set(0, 0.22, 0).applyMatrix4(cup_.matrixWorld);
      const look = (who, o) =>
        o.traverse((m) => {
          if (!m.isMesh || m.isInstancedMesh) return;
          const at = m.geometry.attributes.position;
          for (let i = 0; i < at.count; i += at.count > 4000 ? 4 : 1) {
            const d =
              p.fromBufferAttribute(at, i).applyMatrix4(m.matrixWorld).distanceTo(middle) - 0.2;
            const name = `${now(t).id} ${who}`;
            if (!least[name] || d < least[name][0])
              least[name] = [Number(d.toFixed(3)), Number(t.toFixed(2))];
          }
        });
      sets[id].people.forEach((o, i) => {
        look(`person ${i}`, o);
      });
      // Her paw may touch it while she pushes, nothing of her while he carries it.
      if (mug(t).held && id === 'today' && t > from + 0.1 && t < to - 0.1) look('cat', cat.holder);
    }
  // Her paw and leg against the real outline of the cup, all the time, and his hand on his mug.
  const paws = {};
  const far = {};
  for (let t = 0; t < SECONDS; t += 1 / 30) {
    place(t);
    const { id } = now(t);
    const o = vessels[setOf(id)];
    if (!o?.visible) continue;
    scene.updateMatrixWorld(true);
    o.wide ??= outline(o);
    const things = [
      ['paw', cat.strikes],
      ['body', cat.sitsOn.parent],
    ];
    if (setOf(id) === 'today') {
      things.push(['his hand', sets.today.hands[1]]);
      // His hand is a ball of 0.17 here, against every fourth point of the cat.
      const hand = sets.today.hands[1].getWorldPosition(middle);
      const near = `${id}: hand and cat`;
      if (hand.x > -0.95)
        cat.holder.traverse((m) => {
          if (!m.isMesh || m.isInstancedMesh) return;
          const at = m.geometry.attributes.position;
          for (let i = 0; i < at.count; i += 4) {
            const d =
              p.fromBufferAttribute(at, i).applyMatrix4(m.matrixWorld).distanceTo(hand) - 0.17;
            if (!paws[near] || d < paws[near][0])
              paws[near] = [Number(d.toFixed(3)), Number(t.toFixed(2))];
          }
        });
    }
    for (const [who, thing] of things) {
      const d = gap(thing, o, o.wide);
      const name = `${id}: ${who}`;
      if (!paws[name] || d[0] < paws[name][0]) paws[name] = [...d, Number(t.toFixed(2))];
      // While she pushes there must be no gap either.
      const { touch, edge } = by[id];
      if (who === 'paw' && t >= touch && t <= (id === 'today' ? DESK.grab - 0.12 : edge))
        far[id] = Math.max(far[id] ?? -9, d[0]);
    }
  }
  const { yes, no } = sets.inside;
  for (let t = by.inside.from; t < by.inside.to; t += 1 / 30) {
    place(t);
    scene.updateMatrixWorld(true);
    for (const [name, o] of Object.entries({ yes, no })) {
      // The cap moves, so its outline is new every time it does.
      const wide = outline(o);
      for (const [who, thing] of [
        ['paw', cat.strikes],
        ['body', cat.sitsOn.parent],
      ]) {
        const d = gap(thing, o, wide);
        const key = `${name}: ${who}`;
        if (!paws[key] || d[0] < paws[key][0]) paws[key] = [...d, Number(t.toFixed(2))];
      }
    }
  }
  return {
    paws,
    far,
    others: Object.fromEntries(Object.entries(least).filter(([, d]) => d[0] < 0.4)),
  };
};
window.ready = true;
