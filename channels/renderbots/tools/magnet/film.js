import * as THREE from 'three';
import { lens, stage } from '/last/lens.js';
import { recorder } from '/race/encode.js';
import { sittingCat } from '/table/cat.js';
import { FLOOR } from '/table/model.mjs';
import { table } from '/table/things.js';
import { kitchen } from '/table/worlds.js';
import {
  BUTTON,
  by,
  CLUNK,
  CUCUMBER,
  camera,
  carried,
  DING,
  cucumber as fall,
  flown,
  force,
  GRAB,
  HITS,
  hash,
  LIFT,
  lerp,
  lifted,
  MAGNET,
  OPEN,
  PHONE,
  POWER,
  PRESSES,
  SECONDS,
  STUCK,
  shudder,
  smooth,
  spot,
  swing,
  THINGS,
  tug,
} from './model.mjs';
import { button, collar, cucumber, MAKE, magnet, std } from './props.js';

const [W, H] = [1080, 1920];
const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const renderer = stage(W, H);
const scene = new THREE.Scene();
scene.background = new THREE.Color('#8ecbff').multiplyScalar(0.72);
{
  const s = new THREE.Scene();
  s.background = new THREE.Color('#6f7f8c');
  for (const [x, y, z, w, h, c, k] of [
    [-6, 6, 4, 5, 3, '#fff0d8', 8],
    [7, 4, 3, 2, 6, '#cfe4ff', 5],
    [0, 9, 0, 6, 6, '#ffe9cf', 2],
    [0, -5, 2, 9, 9, '#d8a46a', 0.6],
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
const sun = new THREE.DirectionalLight('#ffe6c4', 2.9);
const dome = new THREE.DirectionalLight('#c4d8ff', 1);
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
  { light: sun, dir: v(-0.45, 0.62, 0.85), wide: 0.1, centre: v(0, 2, -2), reach: 9.5 },
  { light: dome, dir: v(0.35, 1, 0.5), wide: 0.8, centre: v(0, 2, -2), reach: 9.5 },
];

// ---- The kitchen. What comes through its wall cuts its own hole.
const broken = { window: { value: 0 }, bow: { value: 0 } };
const room = kitchen();
room.position.y = FLOOR;
scene.add(room);
const [_wall, , , , , , view, frame, spare] = room.children.slice(1);
spare.visible = false;
room.traverse((o) => {
  if (!o.isMesh || o === room.children[0]) return;
  o.material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { gW: broken.window, gB: broken.bow });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vAt;')
      .replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nvAt=(modelMatrix*vec4(transformed,1.)).xyz;',
      );
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vAt; uniform float gW, gB;')
      .replace(
        '#include <clipping_planes_fragment>',
        `#include <clipping_planes_fragment>
        { float a=atan(vAt.y+.1, vAt.x-.62); float jag=.12*sin(a*7.)+.09*sin(a*13.+1.)+.06*sin(a*29.);
          vec2 q=vec2((vAt.x-.62)/2.05,(vAt.y+.1)/2.15);
          if(gB>.5 && vAt.z<-4.6 && length(q)<1.+jag*.6) discard;
          if(gW>.5 && vAt.z<-6.9 && vAt.x>-2.68 && vAt.x<1.48 && vAt.y>3.6 && vAt.y<7.85) discard; }`,
      );
  };
});
const stand = table().whole;
scene.add(stand);

// ---- The magnet, the button, the cat with her bell.
const horseshoe = magnet();
horseshoe.position.set(...MAGNET);
scene.add(horseshoe);
const press = button();
press.position.set(...BUTTON);
scene.add(press);
const cat = sittingCat(SECONDS);
const ring = collar();
ring.position.set(0, 1.17, 0.06);
ring.rotation.x = 0.16;
cat.sitsOn.parent.add(ring);
/** She hangs by this point. */
const NECK = v(-0.34, 1.12, -0.46);
const hanger = new THREE.Group();
hanger.add(cat.holder);
cat.holder.position.copy(NECK).negate();
scene.add(hanger);

// ---- Everything that comes.
const things = THINGS.map((x) => {
  const o = MAKE[x.id](x.n);
  o.scale.setScalar(x.big ?? 1);
  scene.add(o);
  return { x, o };
});
const cold = things.find(({ x }) => x.id === 'fridge').o;
const saucer = things.find(({ x }) => x.id === 'ufo').o;
const snack = cucumber();
scene.add(snack);

// ---- Rubble: bricks and splinters that fly out of the wall, and dust.
function rubble(n, geometry, material, { at, from, wide, fast, size, floor }) {
  const o = new THREE.InstancedMesh(geometry, material, n);
  o.castShadow = o.receiveShadow = true;
  o.frustumCulled = false;
  scene.add(o);
  const [m, q, e] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Euler()];
  return (t) => {
    const d = t - at;
    o.visible = d > 0;
    if (!o.visible) return;
    for (let i = 0; i < n; i++) {
      const a = hash(i, 1) * Math.PI * 2;
      const r = Math.sqrt(hash(i, 2));
      const p = [from[0] + Math.cos(a) * r * wide[0], from[1] + Math.sin(a) * r * wide[1], from[2]];
      const go = [
        (Math.cos(a) * r + (hash(i, 3) - 0.5) * 0.5) * fast * 0.5,
        fast * (0.1 + 0.5 * hash(i, 4)),
        fast * (0.35 + 0.75 * hash(i, 5)),
      ];
      const s = size * (0.5 + hash(i, 6));
      const low = floor + s * 0.4;
      const land = (go[1] + Math.sqrt(go[1] ** 2 + 2 * 12 * Math.max(0, p[1] - low))) / 12;
      const u = Math.min(d, land);
      const slip = 0.25 * (1 - Math.exp(-Math.max(0, d - land) * 5));
      m.compose(
        v(
          p[0] + go[0] * (u + slip),
          p[1] + go[1] * u - 6 * u * u,
          Math.min(3.2, p[2] + go[2] * (u + slip)),
        ),
        q.setFromEuler(e.set(hash(i, 7) * 14 * u, hash(i, 8) * 14 * u, hash(i, 9) * 9 * u)),
        v(s, s, s),
      );
      o.setMatrixAt(i, m);
    }
    o.instanceMatrix.needsUpdate = true;
  };
}
/** The moment at which the front of a thing is at the wall. */
const through = (x, nose) => {
  for (let t = x.at; t < x.at + x.long; t += 1 / 240) if (spot(x, t)[2] + nose > -7.1) return t;
  return x.at + x.long;
};
const SMASH = { window: through(by.taxi, 2.45), bow: through(by.ship, 0) };
const splinter = new THREE.TetrahedronGeometry(1).scale(1, 1, 0.08);
const flying = [
  rubble(
    110,
    splinter,
    new THREE.MeshPhysicalMaterial({
      color: '#dff3ff',
      roughness: 0.05,
      metalness: 0.1,
      transparent: true,
      opacity: 0.6,
      envMapIntensity: 2.5,
    }),
    {
      at: SMASH.window,
      from: [-0.6, 5.8, -6.9],
      wide: [2, 2.1],
      fast: 7,
      size: 0.14,
      floor: FLOOR,
    },
  ),
  rubble(26, new THREE.BoxGeometry(2.6, 0.5, 0.5), std('#ffffff'), {
    at: SMASH.window,
    from: [-0.6, 5.8, -6.9],
    wide: [2.2, 2.3],
    fast: 5,
    size: 0.26,
    floor: FLOOR,
  }),
  rubble(130, new THREE.BoxGeometry(1.7, 0.7, 0.85), std('#c8643c', { roughness: 0.9 }), {
    at: SMASH.bow,
    from: [0.62, 0.5, -6.8],
    wide: [2, 2],
    fast: 6.5,
    size: 0.26,
    floor: FLOOR,
  }),
  rubble(40, new THREE.BoxGeometry(2.4, 0.16, 1.1), std('#2f7f86', { roughness: 0.5 }), {
    at: SMASH.bow + 0.05,
    from: [0.62, 0.7, -5],
    wide: [2, 1],
    fast: 5,
    size: 0.3,
    floor: FLOOR,
  }),
];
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
function dust(n, at, from, wide, color, long = 1.6) {
  const list = Array.from({ length: n }, (_, i) => {
    const s = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: soft,
        color,
        transparent: true,
        depthWrite: false,
        rotation: hash(i, 3) * 6,
      }),
    );
    scene.add(s);
    return s;
  });
  return (t) => {
    const d = t - at;
    list.forEach((s, i) => {
      s.visible = d > 0 && d < long;
      if (!s.visible) return;
      const out = 1 - Math.exp(-d * 3.5);
      const a = hash(i, 7) * Math.PI * 2;
      s.position.set(
        from[0] + Math.cos(a) * wide * (0.5 + 0.8 * out * hash(i, 8)),
        from[1] + Math.sin(a) * wide * (0.5 + 0.8 * out * hash(i, 8)),
        from[2] + 2.6 * out * hash(i, 9),
      );
      s.scale.setScalar(wide * (0.5 + 1.1 * out * (0.5 + 0.5 * hash(i, 10))));
      s.material.opacity = 0.8 * (1 - d / long) ** 1.5;
    });
  };
}
flying.push(
  dust(16, SMASH.window, [-0.6, 5.6, -6.6], 1.8, '#fff4e2'),
  dust(26, SMASH.bow, [0.62, 0.4, -6.2], 2, '#ecd2b4', 2),
);

// ---- What the cat does.
const REST = [0.3, 0.62, 0.02];
const ON = [BUTTON[0], 0.4, BUTTON[2]];
const pulse = (t, at, wide = 0.1) => Math.max(0, 1 - Math.abs(t - at) / wide);
/** 0 up, 1 pressed: only for the presses of the paw. */
const pressed = (t) =>
  PRESSES.slice(0, 8).reduce(
    (s, p) => Math.max(s, smooth(p - 0.16, p, t) * (1 - smooth(p + 0.16, p + 0.34, t))),
    0,
  );
function acting(t) {
  let look = [0.05, 0.02];
  let tilt = 0;
  let lid = 0.42;
  const to = (from, until, yaw, pitch, wide = 0.42, lean = 0) => {
    const k = smooth(from, from + 0.18, t) * (1 - smooth(until, until + 0.2, t));
    look = [lerp(look[0], yaw, k), lerp(look[1], pitch, k)];
    lid = lerp(lid, wide, k);
    tilt = lerp(tilt, lean, k);
  };
  // To the button before every press, then to what is coming.
  for (const p of PRESSES.slice(1, 8)) to(p - 0.55, p + 0.05, 0.42, -0.22);
  to(0.12, 1.1, 0.12, 0.42, 0.25);
  to(1.95, 2.7, -0.1, 0.4, 0.3);
  to(3.55, 4.3, -0.45, 0.35, 0.3);
  to(5.25, 6.4, 0.62, 0.22, 0.12, -0.08);
  to(7.5, 8.7, -0.5, 0.4, 0.05, 0.1);
  to(9.8, 11.1, 0.7, 0.05, 0, -0.12);
  to(12.3, 13.5, -0.75, 0.12, 0, 0.14);
  // Nothing comes. Then she looks down at herself.
  to(14.35, 14.55, 0.4, 0.1, 0.3);
  to(DING, LIFT + 0.1, 0.02, -0.5, 0);
  to(LIFT + 0.15, 16.2, 0.05, 0.05, 0);
  to(16.35, 16.8, 0.6, -0.1, 0.2);
  to(16.85, 17.75, 0.5, -0.5, 0.1);
  to(PHONE, SECONDS, 0.06, -0.06, 0.05);
  for (const b of [1.35, 2.95, 4.6, 6.65, 8.95, 11.4, 13.75, 16.2, 17.9])
    lid = lerp(lid, 1, pulse(t, b));
  return { look, tilt, lid };
}

const tremble = (i, t, k) => (Math.sin(t * 143 + i * 2.4) + Math.sin(t * 211 + i * 5.1)) * 0.5 * k;
const [E, Q, Q2] = [new THREE.Euler(), new THREE.Quaternion(), new THREE.Quaternion()];
function place(t) {
  const blow = shudder(t);
  const power = force(t);
  broken.window.value = t > SMASH.window ? 1 : 0;
  broken.bow.value = t > SMASH.bow ? 1 : 0;
  view.visible = frame.visible = t <= SMASH.window;
  for (const f of flying) f(t);

  const sway = 0.02 * Math.sin(t * 31) * blow;
  horseshoe.position.set(
    MAGNET[0] + tremble(1, t, 0.008 * power),
    MAGNET[1] + tremble(2, t, 0.008 * power),
    MAGNET[2],
  );
  horseshoe.rotation.z = sway * 0.4;
  const down = Math.max(
    pressed(t),
    smooth(PRESSES[8] - 0.02, PRESSES[8] + 0.02, t) * (t < PRESSES[8] + 0.35 ? 1 : 0),
  );
  press.cap.position.y = 0.1 - 0.075 * down;
  press.cap.material.emissiveIntensity = 0.25 + 1.2 * down;

  things.forEach(({ x, o }, i) => {
    const k = flown(x, t);
    const p = spot(x, t);
    // Out of sight until it is called.
    o.visible = x.id === 'clip' || t >= x.at;
    if (!o.visible) return;
    const shake = k >= 1 ? 0.012 * power + 0.03 * blow : 0;
    o.position.set(
      p[0] + tremble(i, t, shake),
      p[1] + tremble(i + 9, t, shake),
      p[2] + tremble(i + 5, t, shake * 0.5),
    );
    // Clips on the table feel it before they fly.
    Q.setFromEuler(E.set(...(x.lies ?? x.turn), 'XYZ'));
    Q2.setFromEuler(E.set(...x.turn, 'XYZ'));
    if (x.lies) Q.slerp(Q2, smooth(0, 0.35, k));
    else Q.copy(Q2);
    const left = (1 - k) * Math.PI * 2;
    if (k > 0 && k < 1)
      Q.multiply(Q2.setFromEuler(E.set(x.spin[0] * left, x.spin[1] * left, x.spin[2] * left)));
    o.quaternion.copy(Q);
  });
  cold.door.rotation.y =
    1.75 * smooth(OPEN, OPEN + 0.4, t) +
    0.5 *
      smooth(by.fridge.at + by.fridge.long, by.fridge.at + by.fridge.long + 0.12, t) *
      (1 - smooth(by.fridge.at + by.fridge.long + 0.2, by.fridge.at + by.fridge.long + 0.5, t));
  if (saucer.visible) {
    // Its lights run round; the pilot looks at everybody.
    saucer.lights.forEach((o, i) => {
      const on = 0.5 + 0.5 * Math.sin(t * 11 - i * 1.05);
      o.material.color
        .set(['#ff4fd8', '#ffd21f', '#4fe6ff'][i % 3])
        .multiplyScalar(0.35 + 1.6 * on);
    });
    saucer.pilot.rotation.y = 0.5 + 0.5 * Math.sin(t * 2.6);
  }
  {
    const { p, turn } = fall(t);
    snack.visible = t > OPEN - 0.05 && p[1] > FLOOR - 1;
    const out = smooth(OPEN + 0.12, CUCUMBER.at, t);
    snack.position.set(p[0], p[1], lerp(-1.25, p[2], out));
    snack.rotation.set(0, 0, 0.2 - turn);
  }

  // The cat: sits, is pulled up by her bell, hangs.
  const up = lifted(t);
  const off = carried(t);
  const jump = HITS.reduce((s, [at, hard, id]) => {
    const d = t - at;
    return id !== 'clip' && hard > 0.5 && d > 0 && d < 0.4
      ? s + 0.12 * hard * Math.sin((d / 0.4) * Math.PI)
      : s;
  }, 0);
  const seated = up === 0 ? 1 : 0;
  hanger.position.set(
    NECK.x + off[0] + tremble(3, t, 0.01 * power * up),
    NECK.y + off[1] + jump * seated + tremble(4, t, 0.01 * power * up),
    NECK.z + off[2],
  );
  hanger.rotation.z = swing(t);
  hanger.rotation.x = -0.16 * up;
  const pull = tug(t);
  ring.bell.rotation.x = -2.5 * pull + 0.05 * Math.sin(t * 60) * (pull > 0.1 ? 1 : 0);
  ring.bell.rotation.z = up === 0 ? tremble(7, t, 0.12 * pull) : 0;
  // The bell whips round to the back of her neck: that is how kittens are carried.
  const about = smooth(LIFT, LIFT + 0.22, t);
  ring.rotation.y = Math.PI * about;
  ring.bell.rotation.x += 0.7 * about;
  const k = pressed(t);
  const hang = smooth(LIFT, LIFT + 0.3, t);
  const at = REST.map((a, i) => lerp(lerp(a, ON[i], k), [0.02, 0.28, -0.28][i], hang));
  at[1] += 0.1 * Math.sin(k * Math.PI) + jump * seated * 0.3;
  cat.pose({ at, press: k, ...acting(t), t });
  cat.tail.rotation.z += 0.5 * Math.sin(t * 9) * Math.exp(-Math.abs(t - STUCK) * 1.2) * hang;

  const c = camera(t);
  const from = v(...c.from);
  const look = v(...c.look);
  const wave = (n) => Math.sin(t * 61 + n * 2.1) + Math.sin(t * 97 + n * 4.7);
  const jolt = 0.045 * blow + 0.004 * power * (t > PRESSES[3] ? 1 : 0) + (t > PHONE ? 0.012 : 0);
  from.add(v(wave(1), wave(2), 0).multiplyScalar(jolt));
  look.add(v(wave(4), wave(5), 0).multiplyScalar(jolt));
  return {
    from,
    look,
    open: t > GRAB ? 0.02 : 0.085,
    focus: t > GRAB ? look : v(0, 1.6, -0.35),
    fov: 34,
  };
}

const drawAll = lens({ renderer, scene, W, H, SECONDS, SAMPLES: 24, lights, place, far: 120 });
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
  const fit = Math.min(1 + pop, 1010 / g.measureText(words).width);
  g.scale(fit, fit);
  g.lineWidth = size * 0.17;
  g.strokeStyle = '#1b1420';
  g.strokeText(words, 0, 0);
  g.fillStyle = fill;
  g.fillText(words, 0, 0);
  g.restore();
}
/** The glass of the phone after the clunk. */
function cracks(k) {
  g.save();
  g.lineCap = 'round';
  g.lineJoin = 'round';
  const [cx, cy] = [W * 0.52, H * 0.46];
  for (const [colour, wide] of [
    ['rgba(0,0,0,.7)', 11],
    ['rgba(255,255,255,.95)', 4],
  ]) {
    g.strokeStyle = colour;
    g.lineWidth = wide;
    const points = [];
    for (let i = 0; i < 15; i++) {
      const a = (i / 15) * Math.PI * 2 + 0.25 * hash(i, 1);
      const way = [[cx, cy]];
      for (let j = 1; j < 9; j++) {
        const r = j * 165 * k;
        const b = a + (hash(i, j + 3) - 0.5) * 0.22;
        way.push([cx + Math.cos(b) * r, cy + Math.sin(b) * r]);
      }
      points.push(way);
      g.beginPath();
      way.forEach(([x, y], n) => {
        if (n) g.lineTo(x, y);
        else g.moveTo(x, y);
      });
      g.stroke();
    }
    for (const j of [1, 2, 4])
      for (let i = 0; i < 15; i++) {
        if (hash(i, j + 20) < 0.25) continue;
        g.beginPath();
        g.moveTo(...points[i][j]);
        g.lineTo(...points[(i + 1) % 15][j]);
        g.stroke();
      }
  }
  g.restore();
}
function picture(t) {
  drawAll(t);
  g.drawImage(renderer.domElement, 0, 0);
  const title = 1 - smooth(1.75, 1.95, t);
  text('EVERY PRESS =', W / 2, 150, 92, '#ffffff', { alpha: title });
  text('10X STRONGER', W / 2, 256, 112, '#ffd23c', { alpha: title });
  let n = 0;
  PRESSES.forEach((p, i) => {
    if (t >= p) n = i;
  });
  const shake = t < CLUNK ? tremble(1, t, 0.02 * (n / 8) ** 2) : 0;
  if (n > 0 && t < GRAB + 0.45)
    text(POWER[n], W / 2, 270, 170, n === 8 ? '#ff4a30' : '#ffd23c', {
      pop: 0.3 * Math.exp(-(t - PRESSES[n]) * 10),
      turn: shake,
    });
  if (t >= PHONE && t < GRAB + 0.45)
    text('YOUR PHONE', W / 2, 430, 130, '#ffffff', {
      pop: 0.3 * Math.exp(-(t - PHONE) * 10),
      turn: -shake,
    });
  if (t >= CLUNK) {
    const d = t - CLUNK;
    g.fillStyle = `rgba(255,255,255,${0.85 * Math.exp(-d * 28)})`;
    g.fillRect(0, 0, W, H);
    cracks(0.35 + 0.65 * smooth(0, 0.07, d));
  }
}

window.seconds = SECONDS;
window.piece = 240;
window.still = (t) => {
  picture(t);
  return canvas.toDataURL('image/jpeg', 0.92).split(',')[1];
};
window.thumbnail = () => window.still(16.1);
recorder(canvas, picture);
window.ready = true;
