import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { makeCat } from '/domino/cat.js';
import { hash } from '/domino/city.js';
import { lens, stage } from '/last/lens.js';
import { recorder } from '/race/encode.js';
import { sittingCat } from '/table/cat.js';
import { foreleg } from '/table/leg.js';
import { FLOOR } from '/table/model.mjs';
import { WOOD } from '/table/things.js';
import { kitchen } from '/table/worlds.js';
import {
  AIS,
  BARE,
  BUILD,
  between,
  clamp,
  FPS,
  frameAt,
  inStrips,
  LAST,
  leaves,
  lerp,
  RETURN,
  SECONDS,
  SPOKEN,
  STRIPS,
  SWIPES,
  smooth,
  swipeAt,
} from './model.mjs';

const [W, H] = [1080, 1920];
/** The three strips under the line of text: [from the top, how high]. */
const TOP = 200;
const ROWS = [
  [TOP, 440],
  [TOP + 448, 440],
  [TOP + 896, 824],
];
const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const { tests } = await (await fetch('/show.json')).json();
const renderer = stage(W, H);
const scene = new THREE.Scene();
{
  const s = new THREE.Scene();
  s.background = new THREE.Color('#4a4038');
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
  scene.environmentIntensity = 0.55;
}
const key = new THREE.DirectionalLight('#ffe6bd', 2.6);
const cool = new THREE.DirectionalLight('#9fc0ff', 0.8);
for (const [light, size] of [
  [key, 4096],
  [cool, 1024],
]) {
  light.castShadow = true;
  light.shadow.mapSize.set(size, size);
  light.shadow.bias = -0.0006;
  light.shadow.normalBias = 0.03;
}
const lights = [
  { light: key, dir: v(-0.55, 0.9, 0.8), wide: 0.2, centre: v(0, 3, -2), reach: 12 },
  { light: cool, dir: v(0.9, 0.7, 0.2), wide: 0.5, centre: v(0, 3, -2), reach: 12 },
];

const CAT = 5.6;
const room = kitchen();
room.scale.setScalar(CAT);
room.position.set(0, FLOOR * CAT, -6);
const boardMaterial = WOOD();
const top = new THREE.Mesh(new RoundedBoxGeometry(10, 0.5, 10.5, 5, 0.12), boardMaterial);
top.position.set(0, -0.25, -3.75);
top.castShadow = top.receiveShadow = true;
scene.add(room, top);
const cat = sittingCat(SECONDS);
// Mirrored: the paw that strikes from the left is the left one in the picture.
cat.holder.scale.set(-CAT, CAT, CAT);
cat.holder.position.set(-1.9, 0, 0.6);
scene.add(cat.holder);
/** The paw of the strips comes from the left, its shoulder is out of the picture. */
const { paw } = makeCat();
const arm = foreleg(2.4, 0.84);
scene.add(paw, arm.group);

function vaseMaterial() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const g = c.getContext('2d');
  g.fillStyle = '#fbf7ee';
  g.fillRect(0, 0, 1024, 1024);
  g.fillStyle = g.strokeStyle = '#1d4fb8';
  for (const [y, h] of [
    [70, 26],
    [118, 10],
    [880, 14],
    [915, 50],
  ])
    g.fillRect(0, y, 1024, h);
  for (let i = 0; i < 16; i++) {
    const x = i * 64 + 32;
    g.lineWidth = 9;
    g.beginPath();
    g.arc(x, 800, 25, Math.PI, 0);
    g.stroke();
    g.beginPath();
    g.ellipse(x, 185, 11, 30, 0, 0, 7);
    g.fill();
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.anisotropy = 16;
  return new THREE.MeshPhysicalMaterial({
    map,
    roughness: 0.16,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    side: THREE.DoubleSide,
  });
}
const china = vaseMaterial();
/** Its outside, inside the cylinder the test knows: 14 cm wide and 30 cm high. Middle at the origin. */
const OUTLINE = [
  [0, -1.5],
  [0.5, -1.5],
  [0.54, -1.42],
  [0.62, -0.95],
  [0.7, -0.35],
  [0.69, 0.1],
  [0.56, 0.6],
  [0.36, 0.95],
  [0.33, 1.15],
  [0.42, 1.4],
  [0.5, 1.5],
  [0.44, 1.5],
  [0.3, 1.2],
  [0.3, 0.95],
];
function makeVase() {
  const all = new THREE.Group();
  const curve = new THREE.SplineCurve(OUTLINE.map(([x, y]) => new THREE.Vector2(x, y)));
  const body = new THREE.Mesh(new THREE.LatheGeometry(curve.getPoints(90), 96), china);
  const uv = body.geometry.attributes.uv;
  const p = body.geometry.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setY(i, (p.getY(i) + 1.5) / 3);
  body.castShadow = body.receiveShadow = true;
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(0.47, 0.035, 16, 80).rotateX(Math.PI / 2).translate(0, 1.48, 0),
    new THREE.MeshStandardMaterial({ color: '#ffc23c', metalness: 1, roughness: 0.4 }),
  );
  all.add(body, rim);
  const white = new THREE.MeshPhysicalMaterial({ color: '#fff', roughness: 0.2, clearcoat: 1 });
  const black = new THREE.MeshPhysicalMaterial({ color: '#0b0d14', roughness: 0.15, clearcoat: 1 });
  const eyes = [-1, 1].map((side) => {
    const eye = new THREE.Group();
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.125, 32, 24), black);
    eye.add(new THREE.Mesh(new THREE.SphereGeometry(0.2, 40, 30), white), pupil);
    eye.position.set(side * 0.23, 0.12, 0.6);
    all.add(eye);
    return { eye, pupil };
  });
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.035, 12, 32), black);
  mouth.position.set(0, -0.24, 0.695);
  all.add(mouth);
  scene.add(all);
  /** fear: 0 calm to 1 panic; look: where it looks, right and up. */
  const feel = (fear, look, t) => {
    const s = 1 + 0.28 * fear;
    for (const { eye, pupil } of eyes) {
      eye.scale.setScalar(s);
      const d = v(look[0], look[1], 1).normalize().multiplyScalar(0.118);
      pupil.position.copy(d);
      pupil.scale.setScalar(1 - 0.22 * fear);
    }
    mouth.scale.set(0.8 + 0.5 * fear, 0.45 + 1.25 * fear + 0.08 * fear * Math.sin(t * 50), 1);
  };
  return { all, feel };
}
const vase = makeVase();

const brickMaterial = AIS.map(
  ({ brick }) => new THREE.MeshPhysicalMaterial({ color: brick, roughness: 0.42, clearcoat: 0.35 }),
);
const bricks = Array.from({ length: 10 }, () => {
  const o = new THREE.Mesh(new RoundedBoxGeometry(2, 1, 2, 5, 0.07), brickMaterial[0]);
  o.castShadow = o.receiveShadow = true;
  scene.add(o);
  return o;
});
const upright = Array.from({ length: 10 }, () => {
  const o = new THREE.Mesh(new RoundedBoxGeometry(1, 2, 2, 5, 0.07), brickMaterial[0]);
  o.castShadow = o.receiveShadow = true;
  scene.add(o);
  return o;
});

/** From the test (z up) to the picture (y up). */
function put(o, [x, y, z, qx, qy, qz, qw]) {
  o.position.set(x, z, -y);
  o.quaternion.set(qx, qz, -qy, qw);
}

// Shards: curved pieces of the vase that fly, fall and lie still.
const SHARDS = 66;
const shards = Array.from({ length: SHARDS }, (_, i) => {
  const [a, b] = [0.5 + 0.6 * hash(i, 1), 0.35 + 0.5 * hash(i, 2)];
  const g = new THREE.SphereGeometry(0.75, 8, 6, 0, a, 1.2, b);
  g.computeBoundingBox();
  const mid = g.boundingBox.getCenter(v());
  g.translate(-mid.x, -mid.y, -mid.z);
  const uv = g.attributes.uv;
  for (let k = 0; k < uv.count; k++)
    uv.setXY(k, uv.getX(k) * 0.2 + hash(i, 3), uv.getY(k) * 0.3 + 0.7 * hash(i, 4));
  const o = new THREE.Mesh(g, china);
  o.castShadow = o.receiveShadow = true;
  scene.add(o);
  return o;
});
/** d: seconds since the vases broke, one heap at every place of `heaps`. */
function shatter(d, heaps = []) {
  for (const [i, o] of shards.entries()) {
    o.visible = d >= 0;
    if (d < 0) continue;
    const at = heaps[i % heaps.length];
    const r = (k) => hash(i * 7.3, k) - 0.5;
    const go = v(r(5) * 5, 3 + 7 * (r(6) + 0.5), r(7) * 5 + 1.2);
    // Up and down once, a small second hop, then it lies.
    const start = 0.3 + 0.5 * (r(8) + 0.5);
    const g = 55;
    const land = (go.y + Math.sqrt(go.y ** 2 + 2 * g * (start - 0.1))) / g;
    const hop = 0.16;
    const one = Math.min(d, land);
    const more = clamp((d - land) / hop);
    const slide = land + hop * 0.6 * (1 - (1 - more) ** 2);
    const y =
      d < land
        ? start + go.y * one - (g * one * one) / 2
        : 0.1 + 0.35 * more * (1 - more) * 4 * (1 - more);
    const along = d < land ? one : slide;
    o.position.set(at.x + go.x * along, y, at.z + go.z * along);
    const spin = Math.min(d, land + hop);
    const calm = clamp((d - land) / hop);
    const q = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(r(9) * 30 * spin, r(10) * 30 * spin, r(11) * 30 * spin),
    );
    const flat = new THREE.Quaternion()
      .setFromEuler(new THREE.Euler(0, r(12) * 6, 0))
      .multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0.6)));
    o.quaternion.copy(q.slerp(flat, calm));
    // What slides over the edge is gone.
    if (Math.abs(o.position.x) > 5 || o.position.z > 1.45) o.visible = d < land;
  }
}

const picturesOf = (test, f) => {
  const i = Math.min(test.pictures.length - 1, Math.floor(f));
  const next = Math.min(test.pictures.length - 1, i + 1);
  return [test.pictures[i], test.pictures[next], f - i];
};
function showBricks(i, poses, visible = () => true) {
  const list = i < 0 ? [] : tests[AIS[i].id].bricks;
  for (let k = 0; k < 10; k++) {
    bricks[k].visible = upright[k].visible = false;
    if (!list[k] || !visible(k)) continue;
    const o = (list[k][2] === 'up' ? upright : bricks)[k];
    o.visible = true;
    o.material = brickMaterial[i];
    put(o, poses[k]);
  }
}
const mixed = ([a, b, k]) => a.bodies.map((p, i) => between(p, b.bodies[i], k));

function pawFromLeft(x, y = 1.5) {
  const thick = 118;
  paw.visible = arm.group.visible = true;
  paw.scale.setScalar(thick);
  paw.position.set(x, y, 0);
  // The paw hangs a little from the arch of the leg.
  paw.rotation.set(0.22, Math.PI / 2, 0, 'YXZ');
  const wrist = v(x - 0.45, y + 0.1, 0);
  // The shoulder stays where the cat sits, so the leg stretches when it strikes.
  arm.group.scale.setScalar(5.2);
  arm.reach(v(-11.5, y - 0.4, 1.2), wrist, v(0, 1, 0.3));
}

/** One strip: a shelf, exactly as the test recorded it. */
function strip(i) {
  const test = tests[AIS[i].id];
  return (t) => {
    cat.holder.visible = false;
    shatter(-1);
    const [a, b, k] = picturesOf(test, frameAt(t, i, test));
    const poses = mixed([a, b, k]);
    put(vase.all, poses[0]);
    vase.all.visible = true;
    showBricks(i, poses.slice(1));
    const { n, into } = swipeAt(t, i);
    let x = -7.2 + 0.25 * Math.sin(t * 5 + i);
    if (n) {
      const { from } = test.swipes[n - 1];
      // The test takes the paw away at a moment; the picture shows how it leaves.
      let last = from;
      while (test.pictures[last + 1]?.paw != null) last++;
      const f = from + into * FPS;
      if (f <= last && b.paw != null) x = lerp(a.paw, b.paw, k);
      else if (f <= last) x = a.paw;
      else x = lerp(test.pictures[last].paw, -7.2, smooth(0, 0.28, (f - last) / FPS));
    }
    pawFromLeft(x);
    const since = n ? into : 9;
    const fear = Math.max(0.25 + 0.09 * n, Math.exp(-since * 2.2));
    vase.feel(clamp(fear), [-0.7 + 0.5 * smooth(0.5, 1, since), 0.05], t);
    const shake = n
      ? (n === 8 ? 0.34 : 0.018 * n) *
        Math.exp(-Math.max(0, into - 0.08) * 9) *
        (into > 0.08 ? 1 : 0)
      : 0;
    const dy = shake * Math.sin(t * 90 + i);
    const high = ROWS[i][1];
    // Same size in every strip; the lowest one shows more of the table.
    const wide = 12.4;
    const far = 24;
    const fov = (2 * Math.atan((wide * high) / W / 2 / far) * 180) / Math.PI;
    const middle = 2.36 - ((high - 440) / W) * wide * 0.5;
    const look = v(0, middle + dy, 0);
    return { from: v(0, middle + 1.6 + dy, far), look, focus: v(0, middle, 0), fov, open: 0.16 };
  };
}

const FULL = { from: v(0, 7.2, 31), look: v(0, 4.9, 0), focus: v(0, 4.9, 0), fov: 32.5, open: 0.2 };
const CLOSE = { from: v(0, 6.2, 24), look: v(0, 3.9, 0), focus: v(0, 3.9, 0), fov: 32, open: 0.2 };
const EYES = {
  from: v(0, 8.4, 19),
  look: v(0, 8.1, -4),
  focus: v(0, 8, -2.4),
  fov: 30,
  open: 0.22,
};
const mix = (a, b, k) => ({
  from: a.from.clone().lerp(b.from, k),
  look: a.look.clone().lerp(b.look, k),
  focus: a.focus.clone().lerp(b.focus, k),
  fov: lerp(a.fov, b.fov, k),
  open: lerp(a.open, b.open, k),
});

const bare = tests.bare;
const struck = bare.swipes[BARE.swipe - 1].from;
/** When every vase leaves its shelf, in seconds after the last swipe began. */
const gone = AIS.map(({ id }) => leaves(tests[id]));
const stand = [0, 0, 1.5, 0, 0, 0, 1];

/** The whole picture with the cat behind the table. */
function whole(t) {
  cat.holder.visible = true;
  paw.visible = arm.group.visible = false;
  const end = t >= STRIPS[3];
  const serious = t >= STRIPS[1] && t < STRIPS[2];
  const again = smooth(23.3, 23.55, t);
  let look = [0, -0.35];
  let lid = 0.35;
  let tilt = 0.03 * Math.sin(t * 2.4);
  let at = v(-3.6, 1.6, 0.4);
  const press = 0.2;
  let view = FULL;
  const to = (k, yaw, pitch) => {
    look = [lerp(look[0], yaw, k), lerp(look[1], pitch, k)];
  };
  const during = (a, b, c, d) => smooth(a, b, t) * (1 - smooth(c, d, t));
  shatter(-1);
  vase.all.visible = true;
  if (t < BUILD[0]) {
    // The cat takes the bare vase, looks at us, and has already seen the next one.
    const f = struck + Math.max(0, t - BARE.at) * FPS;
    const [a, b, k] = picturesOf(bare, f);
    const pose = between(a.bodies[0], b.bodies[0], k);
    showBricks(-1);
    if (t < RETURN - 0.3) {
      put(vase.all, pose);
      vase.feel(1, [-0.8, 0.1], t);
    } else if (t < RETURN) vase.all.visible = false;
    else {
      const d = t - RETURN;
      put(vase.all, stand);
      vase.all.position.y +=
        7 * clamp(1 - d / 0.22) ** 2 + 0.25 * Math.abs(Math.sin(d * 16)) * Math.exp(-d * 9);
      const near = smooth(1.8, 2.7, t);
      vase.feel(0.3 + 0.6 * near, [-0.8 * near, 0.3], t);
    }
    const hit = a.paw ?? -1.5;
    at = v(lerp(-4.2, hit, smooth(-0.06, 0.12, t)), 1.6, 0.4);
    // The paw comes back in an arc, lifted off the table, and settles.
    const back = smooth(0.6, 1.15, t);
    at.lerp(v(-3.6, 1.0, 0.8), back);
    at.y += 1.5 * Math.sin(Math.PI * back);
    at.z += 0.9 * Math.sin(Math.PI * back);
    at.lerp(v(-2.3, 1.7, 0.5), smooth(1.8, 2.7, t) * (0.9 + 0.1 * Math.sin(t * 14)));
    to(during(0.75, 0.95, 1.25, 1.42), 0.02, 0);
    tilt = lerp(tilt, 0.2, during(0.78, 1, 1.25, 1.42));
    lid = lerp(lid, 0.05, during(1.4, 1.5, 2.7, 2.8));
    const push = 1 - smooth(0, 1.2, t);
    view = mix(FULL, { ...FULL, from: v(0, 6.6, 28.5), look: v(0, 4.6, 0) }, push);
    const d = t - BARE.at - 0.28;
    if (d > 0) {
      const s = 0.16 * Math.exp(-d * 8);
      view.look = view.look.clone().add(v(Math.sin(t * 95) * s, Math.sin(t * 71) * s, 0));
    }
  } else if (t < STRIPS[0]) {
    // Each AI's shelf is built while the cat watches.
    const i = BUILD.findLastIndex((s) => t >= s);
    const d = t - BUILD[i];
    const long = BUILD[i + 1] - BUILD[i];
    const first = tests[AIS[i].id].pictures[0].bodies;
    const list = tests[AIS[i].id].bricks;
    const order = list
      .map((_, k) => k)
      .sort((a, b) => list[a][1] - list[b][1] || list[a][0] - list[b][0]);
    const every = (long - 0.5) / list.length;
    const poses = first.slice(1).map((p, k) => {
      const start = order.indexOf(k) * every;
      const u = clamp((d - start) / 0.17);
      const q = [...p];
      q[2] += 9 * (1 - u) ** 2;
      return q;
    });
    showBricks(i, poses, (k) => d > order.indexOf(k) * every);
    put(vase.all, stand);
    vase.feel(0.12, [0.3 * Math.sin(t * 5), 0.4], t);
    to(1, 0.1 * Math.sin(t * 4), -0.42);
    lid = 0.5;
    at = v(-5.2, 0.4, 0.2);
    tilt = [0.14, -0.14, 0.2][i] * smooth(0, 0.3, d);
    view = mix(CLOSE, { ...CLOSE, from: v(0, 6, 22.6) }, clamp(d / long));
  } else if (serious) {
    // The cat gets serious: the eyes narrow, the backside wiggles.
    showBricks(-1);
    vase.all.visible = false;
    at = v(-5.4, 0.4, 0.2);
    look = [0, 0.02];
    const d = t - STRIPS[1];
    lid = lerp(0.1, 0.62, smooth(0.35, 1.0, d));
    tilt = 0.1 * Math.sin(d * 24) * smooth(0.8, 1.1, d);
    view = mix(EYES, { ...EYES, from: v(0, 8.2, 14.5) }, smooth(0, 1.6, d));
  } else if (end) {
    // Shards, a satisfied cat, and the next vase for the next round.
    const d = t - STRIPS[3];
    showBricks(-1);
    vase.all.visible = again > 0;
    shatter(again > 0 ? -1 : 0.9 + d, [v(-1.1, 0, 0), v(1.2, 0, 0), v(3.4, 0, 0)]);
    at = v(-3.6, 0.9, 0.8);
    look = [0, 0];
    lid = lerp(0.55, 0.32, again) + 0.45 * during(1.3, 1.4, 1.5, 1.62);
    tilt = lerp(0.2 * smooth(0, 0.4, d), 0, again);
    if (again > 0) {
      put(vase.all, stand);
      vase.all.position.y += 7 * (1 - again) ** 2;
      vase.feel(1, [-0.8, 0.1], t);
      at.lerp(v(-4.2, 1.6, 0.4), again);
      to(again, 0, -0.35);
    }
    view = mix(
      { ...CLOSE, look: v(0, 4.6, 0), from: v(0, 6.6, 25) },
      { ...FULL, from: v(0, 6.6, 28.5), look: v(0, 4.6, 0) },
      smooth(20.7, 23.6, t),
    );
  }
  const local = at.sub(cat.holder.position).divide(cat.holder.scale);
  look = [-look[0], look[1]];
  cat.pose({ at: [local.x, local.y, local.z], press, look, tilt: -tilt, lid, t });
  return view;
}

const common = { renderer, scene, W, SECONDS, lights };
const drawWhole = lens({ ...common, H, SAMPLES: 32, place: whole });
const drawStrip = ROWS.map(([, high], i) =>
  lens({ ...common, H: high, SAMPLES: 24, place: strip(i) }),
);
const canvas = document.createElement('canvas');
canvas.width = W;
canvas.height = H;
document.body.append(canvas);
const g = canvas.getContext('2d');

function text(
  words,
  x,
  y,
  size,
  fill,
  { pop = 0, alpha = 1, align = 'center', widest = 980 } = {},
) {
  if (alpha <= 0) return;
  g.save();
  g.globalAlpha = alpha;
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  g.font = `900 ${size}px "Arial Black", Arial`;
  g.translate(x, y);
  const wide = g.measureText(words).width;
  // It never leaves the picture, not even while it pops up.
  const fit = Math.min(Math.min(1, widest / wide) * (1 + pop), 1040 / wide);
  g.scale(fit, fit);
  g.shadowColor = 'rgba(0,0,0,.45)';
  g.shadowBlur = 22;
  g.lineWidth = size * 0.17;
  g.strokeStyle = '#17120f';
  g.strokeText(words, 0, 0);
  g.shadowBlur = 0;
  g.fillStyle = fill;
  g.fillText(words, 0, 0);
  g.restore();
}
const popped = (d) => 0.28 * Math.exp(-Math.max(0, d) * 10);

function strips(t) {
  g.fillStyle = '#17120f';
  g.fillRect(0, 0, W, H);
  for (const [i, [y, high]] of ROWS.entries()) {
    renderer.setViewport(0, 0, W, high);
    drawStrip[i](t);
    g.drawImage(renderer.domElement, 0, H - high, W, high, 0, y, W, high);
    text(AIS[i].name, 30, y + 50, 68, AIS[i].color, { align: 'left' });
    const { n, into } = swipeAt(t, i);
    if (n === 8 && into > gone[i])
      text('OUT!', 540, y + 230, 150, '#ff4b3e', { pop: popped((into - gone[i]) / LAST.slow) });
  }
  const { n } = swipeAt(t, 0);
  const said = SPOKEN.findLast(([w, , , from]) => t >= from && !/^\d$/.test(w));
  const talks = said && t < said[3] + 1.75 && (!n || said[3] > SWIPES[n - 1]);
  if (talks) text(said[0], W / 2, 122, 84, '#ffffff', { pop: popped(t - said[3]) });
  else if (n)
    text(`SWIPE ${n}`, W / 2, 122, 116, n === 8 ? '#ff4b3e' : '#ffd23c', {
      pop: popped(t - SWIPES[n - 1]),
    });
}
function full(t) {
  renderer.setViewport(0, 0, W, H);
  drawWhole(t);
  g.drawImage(renderer.domElement, 0, 0);
  if (t < BUILD[0]) {
    text('3 AIs vs 1 CAT', W / 2, 250, 118, '#ffffff');
    text('SAVE THE VASE!', W / 2, 385, 100, '#ffd23c', {
      pop: t > RETURN ? popped(t - RETURN) : 0,
    });
  } else if (t < STRIPS[0]) {
    const i = BUILD.findLastIndex((s) => t >= s);
    text(AIS[i].name, W / 2, 260, 150, AIS[i].color, { pop: popped(t - BUILD[i]) });
    text(['THE WALL', 'THE HOUSE', 'THE BRIDGE'][i], W / 2, 372, 78, '#ffffff', {
      alpha: smooth(0.35, 0.5, t - BUILD[i]),
    });
  } else if (t < STRIPS[2]) {
    text('SO THE CAT', W / 2, 250, 120, '#ffffff', { pop: popped(t - STRIPS[1]) });
    text('GOT SERIOUS', W / 2, 390, 120, '#ff4b3e', {
      pop: popped(t - 17.25),
      alpha: t > 17.25 ? 1 : 0,
    });
  } else {
    const here = 1 - smooth(23.25, 23.4, t);
    text('CAT 1', 300, 270, 140, '#ffd23c', { pop: popped(t - 20.55), alpha: here });
    text('AI 0', 800, 270, 140, '#ff4b3e', {
      pop: popped(t - 21.55),
      alpha: here * (t > 21.55 ? 1 : 0),
    });
    text('3 AIs vs 1 CAT', W / 2, 250, 118, '#ffffff', { alpha: 1 - here });
    text('SAVE THE VASE!', W / 2, 385, 100, '#ffd23c', { alpha: 1 - here });
  }
}
function picture(t) {
  if (inStrips(t)) strips(t);
  else full(t);
}

window.seconds = SECONDS;
window.piece = 240;
window.still = (t) => {
  picture(t);
  return canvas.toDataURL('image/jpeg', 0.92).split(',')[1];
};
window.thumbnail = () => window.still(0.05);
recorder(canvas, picture);
window.ready = true;
