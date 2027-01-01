/** Film 043: the bridge that builds itself. */
import * as THREE from 'three';
import { anyCat } from '/bed/cats.js';
import { furry, ORANGE, STRIPE, WHITE } from '/domino/cat.js';
import { clamp, hash, show, studio, v } from '/kit/studio.js';
import { apart } from '/kit/touch.js';
import { groom, ROOT } from './groom.js';
import {
  due,
  END,
  GIANT,
  HINTS,
  HOME,
  LIE,
  placeOf,
  R,
  SECONDS,
  STONE,
  state,
  T,
  TAIL,
  THROW,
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
const slabs = Array.from({ length: 10 }, (_, i) => {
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
      .lerp(STRIPE, clamp((Math.sin(u * 62) + 0.05) / 0.4) * 0.95)
      .lerp(WHITE, clamp((u - 0.945) / 0.012)),
  { long: 260, around: 40, hair: 0.17, dense: 24, layers: 18, root: ROOT },
);
scene.add(tail.skin);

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
for (const cat of [kitten, giant]) {
  groom(cat.holder, null, []);
}
/** The eye is shut in all pictures: what one sees is its line in the fur, and no bare lid. */
for (const cat of [kitten, giant]) {
  const eyes = [];
  cat.neck.traverse((o) => {
    if (o.children.length === 2 && o.children[1].geometry?.type === 'TorusGeometry') eyes.push(o);
  });
  for (const shell of eyes) {
    shell.children[0].visible = false;
    for (const o of shell.parent.children)
      if (o !== shell && o.isMesh && o.position.distanceTo(shell.position) < 1e-6)
        o.visible = false;
  }
}
/** Three toes on every paw in front; without them the paws of the giant look like eggs. */
const pawsOf = (cat) =>
  cat.holder.children[0].children[1].children.filter((o) => o.position.z > 0.4);
for (const [cat, fine] of [
  [kitten, 1],
  [giant, 2.6],
])
  for (const paw of pawsOf(cat).slice(0, 2))
    for (const k of [-1, 0, 1]) {
      const egg = new THREE.SphereGeometry(1, 30, 22).scale(0.027, 0.034, 0.036);
      const toe = furry(egg, () => WHITE.clone(), {
        long: 0.02 / fine,
        dense: 330 * fine,
        layers: 12,
        root: 0.7,
      });
      toe.position.set(k * 0.037, -0.008, 0.062 - 0.012 * Math.abs(k));
      groom(toe, null, []);
      paw.add(toe);
    }
/** The giant's nose, the only smooth pink thing in her face. */
let nose = null;
giant.neck.traverse((o) => {
  if (o.material?.clearcoat > 0 && o.material.color.getHexString() === 'e8707a') nose = o;
});
const noseSize = nose.getWorldScale(v()).x;
nose.geometry.computeBoundingSphere();
const noseAt = nose.geometry.boundingSphere.center.clone();
const whiskers = nose.parent.children.filter((o) => o.geometry?.type === 'TubeGeometry');
if (whiskers.length !== 8) throw new Error(`${whiskers.length} whiskers`);
/** The paw that she stretches in her sleep. */
const stretched = kitten.holder.children[0].children[1].children[2];
const atRest = stretched.position.clone();
/** The stone that flies past the camera and hides the cut. */
const passing = slab(1);
scene.add(passing);
const [facing, axes] = [new THREE.Quaternion(), new THREE.Matrix4()];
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
  passing.visible = Boolean(q.thrown);
  if (q.thrown) {
    const [y, z] = [v(...q.thrown.f).negate(), v(...q.thrown.up)];
    facing.setFromRotationMatrix(axes.makeBasis(v().crossVectors(y, z), y, z));
    passing.quaternion.identity().slerp(facing, q.thrown.turn);
    passing.position.set(...q.thrown.at);
  }
  tail.skin.visible = Boolean(q.tail);
  if (q.tail) tail.lay(q.tail.map((p) => v(...p)));
  giant.holder.visible = rock.visible = q.giant;
  const beat = (t / SECONDS) * Math.PI * 2;
  giant.holder.position.set(HOME[0], HOME[1] + q.sinks, HOME[2]);
  giant.pose({ down: 1, lid: 1, low: 0.9, head: [0, 0.02, 0], breath: 0 });

  {
    const [forward, up, side, more] = q.twitch.nose;
    nose.scale.setScalar(1 + more);
    nose.position
      .set(-side / noseSize, up / noseSize, forward / noseSize)
      .addScaledVector(noseAt, -more);
    for (const [i, o] of whiskers.entries()) o.rotation.z = (i < 4 ? -1 : 1) * q.twitch.hairs;
  }

  const c = q.shot;
  ball.position.set(...q.ball.at);
  ball.rotation.y = q.ball.yaw;
  prints.rotation.z = -q.roll;
  const { paw, turn, tips } = q.dreams;
  // She stays upright, whatever the ball does, and leans a little into the bends.
  nest.rotation.set(
    0.03 * Math.sin(beat * 11) + q.lean,
    c.yaw,
    0.045 * Math.sin(beat * 8 + 1) - 0.17 * tips,
    'XYZ',
  );
  // She turns over in her sleep and stretches a paw, and never wakes up.
  kitten.holder.rotation.y = 0.3 * turn;
  kitten.pose({
    down: 1,
    lid: 1,
    low: 0.75,
    head: [0.22 * turn, 0.04 + 0.05 * paw, 0.09 - 0.26 * turn],
    breath: Math.sin(beat * 9),
  });
  stretched.position.copy(atRest).add(v(0.07 * paw, 0.14 * paw, 0.19 * paw));
  stretched.rotation.x = -0.5 * paw;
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
      o.material.opacity =
        0.85 *
        q.veil *
        (o.userData.thick ? q.thick : q.bare) *
        clamp((o.position.distanceTo(from) - 5) / 6);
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

/** All triangles of the giant near the way of the ball. */
const hide = () => {
  const list = [];
  giant.holder.updateWorldMatrix(true, true);
  giant.holder.traverseVisible((o) => {
    if (!o.isMesh || o.isInstancedMesh) return;
    const { index, attributes } = o.geometry;
    const at = attributes.position;
    const p = (i) =>
      v()
        .fromBufferAttribute(at, index ? index.getX(i) : i)
        .applyMatrix4(o.matrixWorld);
    for (let i = 0; i < (index ?? at).count; i += 3) {
      const t = new THREE.Triangle(p(i), p(i + 1), p(i + 2));
      const mid = t.getMidpoint(v());
      if (Math.abs(mid.z - HOME[2]) < 1.8 && mid.y > HOME[1] + 2) list.push([t, mid]);
    }
  });
  return list;
};
const near = v();
/** Air between a ball at p and her skin; below zero it sits in it. */
const gap = (skin, p) => {
  let least = 9;
  for (const [t, mid] of skin)
    if (mid.distanceTo(p) < least + R + 1)
      least = Math.min(least, t.closestPointToPoint(p, near).distanceTo(p) - R);
  return least;
};
/** The lowest way of the ball's middle over her, where it just touches her skin. */
window.surface = () => {
  place(T.land + 1.2);
  giant.holder.position.y = HOME[1];
  const skin = hide();
  return Array.from({ length: 54 }, (_, i) => {
    const p = v(HOME[0] + (-0.36 + 0.02 * i) * GIANT, HOME[1] + 15, HOME[2]);
    while (p.y > HOME[1] && gap(skin, p) > 0.1) p.y -= 0.05;
    while (p.y > HOME[1] && gap(skin, p) > 0) p.y -= 0.004;
    return Number(((p.y - HOME[1]) / GIANT).toFixed(4));
  });
};

/** Air between the skins, through the whole film. */
window.measure = () => {
  const p = v();
  const out = {
    surface: window.surface().join(),
    glassToKitten: 9,
    ballInFur: [9, 0, -9, 0],
    ballToNose: [9],
    stoneToBall: [9],
    stoneToStone: [9],
    lifted: 0,
    stoneToGround: [9],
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
  for (const t of [0.1, 0.5, 2, 3.6, 3.9, 4.3, 4.8, 9, 14, 15.5, 19.8]) {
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
  // While she rolls over the giant: the deepest and the highest moment, and the same once more with a ball that is held up a little.
  {
    place(T.land + 1.2);
    giant.holder.position.y = HOME[1];
    const skin = hide();
    const q = v();
    for (let t = T.land + 1.1; t < T.boop; t += 0.04) {
      place(t);
      q.copy(ball.position);
      q.y -= state(t).sinks;
      const d = Number(gap(skin, q).toFixed(3));
      if (d < out.ballInFur[0]) out.ballInFur.splice(0, 2, d, Number(t.toFixed(2)));
      if (d > out.ballInFur[2]) out.ballInFur.splice(2, 2, d, Number(t.toFixed(2)));
      q.y += 0.3;
      out.lifted = Math.max(out.lifted, Number(gap(skin, q).toFixed(3)));
    }
  }
  // The root of the tail is inside the giant; what counts is the rest of it.
  const g = tail.skin.children[0].geometry.attributes.position;
  const free = (from) => {
    const list = [];
    for (let i = Math.floor(g.count * from); i < g.count; i += 3)
      list.push(v().fromBufferAttribute(g, i));
    return list;
  };
  for (const { n, comes, goes } of HINTS)
    for (let t = due(n) + comes + 0.01; t < due(n) + goes; t += 0.05) {
      place(t);
      for (const o of slabs) if (o.visible) least('tailToPath', apart(tail.skin, o, few), t);
      for (const q of free(0.2)) least('tailToBall', q.distanceTo(ball.position) - R, t);
    }
  // Her nose, point by point, while the ball is on it and above it.
  const pink = nose.geometry.attributes.position;
  for (let t = T.boop - 0.2; t < T.save; t += 1 / 60) {
    place(t);
    nose.updateWorldMatrix(true, false);
    for (let i = 0; i < pink.count; i++)
      least(
        'ballToNose',
        p.fromBufferAttribute(pink, i).applyMatrix4(nose.matrixWorld).distanceTo(ball.position) - R,
        t,
      );
  }
  // The stone that she throws: it may touch neither the ball nor the path.
  const points = passing.children[0]?.geometry ?? passing.geometry;
  for (let t = THROW; t < T.cut; t += 1 / 60) {
    place(t);
    passing.updateWorldMatrix(true, true);
    const at = points.attributes.position;
    for (let i = 0; i < at.count; i += 2)
      least(
        'stoneToBall',
        p.fromBufferAttribute(at, i).applyMatrix4(passing.matrixWorld).distanceTo(ball.position) -
          R,
        t,
      );
    for (const o of slabs) if (o.visible) least('stoneToStone', apart(passing, o, few), t);
  }
  for (let t = T.land; t < T.cut; t += 0.1) {
    place(t);
    for (const o of [...slabs, passing]) {
      if (!o.visible) continue;
      least('tailToStone', apart(tail.skin, o, few), t);
      least('stoneToGround', o.position.y - STONE.thick - HOME[1], t);
      least('stoneToGiant', apart(o, giant.holder, few), t);
    }
    for (const q of free(0.3)) least('tailToBall', q.distanceTo(ball.position) - R, t);
    const box = new THREE.Group();
    const some = new THREE.BufferGeometry().setFromPoints(free(0.32));
    box.add(new THREE.Mesh(some));
    least('tailToGiant', apart(box, giant.holder, few), t);
  }
  return out;
};
show({ studio: s, SECONDS, lights, place, near: 0.05, far: 1e5, samples: 16 });
