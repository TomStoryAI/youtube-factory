/** Film 043: the bridge that builds itself. */
import * as THREE from 'three';
import { anyCat } from '/bed/cats.js';
import { ORANGE, STRIPE, WHITE } from '/domino/cat.js';
import { clamp, hash, show, studio, v } from '/kit/studio.js';
import { apart } from '/kit/touch.js';
import {
  due,
  END,
  GIANT,
  HOME,
  LIE,
  placeOf,
  R,
  SECONDS,
  STONE,
  state,
  T,
  TAIL,
} from './model.mjs';
import { tailOf } from './tail.js';
import { bed, canyon, clouds, cushion, glass, heaven, slab } from './things.js';

const s = studio({ fine: 2, more: { logarithmicDepthBuffer: true } });
const { renderer, scene, sun, dome } = s;
const HAZE = new THREE.Color('#f6cfb0');
scene.fog = new THREE.FogExp2(HAZE, 0.0016);
const SUN = v(0.42, 0.78, 0.5).normalize();
const sky = heaven(SUN, HAZE);
{
  const only = new THREE.Scene();
  only.add(sky);
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(only, 0, 0.1, 1e5).texture;
  scene.environmentIntensity = 0.6;
}
const sea = clouds(HOME);
scene.add(sky, canyon(new THREE.Color('#15124a')), sea);
const rock = bed(HOME);
scene.add(rock);
sun.color.set('#ffe2bb');
sun.intensity = 2.9;
dome.color.set('#c4d4ff');
dome.intensity = 0.75;
const middle = v();
const lights = [
  { light: sun, dir: SUN, wide: 0.06, centre: middle, reach: 9 },
  { light: dome, dir: v(-0.3, 1, 0.3), wide: 1.1, centre: middle, reach: 9 },
];

const ball = new THREE.Group();
const { back, front, prints } = glass();
const kitten = anyCat(1);
const pad = cushion();
kitten.holder.position.y = LIE - R;
const nest = new THREE.Group();
nest.add(pad, kitten.holder);
ball.add(back, nest, front, prints);
scene.add(ball);
const slabs = Array.from({ length: 8 }, (_, i) => {
  const o = slab(i);
  scene.add(o);
  return o;
});
// Crumbs that fall into the depth from every stone that arrives.
const crumbs = new THREE.InstancedMesh(
  new THREE.DodecahedronGeometry(0.035),
  new THREE.MeshStandardMaterial({ color: '#d9b083', roughness: 0.9 }),
  40,
);
crumbs.castShadow = true;
crumbs.frustumCulled = false;
scene.add(crumbs);

// ---- The giant: the same cat, sixteen times as big, with the same fine hair.
const giant = anyCat(2.6);
for (const o of giant.holder.children[0].children[1].children.slice(-2)) o.visible = false; // its usual tail
giant.holder.scale.setScalar(GIANT);
giant.holder.rotation.y = Math.PI / 2;
scene.add(giant.holder);
const tail = tailOf(
  Array.from({ length: 7 }, (_, i) => v(0, i * 3, 0)),
  (u) =>
    TAIL.thick *
    Math.sqrt(Math.max(1e-5, 1 - Math.max(0, 1 - ((1 - u) * 36) / 1.05) ** 2)) *
    (1 + 0.15 * (1 - u)),
  (u) =>
    ORANGE.clone()
      .lerp(STRIPE, clamp((Math.sin(u * 62) - 0.1) / 0.6) * 0.8)
      .lerp(WHITE, clamp((u - 0.89) / 0.015)),
  { long: 260, around: 40, hair: 0.17, dense: 24, layers: 18 },
);
scene.add(tail.skin);
const fetched = slab(3);
scene.add(fetched);

/** Shut lids lie flat in the fur, otherwise they look like balls that somebody has glued on. */
const flatter = (cat, k) => {
  cat.pose({ down: 1, lid: 1 });
  // Eyes and lids are the only parts of the head that a pose makes flat.
  const eyes = [];
  cat.neck.traverse((o) => {
    if (o.scale.z < 0.6 && Math.abs(o.scale.x - 1) < 1e-6) eyes.push(o);
  });
  if (eyes.length !== 4) throw new Error(`${eyes.length} eyes and lids`);
  const pose = cat.pose;
  cat.pose = (how) => {
    pose(how);
    for (const o of eyes) o.scale.z *= k;
  };
};
flatter(kitten, 0.88);
flatter(giant, 0.78);
const lay = (o, q) => {
  o.position.set(q.x, q.y, q.z);
  o.rotation.set(q.bank, q.yaw, q.pitch, 'YXZ');
};
function place(time) {
  const q = state(time);
  const { t } = q;
  q.stones.forEach((p, i) => {
    slabs[i].visible = !p.hidden;
    lay(slabs[i], p);
  });
  fetched.visible = Boolean(q.carried);
  if (q.carried) lay(fetched, q.carried);
  tail.skin.visible = Boolean(q.tail);
  if (q.tail) tail.lay(q.tail.map((p) => v(...p)));
  giant.holder.visible = rock.visible = q.giant;
  const beat = (t / SECONDS) * Math.PI * 2;
  giant.holder.position.set(HOME[0], HOME[1] + q.sinks, HOME[2]);
  giant.pose({ down: 1, lid: 1, low: 0.9, head: [0, 0.02, 0], breath: 0 });

  const c = q.shot;
  ball.position.set(...q.ball.at);
  ball.rotation.y = q.ball.yaw;
  prints.rotation.z = -q.roll;
  // She stays upright, whatever the ball does, and leans a little into the bends.
  nest.rotation.set(0.03 * Math.sin(t * 3.1) + q.lean, c.yaw, 0.045 * Math.sin(t * 2.3 + 1), 'XYZ');
  kitten.pose({ down: 1, lid: 1, low: 0.75, head: [0, 0.04, 0.09], breath: Math.sin(beat * 9) });
  const m = new THREE.Matrix4();
  let n = 0;
  const first = [...Array(END + 1).keys()]
    .filter((k) => t - due(k) < 1.6 && t > due(k))
    .slice(0, 5);
  for (let j = 0; j < 5; j++)
    for (let i = 0; i < 8; i++, n++) {
      const k = first[j];
      const p = k === undefined ? { x: 0, y: 0, z: 0 } : placeOf(k);
      const d = t - due(k ?? 0);
      const size = k === undefined ? 0 : (0.5 + 1.1 * hash(k, i)) * Math.min(1, d * 20);
      m.makeScale(size, size, size).setPosition(
        p.x + (hash(k, i + 9) - 0.2) * 0.8 + 0.5 * d || 0,
        p.y - STONE.thick - 0.06 - 4.9 * d * d,
        p.z + (i % 2 ? 1 : -1) * (STONE.wide / 2 - 0.1 + 0.9 * d * hash(k, i + 30)) || 0,
      );
      crumbs.setMatrixAt(n, m);
    }
  crumbs.instanceMatrix.needsUpdate = true;

  const [from, look] = [v(...c.from), v(...c.look)];
  for (const l of lights) l.reach = c.reach;
  // A cloud that is too near would hide everything.
  for (const o of sea.children)
    if (o.userData.veil) {
      o.material.opacity = 0.8 * q.veil * clamp((o.position.distanceTo(from) - 5) / 6);
      o.visible = o.material.opacity > 0.01;
    }
  middle.copy(look);
  return {
    from,
    look,
    focus: v(...q.ball.at)
      .lerp(look, clamp((c.reach - 14) / 4))
      .toArray(),
    open: c.open,
    fov: c.fov,
  };
}

/** The picture goes white like in a cloud, from the edges to the middle and back. */
function over(g, time) {
  const a = state(time).white;
  if (a <= 0) return;
  const f = g.createRadialGradient(540, 900, 0, 540, 900, 1250);
  f.addColorStop(0, `rgba(255,248,242,${clamp(a * 1.9 - 0.9)})`);
  f.addColorStop(1, `rgba(255,248,242,${clamp(a * 1.9)})`);
  g.fillStyle = f;
  g.fillRect(0, 0, 1080, 1920);
}

/** Air between the skins, through the whole film. */
window.measure = () => {
  const p = v();
  const out = {
    glassToKitten: 9,
    giantToBall: [9],
    tailToStone: [9],
    tailToBall: [9],
    tailToGiant: [9],
    tailToPath: [9],
    stoneToGiant: [9],
  };
  const least = (name, d, t) => {
    if (d < out[name][0]) out[name] = [Number(d.toFixed(3)), Number(t.toFixed(2))];
  };
  const shell = new THREE.Group();
  shell.add(front.clone());
  scene.add(shell);
  for (const t of [0.5, 5.4, 8, 15.5, 17.4, 21]) {
    place(t);
    ball.updateWorldMatrix(true, true);
    kitten.holder.traverseVisible((o) => {
      if (!o.isMesh || o.isInstancedMesh) return;
      const at = o.geometry.attributes.position;
      for (let i = 0; i < at.count; i++) {
        p.fromBufferAttribute(at, i).applyMatrix4(o.matrixWorld);
        out.glassToKitten = Math.min(out.glassToKitten, R - p.distanceTo(ball.position));
      }
    });
  }
  const few = { most: 1500 };
  // The root of the tail is inside the giant; what counts is the rest of it.
  const g = tail.skin.children[0].geometry.attributes.position;
  const free = (from) => {
    const list = [];
    for (let i = Math.floor(g.count * from); i < g.count; i += 3)
      list.push(v().fromBufferAttribute(g, i));
    return list;
  };
  for (let t = T.hint - 0.2; t < 4.3; t += 0.06) {
    place(t);
    if (!tail.skin.visible) continue;
    for (const o of slabs) least('tailToPath', apart(tail.skin, o, few), t);
    for (const q of free(0.2)) least('tailToBall', q.distanceTo(ball.position) - R, t);
  }
  for (let t = T.land; t < T.cloud; t += 0.1) {
    place(t);
    shell.position.copy(ball.position);
    least('giantToBall', apart(giant.holder, shell, { most: 2500 }), t);
    if (!fetched.visible) continue;
    least('tailToStone', apart(tail.skin, fetched, few), t);
    least('stoneToGiant', apart(fetched, giant.holder, few), t);
    for (const q of free(0.3)) least('tailToBall', q.distanceTo(ball.position) - R, t);
    const box = new THREE.Group();
    const some = new THREE.BufferGeometry().setFromPoints(free(0.32));
    box.add(new THREE.Mesh(some));
    least('tailToGiant', apart(box, giant.holder, few), t);
  }
  return out;
};
show({ studio: s, SECONDS, lights, place, over, near: 0.05, far: 1e5, samples: 16 });
