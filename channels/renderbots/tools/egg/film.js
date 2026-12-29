import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { makeCat } from '/domino/cat.js';
import { hash } from '/domino/city.js';
import { lens, stage } from '/last/lens.js';
import { recorder } from '/race/encode.js';
import { sittingCat } from '/table/cat.js';
import { foreleg } from '/table/leg.js';
import { WOOD } from '/table/things.js';
import {
  AGAIN,
  AIS,
  BARE,
  BUILD,
  between,
  clamp,
  DROP,
  EDGE,
  END,
  FPS,
  LABEL,
  LATER,
  lerp,
  lossOf,
  momentOf,
  NEW,
  PUSH,
  ROUNDS,
  SAFE,
  SECONDS,
  STANDS,
  sceneAt,
  smooth,
  TAXI,
  TIDY,
} from './model.mjs';
import { MAKE } from './things.js';

const [W, H] = [1080, 1920];
const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const { tests } = await (await fetch('/show.json')).json();
const renderer = stage(W, H);
const scene = new THREE.Scene();
{
  const s = new THREE.Scene();
  s.background = new THREE.Color('#3d4a52');
  for (const [x, y, z, w, h, c, k] of [
    [-6, 6, 4, 5, 3, '#fff0d8', 7],
    [7, 4, 3, 2, 6, '#cfe4ff', 4],
    [0, 9, 0, 6, 6, '#ffe9cf', 2],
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
  scene.environmentIntensity = 0.9;
}
const key = new THREE.DirectionalLight('#ffe6bd', 3);
const cool = new THREE.DirectionalLight('#9fc0ff', 0.9);
for (const [light, size] of [
  [key, 4096],
  [cool, 2048],
]) {
  light.castShadow = true;
  light.shadow.mapSize.set(size, size);
  light.shadow.bias = -0.0006;
  light.shadow.normalBias = 0.03;
}
const lights = [
  { light: key, dir: v(-0.5, 0.55, 0.95), wide: 0.16, centre: v(0, 8, -2), reach: 16 },
  { light: cool, dir: v(0.9, 0.5, 0.5), wide: 0.5, centre: v(0, 8, -2), reach: 16 },
];
const solid = (g, m) => {
  const o = new THREE.Mesh(g, m);
  o.castShadow = o.receiveShadow = true;
  return o;
};

// The room: a wall, a shelf, two tables, nothing that takes the eye away.
const WALL = -8;
{
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#2f8f9b';
  g.fillRect(0, 0, 512, 512);
  g.fillStyle = '#38a3ae';
  for (let i = 0; i < 4; i++) g.fillRect(i * 128, 0, 64, 512);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(5, 1);
  map.anisotropy = 16;
  const wall = new THREE.Mesh(
    new THREE.PlaneGeometry(48, 60),
    new THREE.MeshStandardMaterial({ map, roughness: 0.9 }),
  );
  wall.position.set(0, 10, WALL);
  wall.receiveShadow = true;
  const floor = solid(
    new THREE.PlaneGeometry(60, 40).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: '#8a5a38', roughness: 0.6 }),
  );
  floor.position.set(0, -9, 0);
  scene.add(wall, floor);
}
const wood = WOOD();
const shelf = solid(new RoundedBoxGeometry(17, 0.55, EDGE - WALL, 5, 0.12), wood);
shelf.position.set(0, DROP.y - 0.275, (EDGE + WALL) / 2);
scene.add(shelf);
for (const x of [-7.4, 7.4]) {
  const hook = solid(
    new RoundedBoxGeometry(0.4, 2.6, 0.5, 4, 0.1),
    new THREE.MeshStandardMaterial({ color: '#f1c04a', metalness: 1, roughness: 0.35 }),
  );
  hook.position.set(x, DROP.y - 1.8, WALL + 0.3);
  scene.add(hook);
}

const CAT = 3.1;
const cat = sittingCat(SECONDS);
cat.holder.scale.setScalar(CAT);
// The body STANDS 0.34 beside the middle of its group.
const BACK = -3;
cat.holder.position.set(0.34 * CAT, DROP.y, BACK);
scene.add(cat.holder);
// It pushes with both paws, so the leg it sits on and the short striking leg make way for two long ones.
cat.sitsOn.visible = cat.strikes.visible = false;
const arms = [-1, 1].map((side) => {
  const { paw } = makeCat();
  const leg = foreleg(1.42, 0.72);
  paw.scale.setScalar(25 * CAT * 0.92);
  leg.group.scale.setScalar(CAT);
  scene.add(paw, leg.group);
  const shoulder = v(side * 0.24 * CAT, DROP.y + 0.84 * CAT, BACK - 0.8 * CAT);
  return (at, down) => {
    paw.position.copy(at);
    const yaw = Math.atan2(at.x - shoulder.x, at.z - shoulder.z);
    paw.rotation.set(0.25 + 0.3 * down, 0.8 * yaw, 0, 'YXZ');
    const wrist = v(0, 0.0012, -0.004)
      .multiplyScalar(paw.scale.x)
      .applyEuler(paw.rotation)
      .add(paw.position);
    leg.reach(shoulder, wrist, v(side * 0.8, 0.35, 0.5));
  };
});

/** An egg with a face: 12 cm wide and 18 cm high, exactly as tall as the cylinder of the test. */
const shellMaterial = new THREE.MeshPhysicalMaterial({
  color: '#f0bd86',
  roughness: 0.4,
  clearcoat: 0.4,
});
const [white, black] = ['#ffffff', '#0b0d14'].map(
  (color) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.18, clearcoat: 1 }),
);
function eggAt(y) {
  // Fatter below, slimmer above.
  const u = clamp(y / 0.9, -1, 1);
  return 0.6 * Math.sqrt(1 - u * u) * (1 - 0.13 * u) * 1.0;
}
function makeEgg() {
  const all = new THREE.Group();
  const outline = Array.from({ length: 81 }, (_, i) => {
    const y = -0.9 * Math.cos((i / 80) * Math.PI);
    return new THREE.Vector2(eggAt(y), y);
  });
  const body = solid(new THREE.LatheGeometry(outline, 72), shellMaterial);
  all.add(body);
  const eyes = [-1, 1].map((side) => {
    const eye = new THREE.Group();
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.105, 32, 24), black);
    const shine = new THREE.Mesh(new THREE.SphereGeometry(0.032, 16, 12), white);
    shine.position.set(-0.03, 0.045, 0.09);
    pupil.add(shine);
    eye.add(new THREE.Mesh(new THREE.SphereGeometry(0.185, 40, 30), white), pupil);
    eye.position.set(side * 0.2, 0.2, 0.44);
    all.add(eye);
    return { eye, pupil };
  });
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.034, 12, 32), black);
  mouth.position.set(0, -0.17, 0.605);
  const cheeks = [-1, 1].map((side) => {
    const o = new THREE.Mesh(
      new THREE.SphereGeometry(0.085, 24, 16).scale(1.2, 0.75, 0.3),
      new THREE.MeshStandardMaterial({ color: '#ff9f94', roughness: 0.8 }),
    );
    o.position.set(side * 0.36, -0.1, 0.49);
    o.rotation.y = side * 0.6;
    return o;
  });
  all.add(mouth, ...cheeks);
  scene.add(all);
  const feel = (fear, look, t) => {
    for (const { eye, pupil } of eyes) {
      eye.scale.setScalar(1 + 0.24 * fear);
      pupil.position.copy(v(look[0], look[1], 1).normalize().multiplyScalar(0.105));
      pupil.scale.setScalar(1 - 0.3 * fear);
    }
    mouth.scale.set(0.9 + 0.5 * fear, 0.4 + 1.3 * fear + 0.1 * fear * Math.sin(t * 50), 1);
  };
  return { all, feel };
}

/** What is left of it: yolk on the table and pieces of shell. */
function makeMess(salt) {
  const all = new THREE.Group();
  const clear = solid(
    new THREE.SphereGeometry(1, 48, 24).scale(1, 0.07, 1),
    new THREE.MeshPhysicalMaterial({
      color: '#fffdf2',
      roughness: 0.08,
      clearcoat: 1,
      transparent: true,
      opacity: 0.72,
    }),
  );
  {
    const p = clear.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getZ(i), p.getX(i));
      const k = 1 + 0.16 * Math.sin(a * 3 + salt) + 0.09 * Math.sin(a * 5 + salt * 2);
      p.setX(i, p.getX(i) * k);
      p.setZ(i, p.getZ(i) * k);
    }
    clear.geometry.computeVertexNormals();
  }
  const yolk = solid(
    new THREE.SphereGeometry(0.42, 40, 24).scale(1, 0.55, 1),
    new THREE.MeshPhysicalMaterial({ color: '#ffab0f', roughness: 0.12, clearcoat: 1 }),
  );
  yolk.position.set(0.1, 0.1, 0.35);
  all.add(clear, yolk);
  const bits = Array.from({ length: 22 }, (_, i) => {
    const g = new THREE.SphereGeometry(
      0.58,
      7,
      5,
      0,
      0.5 + 0.7 * hash(i, 1),
      1.1,
      0.4 + 0.5 * hash(i, 2),
    );
    g.computeBoundingBox();
    const m = g.boundingBox.getCenter(v());
    g.translate(-m.x, -m.y, -m.z);
    const o = solid(g, crust);
    scene.add(o);
    return o;
  });
  scene.add(all);
  /** d: seconds since it broke; at: where; gone: 0 there, 1 wiped away. */
  return (d, at, gone) => {
    all.visible = d >= 0 && gone < 1;
    const k = smooth(0, 0.16, d) * (1 - gone);
    all.position.set(at.x, 0.02, at.z);
    all.scale.set(1.15 * k + 0.001, Math.min(1, k + 0.2), 0.95 * k + 0.001);
    for (const [i, o] of bits.entries()) {
      o.visible = all.visible;
      if (!o.visible) continue;
      const r = (n) => hash(i * 7.3 + salt, n) - 0.5;
      const go = v(r(5) * 7, 4 + 9 * (r(6) + 0.5), 1.4 + r(7) * 3.5);
      const start = 0.3 + 1.1 * (r(8) + 0.5);
      const land = (go.y + Math.sqrt(go.y ** 2 + 2 * 60 * (start - 0.05))) / 60;
      const one = Math.min(d, land);
      o.position.set(
        at.x + go.x * one,
        start + go.y * one - 30 * one * one,
        at.z + 0.3 + go.z * one,
      );
      o.scale.setScalar(1 - gone);
      const lies = d >= land;
      o.rotation.set(r(9) * 26 * one, r(10) * 26 * one, lies ? 0.2 : r(11) * 26 * one);
      // What flies past the edge of the table is gone.
      if (lies && (o.position.z > 1.4 || Math.abs(o.position.x - at.centre) > 2.9))
        o.visible = false;
    }
  };
}
const crust = shellMaterial.clone();
crust.side = THREE.DoubleSide;

const DUST = new THREE.MeshStandardMaterial({
  color: '#e9dcc8',
  roughness: 1,
  transparent: true,
  depthWrite: false,
});
DUST.onBeforeCompile = (s) => {
  s.vertexShader = s.vertexShader
    .replace(
      '#include <common>',
      '#include <common>\nattribute float see; varying float vS; varying vec3 vN2; varying vec3 vE;',
    )
    .replace(
      '#include <project_vertex>',
      '#include <project_vertex>\nvS=see; vN2=normalize(normalMatrix*mat3(instanceMatrix)*normal); vE=normalize(-mvPosition.xyz);',
    );
  s.fragmentShader = s.fragmentShader
    .replace(
      '#include <common>',
      '#include <common>\nvarying float vS; varying vec3 vN2; varying vec3 vE;',
    )
    .replace(
      '#include <opaque_fragment>',
      '#include <opaque_fragment>\ngl_FragColor.a=vS*pow(max(0.,dot(normalize(vN2),normalize(vE))),3.);',
    );
};
function makeDust(n) {
  const g = new THREE.SphereGeometry(1, 20, 14);
  const see = new THREE.InstancedBufferAttribute(new Float32Array(n), 1);
  g.setAttribute('see', see);
  const o = new THREE.InstancedMesh(g, DUST, n);
  o.frustumCulled = false;
  o.renderOrder = 5;
  scene.add(o);
  const m = new THREE.Matrix4();
  /** d: seconds since the blow, strong: 0 to 1, x: middle, wide: half the width of the thing, y: where it hit. */
  return (d, strong, x, wide, y) => {
    o.visible = d >= 0 && d < 0.75 && strong > 0;
    if (!o.visible) return;
    for (let i = 0; i < n; i++) {
      const side = i % 2 ? 1 : -1;
      const far = (1 - Math.exp(-d * 7)) * (0.8 + 2.2 * hash(i, 3)) * strong;
      const s = (0.18 + 0.55 * hash(i, 4)) * (0.35 + 1.6 * Math.sqrt(d)) * (0.4 + 0.6 * strong);
      m.makeScale(s, s, s).setPosition(
        x + side * (wide * (0.5 + 0.5 * hash(i, 5)) + far),
        y + 0.15 + (0.3 + 1.3 * hash(i, 6)) * d * 1.6,
        0.6 + 1.2 * hash(i, 7),
      );
      o.setMatrixAt(i, m);
      see.setX(i, 0.34 * strong * (1 - smooth(0.12, 0.75, d)) * (0.5 + 0.5 * hash(i, 8)));
    }
    o.instanceMatrix.needsUpdate = see.needsUpdate = true;
  };
}

const SIZE = {
  yarn: 1.4,
  mug: 1.2,
  cactus: 2.2,
  melon: 2.4,
  tv: 2.6,
  anvil: 1.8,
  washer: 4,
  piano: 4,
  taxi: 1.62,
};
const DEEP = {
  yarn: 1.4,
  mug: 1.2,
  cactus: 1.4,
  melon: 2.4,
  tv: 1.2,
  anvil: 1.4,
  washer: 3.6,
  piano: 2.4,
  taxi: 1.76,
};
const WIDE = {
  yarn: 1.4,
  mug: 1.2,
  cactus: 1.4,
  melon: 2.4,
  tv: 3.6,
  anvil: 2.6,
  washer: 3.6,
  piano: 4.8,
  taxi: 4.7,
};
const HEAVY = {
  yarn: 0,
  mug: 0.1,
  cactus: 0.2,
  melon: 0.45,
  tv: 0.6,
  anvil: 0.7,
  washer: 0.95,
  piano: 1,
  taxi: 1,
};

/** The words on the wall, behind everything that falls. */
const board = (() => {
  const c = document.createElement('canvas');
  c.width = 2048;
  c.height = 1024;
  const g = c.getContext('2d');
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 16;
  const o = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 9),
    new THREE.MeshBasicMaterial({ map, color: '#ffffff', transparent: true, depthWrite: false }),
  );
  o.position.set(0, 10.6, WALL + 0.06);
  scene.add(o);
  let was = '';
  return (lines, pop) => {
    o.scale.setScalar(1 + pop);
    const now = lines.join('|');
    if (now === was) return;
    was = now;
    g.clearRect(0, 0, 2048, 1024);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    lines.forEach((words, i) => {
      const size = lines.length === 1 ? 330 : [330, 250][i];
      g.font = `900 ${size}px "Arial Black", Arial`;
      const fit = Math.min(1, 1420 / g.measureText(words).width);
      g.save();
      g.translate(1024, lines.length === 1 ? 512 : [340, 690][i]);
      g.scale(fit, fit);
      g.fillStyle = i ? '#ffd23c' : '#ffffff';
      g.fillText(words, 0, 0);
      g.restore();
    });
    map.needsUpdate = true;
  };
})();

/** From the test (z up) to the picture (y up), at the place of its column. */
function put(o, [x, y, z, qx, qy, qz, qw], middle) {
  o.position.set(middle + x, z, -y);
  o.quaternion.set(qx, qz, -qy, qw);
}

const columns = AIS.map((ai, column) => {
  const m = new THREE.MeshPhysicalMaterial({ color: ai.brick, roughness: 0.42, clearcoat: 0.35 });
  const { bricks } = tests[ai.id];
  const table = solid(new RoundedBoxGeometry(6, 0.4, 3, 5, 0.09), wood);
  table.position.set(ai.x, -0.2, 0);
  scene.add(table);
  for (const [sx, sz] of [
    [-1, 1],
    [1, 1],
    [-1, -1],
    [1, -1],
  ]) {
    const leg = solid(new RoundedBoxGeometry(0.42, 8.7, 0.42, 4, 0.08), wood);
    leg.position.set(ai.x + sx * 2.65, -4.7, sz * 1.15);
    scene.add(leg);
  }
  const plate = solid(new RoundedBoxGeometry(5, 1.25, 0.3, 5, 0.12), m);
  plate.position.set(ai.x, -1.02, 1.28);
  scene.add(plate);
  const blocks = bricks.map(([, , how]) => {
    const [w, h] = how === 'up' ? [1, 2] : [2, 1];
    const o = solid(new RoundedBoxGeometry(w, h, 2, 5, 0.06), m);
    scene.add(o);
    return o;
  });
  const things = Object.fromEntries(
    Object.keys(LABEL).map((name) => {
      const o = MAKE[name]();
      o.visible = false;
      scene.add(o);
      return [name, o];
    }),
  );
  const [egg, mess, dust] = [makeEgg(), makeMess(column * 3.7 + 1), makeDust(46)];

  return function show(t) {
    const s = sceneAt(tests, t, column);
    const { test } = s;
    const i = Math.floor(s.f);
    const [a, b] = [test.pictures[i], test.pictures[Math.min(test.pictures.length - 1, i + 1)]];
    const rest = s.after === undefined ? null : test.pictures[s.after];
    const pose = (k) => {
      const p = between(a.bodies[k], b.bodies[k], s.f - i);
      return s.tidy > 0 ? between(p, rest.bodies[k], s.tidy) : p;
    };
    // The bricks, or how they come.
    const order = bricks
      .map((_, k) => k)
      .sort((p, q) => bricks[p][1] - bricks[q][1] || bricks[p][0] - bricks[q][0]);
    const every = 0.95 / bricks.length;
    const swept = smooth(END + 0.02, END + 0.2, t);
    blocks.forEach((o, k) => {
      o.visible = !s.bare && t < END + 0.2;
      if (!o.visible) return;
      put(o, pose(k + 1), ai.x);
      o.scale.setScalar(1 - swept);
      if (s.building !== undefined) {
        const u = (s.building - 0.15 - order.indexOf(k) * every) / 0.16;
        o.visible = u > 0;
        o.position.y += 9 * (1 - clamp(u)) ** 2;
      }
    });
    // The egg, whole or not.
    const broken = test.broken !== null && s.f >= test.broken && s.building === undefined;
    const p = pose(0);
    egg.all.visible = !broken || t > NEW - 0.12;
    const saved = t > SAFE && !broken;
    put(egg.all, p, ai.x);
    let drop = 0;
    if (s.building !== undefined) drop = clamp(1 - (s.building + 0.02 - 0.05 * column) / 0.16);
    if (t > NEW - 0.12 && t < NEW + 0.4 && broken)
      drop = clamp(1 - (t - NEW - 0.05 * column) / 0.16);
    if (t >= END && t < AGAIN - PUSH) put(egg.all, [0, 0, 0.9, 0, 0, 0, 1], ai.x);
    egg.all.position.y += 9 * drop ** 2;
    const falling = s.name && s.tau > -0.1 && s.tau < 0.62;
    const heavy = s.name ? HEAVY[s.name] : 0;
    const scared =
      Math.max(
        0.12 + 0.5 * heavy,
        falling ? 0.45 + 0.55 * heavy : 0,
        (s.bare && t < 0.3) || t > AGAIN - PUSH ? 1 : 0,
      ) * (saved && t < TAXI.at - 0.5 ? 1 - smooth(SAFE, SAFE + 0.2, t) : 1);
    const up = falling
      ? lerp(0.62, 0.45, clamp(s.tau / 0.5))
      : 0.3 + 0.25 * Math.sin(t * 3 + column);
    egg.feel(clamp(scared), [0.25 * Math.sin(t * 2.2 + column * 2) * (falling ? 0 : 1), up], t);
    if (falling || heavy > 0.5) egg.all.position.x += 0.018 * scared * Math.sin(t * 95 + column);
    const since = broken ? (s.f - test.broken) / FPS : -1;
    const crash = test.pictures[test.broken ?? 0].bodies[0];
    // At the end the first round comes again: nothing of it has been wiped away yet.
    const wiped = s.bare ? (t > END ? 0 : smooth(BARE.to - 0.18, BARE.to - 0.02, t)) : swept;
    const whereItBroke = { x: ai.x + crash[0], z: -crash[1], centre: ai.x };
    mess(t >= END + 0.25 && t < AGAIN - PUSH ? -1 : since, whereItBroke, wiped);

    // The thing: on the shelf, pushed, falling, lying, gone.
    const next = ROUNDS.find((r) => t >= r.at - TIDY && t < r.at);
    for (const [name, o] of Object.entries(things)) {
      o.visible = false;
      const [high, _deep] = [SIZE[name], DEEP[name]];
      const y = DROP.y + high / 2;
      if (name === s.name && a.thing && (t < END + 0.2 || s.bare)) {
        o.visible = true;
        if (s.push < 1) {
          o.position.set(ai.x + DROP.x, y, lerp(STANDS, 0, s.push ** 2));
          o.quaternion.identity();
        } else put(o, b.thing ? between(a.thing, b.thing, s.f - i) : a.thing, ai.x);
        const goes = name === 'taxi' ? swept : s.bare ? wiped : s.tidy;
        o.scale.setScalar(1 - goes);
        if (goes > 0) o.position.y -= (goes * high) / 2;
        o.visible = goes < 1;
      }
      // The next one drops onto the shelf while the last one goes.
      const comes =
        next?.name === name && tests[ai.id].rounds.some((r) => r.name === name)
          ? (t - next.at + TIDY) / TIDY
          : name === 'melon' && t > AGAIN - PUSH - 0.3 && t < AGAIN - PUSH
            ? (t - AGAIN + PUSH + 0.3) / 0.16
            : -1;
      if (comes >= 0) {
        o.visible = true;
        o.quaternion.identity();
        o.scale.setScalar(1);
        o.position.set(ai.x + DROP.x, y + 7 * (1 - clamp(comes)) ** 2, STANDS);
      }
    }
    // Dust where it hit.
    const r = s.name && test.rounds.find((q) => q.name === s.name);
    const hit = r ? touch(test, r) : 0;
    const d = r ? (s.f - hit) / FPS : -1;
    const low = r ? test.pictures[hit].thing[2] - SIZE[s.name] / 2 : 0;
    dust(s.f > hit ? d : -1, heavy * (1 - s.tidy), ai.x + DROP.x, r ? WIDE[s.name] / 2 : 1, low);
    return { s, shake: d >= 0 ? heavy * Math.exp(-d * 9) : 0 };
  };
});
/** The picture in which the thing stops falling freely. */
function touch(test, r) {
  if (r.touch) return r.touch;
  for (let f = r.from + 2; f < r.to; f++) {
    const [p, q, n] = [f - 2, f - 1, f].map((k) => test.pictures[k].thing[2]);
    if (n - 2 * q + p > 0.01) {
      r.touch = f - 1;
      return r.touch;
    }
  }
  return r.to - 1;
}
/** When each AI loses its egg, in seconds of the film. */
const lostAt = AIS.map(({ id }, column) => {
  const test = tests[id];
  if (lossOf(test) < 0) return Number.POSITIVE_INFINITY;
  const r = test.rounds[lossOf(test)];
  return momentOf(test, r.name, test.broken, column);
});
window.lostAt = lostAt;

const during = (t, a, b, c, d) => smooth(a, b, t) * (1 - smooth(c, d, t));
function place(t) {
  const [left, right] = columns.map((show) => show(t));
  // Which paw pushes, and when.
  const now = ROUNDS.findLast((r) => t >= r.at && t < END);
  const again = t > AGAIN - 0.6;
  const start = t < BARE.to ? BARE.at - PUSH : again ? AGAIN - PUSH : now?.at;
  const name = t < BARE.to || again ? 'melon' : now?.name;
  for (const [column, arm] of arms.entries()) {
    const side = column ? 1 : -1;
    const plays =
      name && (t < BARE.to || again || tests[AIS[column].id].rounds.some((r) => r.name === name));
    const rest = v(side * 0.72, DROP.y + 0.26, -3.1);
    let at = rest;
    if (plays) {
      const x = AIS[column].x + DROP.x;
      const deep = DEEP[name];
      const u = (t - start - LATER * column) / PUSH;
      const low = DROP.y + Math.min(1.5, 0.45 + SIZE[name] * 0.28);
      const behind = v(x - side * Math.min(1.1, WIDE[name] * 0.28), low, STANDS - deep / 2 - 0.42);
      const pushed = v(behind.x, low + 0.1, behind.z + Math.min(1.5, -STANDS));
      // It waits behind the thing, pushes it over the edge and comes back.
      const wait = smooth(-0.8, -0.1, u);
      const go = clamp(u) ** 2;
      const back = smooth(1.3, 3.2, u);
      at = rest.clone().lerp(behind, wait).lerp(pushed, go).lerp(rest, back);
      at.y += 0.7 * Math.sin(Math.PI * wait) + 0.8 * Math.sin(Math.PI * back);
    }
    arm(at, 0.3);
  }
  // The cat looks down after its work, then at us, very pleased.
  const u = start === undefined ? 9 : t - start;
  const watch = during(u, 0.05, 0.2, 0.95, 1.15);
  const building = during(t, BUILD[0], BUILD[0] + 0.2, BUILD[1] - 0.2, BUILD[1]);
  const proud = Math.max(
    ...lostAt
      .filter(Number.isFinite)
      .map((x) =>
        x > TAXI.at
          ? during(t, x + 0.25, x + 0.45, END + 0.1, END + 0.3)
          : during(t, x + 0.12, x + 0.3, SAFE - 0.35, SAFE - 0.1),
      ),
  );
  // Then it sees the other egg.
  const shock = during(t, SAFE + 0.75, SAFE + 0.85, TAXI.at - 0.55, TAXI.at - 0.35);
  const angry = during(t, TAXI.at - 0.55, TAXI.at - 0.35, TAXI.at + 1.3, TAXI.at + 1.6);
  cat.pose({
    at: [0, 0, 0],
    press: 0,
    look: [
      building * 0.5 * Math.sin((t - BUILD[0]) * 7.5) * (1 - proud),
      lerp(lerp(-0.12, -0.5, Math.max(watch, building)), 0.02, Math.max(proud, shock)),
    ],
    tilt: 0.05 * Math.sin(t * 2.3) + 0.14 * proud,
    lid: lerp(lerp(lerp(lerp(0.36, 0.2, watch), 0.54, proud), 0, shock), 0.5, angry),
    sly: 0.12 * proud + 0.35 * angry,
    t,
  });

  // The words on the wall.
  if (t < BARE.to || t > AGAIN - PUSH) board(['SAVE', 'THE EGG!'], 0);
  else if (t < BUILD[1]) board(['10 BRICKS', 'EACH'], 0.18 * Math.exp(-(t - BUILD[0]) * 10));
  else if (t >= END) board(['CHATGPT', 'WINS'], 0.25 * Math.exp(-(t - END) * 9));
  else if (t > SAFE + 0.7 && t < TAXI.at)
    board(['CHATGPT', 'WINS'], 0.25 * Math.exp(-(t - SAFE - 0.7) * 9));
  else board(LABEL[now.name], 0.18 * Math.exp(-(t - now.at) * 10));

  // The camera sinks with the thing, and goes close when an egg is lost.
  const falls = Math.max(
    t < BARE.to ? 1 - smooth(BARE.to - 0.3, BARE.to, t) : 0,
    building,
    ...ROUNDS.map((r) => during(t, r.at + 0.2, r.at + 0.62, r.to - 0.2, r.to + 0.05)),
    during(t, NEW - 0.2, NEW, NEW + 0.25, NEW + 0.4),
    smooth(AGAIN, SECONDS, t),
  );
  // First the egg that is lost, then the one that is not.
  const near = [
    during(t, lostAt[0] - 0.02, lostAt[0] + 0.3, SAFE - 0.35, SAFE - 0.05),
    during(t, SAFE - 0.35, SAFE - 0.05, SAFE + 0.6, SAFE + 0.8),
  ];
  const shake = Math.max(left.shake, right.shake) * 0.3;
  const y = 9.9 - 1.2 * falls;
  const wide = 14.3;
  const look = v(0, y, 0);
  let fov = (2 * Math.atan((wide * H) / W / 2 / 44) * 180) / Math.PI;
  for (const [k, n] of near.entries()) {
    look.lerp(v(AIS[k].x * 0.95, k ? 3.2 : 4, 0), n);
    fov = lerp(fov, k ? 17.5 : 22, n);
  }
  look.x += shake * Math.sin(t * 95);
  look.y += shake * Math.sin(t * 77 + 1);
  return {
    from: v(look.x * 0.55, look.y + 2.4, 44),
    look,
    focus: v(look.x, look.y, 0.4),
    fov,
    open: 0.16,
  };
}

const drawAll = lens({ renderer, scene, W, H, SECONDS, SAMPLES: 28, lights, place });
const canvas = document.createElement('canvas');
canvas.width = W;
canvas.height = H;
document.body.append(canvas);
const g = canvas.getContext('2d');
const eye = new THREE.PerspectiveCamera(30, W / H, 0.3, 200);
/** Where a point of the world is in the picture, without lens and shake of single samples. */
function onScreen(view, p) {
  eye.position.copy(view.from);
  eye.fov = view.fov;
  eye.lookAt(view.look);
  eye.updateProjectionMatrix();
  eye.updateMatrixWorld();
  const q = p.clone().project(eye);
  return [((q.x + 1) / 2) * W, ((1 - q.y) / 2) * H];
}
function text(words, x, y, size, fill, { pop = 0, alpha = 1, edge = '#17120f' } = {}) {
  if (alpha <= 0) return;
  g.save();
  g.globalAlpha = alpha;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  g.font = `900 ${size}px "Arial Black", Arial`;
  g.translate(x, y);
  g.scale(1 + pop, 1 + pop);
  g.lineWidth = size * 0.17;
  g.strokeStyle = edge;
  g.strokeText(words, 0, 0);
  g.fillStyle = fill;
  g.fillText(words, 0, 0);
  g.restore();
}
const popped = (d) => 0.28 * Math.exp(-Math.max(0, d) * 10);
function picture(t) {
  drawAll(t);
  g.drawImage(renderer.domElement, 0, 0);
  const view = place(Math.min(t, SECONDS - 1e-4));
  const [x0] = onScreen(view, v(0, 0, 1.4));
  const [x1] = onScreen(view, v(1, 0, 1.4));
  const unit = x1 - x0;
  for (const [column, ai] of AIS.entries()) {
    const [x, y] = onScreen(view, v(ai.x, -1.02, 1.44));
    const since = t - lostAt[column];
    const held = tests[ai.id].held;
    const over = column ? END : SAFE - 0.3;
    const words = t > END && t < AGAIN - PUSH ? (held === 8 ? 'ALL 8!' : `${held} OF 8`) : ai.name;
    text(words, x, y, unit * 0.86, '#ffffff', { edge: 'rgba(0,0,0,.35)' });
    if (held === 8 && t > SAFE - 0.05 && t < SAFE + 0.75) {
      const [ox, oy] = onScreen(view, v(ai.x, 3.35, 1.1));
      text('SAFE!', ox, oy, unit * 1.25, '#43f08f', { pop: popped(t - SAFE + 0.05) });
    }
    if (since > 0.12 && t < over) {
      const [ox, oy] = onScreen(view, v(ai.x, 7.4, 0));
      text(column ? 'OOPS.' : 'OUT!', ox, oy, unit * 1.5, '#ff4b3e', {
        pop: popped(since - 0.12),
        alpha: 1 - smooth(over - 0.1, over, t),
      });
    }
  }
}

window.seconds = SECONDS;
window.piece = 240;
window.still = (t) => {
  picture(t);
  return canvas.toDataURL('image/jpeg', 0.92).split(',')[1];
};
window.thumbnail = () => window.still(0.02);
recorder(canvas, picture);
window.ready = true;
