/** Film 039: chess for people who do not know chess. The cat is the queen, everybody else is a pancake. */
import * as THREE from 'three';
import { hats } from '/boss/props.js';
import { at, ball, box, group, lathe, mesh, one, std, TAU } from '/kit/solids.js';
import { clamp, hash, lerp, popped, room, show, smooth, studio, v, W, words } from '/kit/studio.js';
import { apart } from '/kit/touch.js';
import { sittingCat } from '/table/cat.js';
import { makeHamster } from '/wheel/hamster.js';
import { cow, dog, elephant, giant, rex, shark } from '/zoo/heads.js';
import {
  BACK,
  FOOT,
  HOME,
  PAWN,
  PIECES,
  pawn,
  queen,
  RISE,
  SECONDS,
  stand,
  tall,
} from './model.mjs';

const s = studio({ fine: 2 });
const { renderer, scene, sun, dome } = s;
scene.environment = room(renderer, { sky: '#a9d6e0', soil: '#6a5a4c' });
scene.environmentIntensity = 0.6;
const HAZE = new THREE.Color('#8ecbd6');
scene.fog = new THREE.Fog(HAZE, 24, 75);
scene.background = HAZE;

// ---- The board: big tiles, a golden rim, behind it a soft evening sky with columns.
const CELL = 2.2;
for (const dark of [0, 1]) {
  const list = [];
  for (let x = -4; x < 4; x++)
    for (let z = -10; z < 2; z++)
      if (((x + z) & 1) === dark)
        list.push(
          box(CELL - 0.03, 0.4, CELL - 0.03, 0.05, (x + 0.5) * CELL, -0.2, (z + 0.5) * CELL),
        );
  scene.add(
    mesh(one(list), std(dark ? '#2f6f86' : '#fff3dc', { roughness: 0.22, clearcoat: 0.7 })),
  );
}
const [wide, deep] = [8 * CELL, 12 * CELL];
scene.add(
  mesh(
    box(wide + 1, 0.42, deep + 1, 0.12, 0, -0.27, -4 * CELL),
    std('#e8b84a', { metalness: 0.9, roughness: 0.3 }),
  ),
);
const floor = mesh(
  new THREE.CircleGeometry(90, 60).rotateX(-Math.PI / 2),
  std('#5fa8b5', { roughness: 0.9 }),
);
floor.position.y = -0.6;
scene.add(floor);
const sky = new THREE.Mesh(
  new THREE.SphereGeometry(85, 40, 24),
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: { haze: { value: HAZE } },
    vertexShader:
      'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 haze;
      void main(){ vec3 e=normalize(d); vec3 c=mix(haze, vec3(1.,.80,.48), smoothstep(.0,.2,e.y)); c=mix(c, vec3(.97,.52,.38), smoothstep(.16,.62,e.y));
        gl_FragColor=vec4(c,1.); }`,
  }),
);
sky.renderOrder = -5;
scene.add(sky);
for (const k of [-1, 1])
  for (let i = 0; i < 5; i++) {
    const c = mesh(
      lathe([
        [0, 0],
        [1.1, 0],
        [1.1, 0.5],
        [0.8, 0.7],
        [0.72, 1],
        [0.62, 9],
        [0.85, 9.4],
        [1.1, 9.6],
        [1.1, 10.2],
        [0, 10.2],
      ]),
      std('#fff1dd', { roughness: 0.6 }),
    );
    c.position.set(k * 11.5, -0.6, 1 - i * 7);
    scene.add(
      c,
      at(
        mesh(ball(0.75), std('#e8b84a', { metalness: 0.9, roughness: 0.25 })),
        k * 11.5,
        10.2,
        1 - i * 7,
      ),
    );
  }

// ---- The pieces: an animal on a turned foot.
const make = { dog, cow: () => cow({ horns: false }), shark, elephant, rex, giant };
const ray = new THREE.Raycaster();
const tops = [];
const men = PIECES.map((p, i) => {
  const beast = make[p.id]();
  beast.act({ lid: 0.3 });
  const size = new THREE.Box3().setFromObject(beast);
  // The lower end is let into the foot, so that nobody stands on a tip.
  const low =
    { rex: -2.6, giant: -3.0 }[p.id] ??
    size.min.y + { dog: 0.3, cow: 0.36, shark: 0.42, elephant: 0.42 }[p.id];
  const k = p.high / (size.max.y - low);
  const inner = group(beast);
  beast.scale.setScalar(k);
  beast.position.y = -low * k;
  const body = group(inner);
  const r = { dog: 0.62, cow: 0.55, shark: 0.62, elephant: 0.62, rex: 0.98, giant: 1.5 }[p.id] * k;
  const foot = mesh(
    lathe(
      [
        [0, 0],
        [r * 1.22, 0],
        [r * 1.26, 0.07],
        [r * 1.22, 0.15],
        [r * 1.06, 0.2],
        [r * 1.1, 0.27],
        [r * 1.02, 0.36],
        [r * 0.96, FOOT],
        [0, FOOT],
      ],
      72,
    ),
    std('#2b1a38', { roughness: 0.38, clearcoat: 0.6 }),
  );
  const gold = mesh(
    new THREE.TorusGeometry(r * 1.08, 0.045, 12, 80).rotateX(Math.PI / 2).translate(0, 0.23, 0),
    std('#e8b84a', { metalness: 1, roughness: 0.2 }),
  );
  body.position.y = FOOT;
  const o = group(foot, gold, body);
  o.position.set(p.at[0], 0, p.at[1]);
  // Everybody looks at the place where she begins.
  o.rotation.y = 0.55 * Math.atan2(HOME[0] - p.at[0], HOME[1] - p.at[1]);
  scene.add(o);
  // The highest point under her feet, not only the middle of the head.
  o.updateMatrixWorld(true);
  let high = 0;
  for (const [x, z] of [
    [0, 0],
    [0.18, 0],
    [-0.18, 0],
    [0, 0.18],
    [0, -0.18],
  ]) {
    ray.set(v(p.at[0] + x, 40, p.at[1] + z), v(0, -1, 0));
    for (const hit of ray.intersectObject(inner, true)) high = Math.max(high, hit.point.y - FOOT);
  }
  tops.push(high);
  return { p, i, o, body, beast };
});

// ---- The queen.
const cat = sittingCat(SECONDS);
const she = new THREE.Group();
const base = cat.holder.children[0].position.clone();
cat.holder.position.set(-base.x, 0, -base.z);
she.add(cat.holder);
scene.add(she);
const crown = hats().castle;
cat.eyes[0].parent.add(crown);
// ---- The pawn.
const ham = makeHamster();
const SMALL = 0.62;
ham.holder.scale.setScalar(SMALL);
scene.add(ham.holder);
const little = hats().inside;
const hold = group(little);
little.position.set(0, 0, 0);
little.scale.setScalar(0.92);
scene.add(hold);
const puffs = Array.from({ length: 34 }, (_, i) => {
  const m = mesh(new THREE.SphereGeometry(1, 18, 12), std('#fffaf0', { roughness: 1 }));
  m.castShadow = false;
  scene.add(m);
  return { m, i };
});

const middle = v();
const lights = [
  { light: sun, dir: v(-0.6, 1.0, 0.75).normalize(), wide: 0.07, centre: middle, reach: 13 },
  { light: dome, dir: v(0.6, 1, 0.5).normalize(), wide: 1, centre: middle, reach: 13 },
];
sun.intensity = 2.8;
dome.intensity = 0.9;

const mix = (a, b, k) => a.map((x, i) => lerp(x, b[i], k));
/** Everybody in one picture, then after her, then down to the small one and home again. */
const ALL = [[-0.2, 2.9, 11.2], [0, 3.35, -2], 45];
const SHOTS = [
  [0, ...ALL],
  [1.4, ...ALL],
  [2.4, [0.25, 3.0, 10.2], [0.45, 2.9, -2.5], 46],
  [3.85, [-0.25, 3.2, 9.2], [-0.55, 2.9, -4.2], 46],
  [5.3, [0.45, 3.6, 8.0], [1.15, 2.9, -6.0], 46],
  [6.75, [-0.35, 4.1, 5.6], [-1.15, 3.4, -9], 48],
  [8.2, [0.6, 4.7, 3.2], [1.5, 4.0, -13], 50],
  [9.2, [0.2, 4.8, 1.8], [-0.1, 4.6, -15], 50],
  [10.2, [0, 5.4, -0.2], [-0.4, 5.6, -16], 52],
  [11.6, [0.2, 3.6, -5.2], [-0.4, 1.7, -16.5], 44],
  [12.6, [0.75, 2.3, -7.3], [0.3, 1.7, -14.5], 42],
  [14.0, [0.0, 2.9, 1.2], [0.0, 0.9, -7], 42],
  [15.4, [0.75, 1.75, 7.4], [0.7, 1.05, 0.5], 40],
  [16.3, [0.7, 1.6, 7.4], [0.62, 1.15, 0.5], 41],
  [17.5, [0.05, 1.7, 10.4], [0.0, 1.2, 1.5], 40],
  [18.9, [0.05, 1.65, 9.9], [0.0, 1.2, 1.8], 40],
  [20.9, ...ALL],
  [SECONDS, ...ALL],
];
function along(t) {
  let i = 0;
  while (i < SHOTS.length - 2 && t > SHOTS[i + 1][0]) i++;
  const [a, b] = [SHOTS[i], SHOTS[i + 1]];
  const u = clamp((t - a[0]) / (b[0] - a[0]));
  const k = i > 1 && i < 15 ? 0.5 * u + 0.5 * u * u * (3 - 2 * u) : u * u * (3 - 2 * u);
  return { from: mix(a[1], b[1], k), look: mix(a[2], b[2], k), fov: lerp(a[3], b[3], k) };
}

function place(t) {
  const q = queen(t, tops);
  // ---- They watch her come. Whoever is next opens his eyes wide.
  for (const { p, i, body, beast } of men) {
    const k = tall(i, t);
    const u = t - p.land;
    const next =
      smooth(p.jump - 0.15, p.jump + 0.1, t) *
      (t < RISE + 0.26 * i ? 1 : 1 - smooth(RISE + 0.26 * i, RISE + 0.26 * i + 0.8, t));
    const wide_ = 1 / Math.sqrt(Math.max(0.7, k));
    body.scale.set(wide_, k, wide_);
    const lean = t < p.land ? 0.03 * Math.sin(t * 2.2 + i * 1.7) : 0;
    beast.rotation.set(0.02 * Math.sin((t / SECONDS) * TAU * 6 + i), 0, lean * (t > RISE ? 0 : 1));
    const head = [q.at[0] - p.at[0], q.at[1] - FOOT - p.high, q.at[2] - p.at[1]];
    const flat = Math.hypot(head[0], head[2]) + 0.001;
    beast.act({
      jaw: 0.1 + 0.65 * next,
      open: 0.1 + 0.7 * next,
      lid: clamp(0.3 - 0.4 * next),
      anger: 0.3 * (1 - next),
      // Flat, the ears lie close to the head: the small one still has to get past.
      flop: t > p.land && t < RISE + 0.26 * i ? 1 : 0,
      flap:
        t > p.land && t < RISE + 0.26 * i ? 0 : 0.5 + 0.5 * Math.sin(t * 2 + i) * (1 - next) + next,
      look: [
        clamp(Math.atan2(head[0], head[2]) * 0.3, -0.4, 0.4),
        clamp(Math.atan2(head[1], flat) * 0.6, -0.45, 0.6),
      ],
      wave: next * Math.sin(t * 23),
    });
    void u;
  }

  // ---- She: always the same bored face, whatever happens under her.
  she.position.set(...q.at);
  const i = q.on;
  const landing = [...PIECES.map((p) => p.land), BACK.land].reduce((m, b) => (t >= b ? b : m), -9);
  const since = t - landing;
  const leaving = [...PIECES.map((p) => p.jump), BACK.jump].find((b) => b > t) ?? 99;
  const crouch = smooth(leaving - 0.16, leaving - 0.02, t);
  const hit = Math.exp(-since * 8) * Math.cos(since * 22) * (landing > 0 ? 1 : 0);
  const stretch = q.air >= 0 ? Math.cos(q.air * TAU) * 0.5 + 0.5 : 0;
  const high =
    1 - 0.1 * crouch * (q.air < 0 ? 1 : 0) - 0.12 * hit * (q.air < 0 ? 1 : 0) + 0.12 * stretch;
  she.scale.set(1 / Math.sqrt(high), high, 1 / Math.sqrt(high));
  // In the air she once turns round, when it is the big one she turns twice.
  const spin =
    q.air >= 0 &&
    (t < PIECES[0].land || (t > PIECES[5].jump && t < PIECES[5].land) || t > BACK.jump)
      ? smooth(0.05, 0.95, q.air) * TAU
      : 0;
  she.rotation.y = 0.12 * (q.at[0] < 0 ? 1 : -1) * (i >= 0 ? 1 : 0) + spin;
  const h = pawn(t);
  const down =
    smooth(BACK.land + 0.25, BACK.land + 0.6, t) * (1 - smooth(PAWN.off + 0.1, PAWN.off + 0.6, t));
  const far = smooth(12.6, 13.0, t) * (1 - smooth(15.9, 16.2, t));
  const start = (1 - smooth(1.0, 1.4, t)) * Math.sin(t * 2.6) * 0.1;
  const blink = [0.7, 6.95, 11.9, 14.4, 18.2, 20.9].reduce(
    (m, b) => Math.max(m, 1 - Math.abs(t - b) / 0.12),
    0,
  );
  cat.pose({
    at: [base.x + 0.2, 0.1, base.z + 0.47],
    press: 0,
    look: [0.62 * down + start + 0.1 * far, -0.2 * down - 0.12 * far],
    tilt: 0.09 * down,
    lid: clamp(0.42 + 0.55 * Math.max(0, blink) - 0.1 * down),
    sly: 0.1,
    t,
  });
  cat.eyes.forEach((e) => {
    e.rotation.set(0.14 * down + 0.1 * far, 0.32 * down, 0);
  });

  // ---- He.
  ham.holder.visible = h.seen;
  ham.holder.position.set(...h.at);
  const got = PAWN.crown;
  const proud = smooth(got, got + 0.25, t);
  const _cower =
    smooth(BACK.land - 0.02, BACK.land + 0.06, t) * Math.exp(-Math.max(0, t - BACK.land) * 1.1);
  const facing =
    smooth(PAWN.there, PAWN.there + 0.25, t) * (1 - smooth(PAWN.off, PAWN.off + 0.12, t));
  const toHer =
    smooth(BACK.land + 0.15, BACK.land + 0.5, t) * (1 - smooth(PAWN.off - 0.3, PAWN.off, t));
  ham.holder.rotation.y = h.yaw - 0.75 * toHer * facing;
  ham.holder.position.y = 0.16 * Math.max(0, Math.sin(Math.PI * clamp((t - BACK.land) / 0.3)));
  ham.pose({
    stride: h.stride,
    run: h.run,
    turn: [-0.35 * toHer, 0.12 * proud + 0.3 * toHer],
    shut: proud * (1 - smooth(BACK.jump + 0.5, BACK.jump + 0.8, t)),
    tilt: 0.05 * Math.sin(t * 3) * proud,
  });
  // His crown falls from above, and later it slips over his eyes.
  const fall = clamp((t - got + 0.42) / 0.42);
  const slip = smooth(18.15, 18.35, t);
  hold.visible = h.seen && fall > 0;
  const headTop = v(0, 0.93 - 0.2 * slip, 0.36 + 0.05 * slip).applyEuler(
    new THREE.Euler(-0.12 * proud - 0.3 * toHer * 0.6, -0.35 * toHer, 0, 'YXZ'),
  );
  headTop
    .multiplyScalar(SMALL)
    .applyAxisAngle(v(0, 1, 0), ham.holder.rotation.y)
    .add(ham.holder.position);
  const bounce = t > got ? 0.05 * Math.exp(-(t - got) * 7) * Math.abs(Math.sin((t - got) * 18)) : 0;
  hold.position.set(headTop.x, headTop.y + 3.6 * (1 - fall ** 2) + bounce, headTop.z);
  hold.rotation.set(
    -0.1 * toHer + 0.16 * slip,
    ham.holder.rotation.y,
    0.1 * (1 - fall) + 0.1 * slip,
  );
  hold.scale.setScalar(0.72);

  // ---- A little dust wherever she comes down.
  for (const { m, i: j } of puffs) {
    const on = landing > 0 && since < 0.75 && landing < 99;
    m.visible = on;
    if (!on) continue;
    const at_ =
      landing === BACK.land ? [HOME[0], 0, HOME[1]] : PIECES.find((p) => p.land === landing).at;
    const spot = at_.length === 3 ? at_ : [at_[0], FOOT, at_[1]];
    const big =
      landing === BACK.land ? 0.8 : 0.5 + 0.28 * PIECES.find((p) => p.land === landing).high;
    const a = hash(j, 1) * TAU;
    const far_ = big * (0.7 + 1.1 * (1 - Math.exp(-since * 6)) * (0.6 + 0.6 * hash(j, 2)));
    m.position.set(
      spot[0] + Math.cos(a) * far_,
      spot[1] + 0.1 + since * (0.4 + hash(j, 4)) * big * 0.7,
      spot[2] + Math.sin(a) * far_,
    );
    m.scale.setScalar(
      Math.max(
        0.001,
        0.13 * big * (0.6 + 0.7 * hash(j, 3)) * Math.sin(Math.PI * (since / 0.75) ** 0.6),
      ),
    );
  }
  const shot = along(t);
  const quake = PIECES.reduce(
    (m, p) => (t >= p.land ? 0.012 * p.high * Math.exp(-(t - p.land) * 9) : m),
    0,
  );
  shot.look = [
    shot.look[0] + quake * Math.sin(t * 61),
    shot.look[1] + quake * Math.sin(t * 73),
    shot.look[2],
  ];
  middle.set(shot.look[0], 2.5, shot.look[2] * 0.75);
  const close = t > 12.3 && t < 19.6;
  const target = close
    ? t < BACK.jump
      ? h.at
      : [0, 0.8, HOME[1]]
    : [q.at[0], q.at[1] + 1.2, q.at[2] + 0.3];
  return { ...shot, focus: target, open: 0.03 };
}

function over(g, t) {
  const last = SECONDS - 0.3;
  const first = 1 - smooth(1.75, 1.9, t) + smooth(last, last + 0.22, t);
  words(g, 'THE QUEEN', W / 2, 160, 134, '#ffd23c', { alpha: first });
  words(g, 'VS. EVERYBODY', W / 2, 290, 104, '#ffffff', { alpha: first });
  const n = stand(t);
  const hit = PIECES.findLast((p) => t >= p.land);
  if (t > 1.9 && t < 12.0)
    words(g, `${n} LEFT`, W / 2, 220, 170, n ? '#ffffff' : '#ffd23c', {
      alpha: smooth(1.9, 2.0, t),
      pop: hit ? popped(t, hit.land) : 0,
    });
  if (t >= 12.0 && t < 15.95)
    words(g, t < 13.2 ? 'WAIT…' : '1 LEFT', W / 2, 220, 170, '#ff6a55', {
      pop: popped(t, t < 13.2 ? 12.0 : 13.2),
    });
  if (t >= 15.95 && t < BACK.land)
    words(g, 'NEW QUEEN?', W / 2, 220, 140, '#ffd23c', { pop: popped(t, 15.95) });
  if (t >= BACK.land && t < last) {
    const no = t > 18.35;
    words(g, no ? 'NO.' : '…', W / 2, 220, no ? 190 : 150, no ? '#ff6a55' : '#ffffff', {
      alpha: 1 - smooth(last - 0.4, last - 0.15, t),
      pop: no ? popped(t, 18.35) : 0,
    });
  }
}
window.measure = () => {
  const least = { tops: tops.map((x) => Number(x.toFixed(2))) };
  const note = (key, d, t) => {
    if (d < (least[key]?.[0] ?? 99)) least[key] = [Number(d.toFixed(3)), Number(t.toFixed(2))];
  };
  for (let t = 0; t < SECONDS; t += 0.2) {
    place(t);
    scene.updateMatrixWorld(true);
    const q = queen(t, tops);
    for (const { o, p, i } of men) {
      // Whoever she sits on or takes off from she touches of course.
      const near = Math.hypot(q.at[0] - p.at[0], q.at[2] - p.at[1]) < 0.7;
      if (!near) note(`she – ${p.id}`, apart(she, o, { most: 90 }), t);
      if (ham.holder.visible) note(`pawn – ${p.id}`, apart(ham.holder, o, { most: 90 }), t);
      if (i && t < 0.1)
        note(`${men[i - 1].p.id} – ${p.id}`, apart(men[i - 1].o, o, { most: 160 }), t);
    }
    if (ham.holder.visible) note('she – pawn', apart(she, ham.holder, { most: 160 }), t);
  }
  return least;
};
show({ studio: s, SECONDS, lights, place, over, cover: 0.3, samples: 16, near: 0.2, far: 200 });
