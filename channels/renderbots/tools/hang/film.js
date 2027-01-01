/** Film 042: a giant cat hangs by the tail of a tiny kitten that sleeps on the moon. */
import * as THREE from 'three';
import { anyCat } from '/bed/cats.js';
import { ORANGE, STRIPE } from '/domino/cat.js';
import { makeCity } from '/domino/city.js';
import { makeGround } from '/domino/ground.js';
import { clamp, show, studio, v } from '/kit/studio.js';
import { COATS } from '/nap/cat.js';
import { hanger, tailOf } from './cat.js';
import { DEEP, inside, line, onMoon, SECONDS, state, TINY, thick } from './model.mjs';
import { flutterer, heaven, moon } from './things.js';

const s = studio({ fine: 2, more: { logarithmicDepthBuffer: true } });
const { renderer, scene, sun, dome } = s;
/** Everything is told as if the camera looked along -z; the town has its towers along +x, so the whole stage is turned. */
const turn = ([x, y, z]) => v(-z, y, x);
const HAZE = new THREE.Color('#f3cdb2');
scene.fog = new THREE.FogExp2(HAZE, 0.002);
const SUN = turn([-0.5, 0.66, 0.72]).normalize();
const sky = heaven(SUN, HAZE);
{
  const only = new THREE.Scene();
  only.add(sky);
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(only, 0, 0.1, 1e5).texture;
  scene.environmentIntensity = 0.6;
}
scene.add(sky);
sun.color.set('#ffe0b6');
sun.intensity = 3;
dome.color.set('#bcd2ff');
dome.intensity = 1.1;
const middle = v();
const lights = [
  { light: sun, dir: SUN, wide: 0.06, centre: middle, reach: 9 },
  { light: dome, dir: turn([0.3, 1, 0.4]), wide: 1.1, centre: middle, reach: 9 },
];

// ---- The town. One unit of the world is the giant: a hundred metres.
const METRE = 0.01;
const HOME = 330;
const size = { value: 1 };
const ground = makeGround(size, { shift: HOME, lane: '.001' });
scene.add(ground);
const world = new THREE.Group();
scene.add(world);
const city = makeCity((x, z, r, h) => {
  const [side, ahead] = [z, HOME - x];
  if (Math.hypot(side, ahead) < 62 + r) return false;
  return !(ahead > 0 && Math.abs(side) < 45 + r + ahead * 0.35 && h > 9);
});
city.scale.setScalar(METRE);
city.position.x = -HOME * METRE;
world.add(city);
const stage = new THREE.Group();
stage.rotation.y = -Math.PI / 2;
world.add(stage);

// ---- The giant.
const giant = hanger(COATS[0], { fine: 2.6, grip: 0.0535 });
const hold = new THREE.Group();
hold.add(giant.all);
stage.add(hold);

// ---- The moon and the sleeper.
const sickle = moon();
sickle.scale.setScalar(TINY);
stage.add(sickle);
const kitten = anyCat(1);
for (const o of kitten.holder.children[0].children[1].children.slice(-2)) o.visible = false; // its usual tail
kitten.holder.scale.setScalar(TINY);
stage.add(kitten.holder);
const RUMP = [
  [0.26, 0.12, -0.3],
  [0.47, 0.09, -0.06],
  [0.5, 0.09, 0.28],
];
const rope = tailOf(
  Array.from({ length: 8 }, (_, i) => v(0, -i * TINY * 0.3, 0)),
  (u) => 0.056 * TINY * Math.sqrt(Math.min(1, (1.0001 - u) * 30)),
  (u) => ORANGE.clone().lerp(STRIPE, clamp((Math.sin(u * 52) - 0.1) / 0.6) * 0.8),
  { long: 150, around: 20, hair: 0.022 * TINY, dense: 210 / TINY, layers: 18 },
);
stage.add(rope.skin);
const butterfly = flutterer();
butterfly.all.scale.setScalar(1.7 * TINY);
stage.add(butterfly.all);

function place(t) {
  const q = state(t);
  const m = q.moon;
  sickle.position.set(m.x, m.y, 0);
  sickle.rotation.z = m.tilt;
  const [ix, iy, slope] = inside(q.slide);
  const k = (x, y, z) => {
    const [c, d] = [Math.cos(slope), Math.sin(slope)];
    return v(...onMoon(m, [ix + x * c - y * d, iy + x * d + y * c, z]));
  };
  kitten.holder.position.copy(k(0, 0.035, 0));
  kitten.holder.rotation.z = slope + m.tilt;
  kitten.pose(q.kitten);
  // Its tail: round its side, over the front edge of the moon, straight down into her paws.
  hold.position.set(q.grip[0], q.grip[1], q.grip[2]);
  hold.rotation.set(0, 0, q.swing);
  const u = q.over;
  const [lx, ly] = line(u);
  const r = thick(u);
  const edge = (up, out) => v(...onMoon(m, [lx, ly + up * r, DEEP * r * out + 0.07]));
  const down = (y) => hold.localToWorldish(v(0, y, 0));
  rope.lay([
    ...RUMP.map((p) => k(...p)),
    edge(0.72, 0.74),
    edge(0.1, 1.02),
    v(...q.lip),
    down(0.05),
    down(q.end),
  ]);
  giant.pose(q.giant);
  // The butterfly sits on the horn of the moon.
  butterfly.all.visible = Boolean(q.butterfly);
  if (q.butterfly) {
    butterfly.all.position.set(...q.horn).add(
      v(...q.butterfly.at)
        .add(SEAT)
        .multiplyScalar(TINY),
    );
    butterfly.pose(q.butterfly);
  }

  const c = q.shot;
  world.scale.setScalar(1 / c.S);
  size.value = c.S / METRE;
  scene.fog.density = 0.035 * c.S;
  const from = turn(c.from).divideScalar(c.S);
  const look = turn(c.look).divideScalar(c.S);
  ground.position.set(0, 0, 0);
  middle.copy(look).lerp(from, 0.1);
  return {
    from,
    look,
    focus: turn(c.focus ?? c.look)
      .divideScalar(c.S)
      .toArray(),
    open: c.open,
    fov: c.fov,
  };
}
/** How high the middle of the butterfly is over what it sits on. */
const SEAT = v(0, 0.13, 0.02);
/** How often the giant is inside a house, and how low she reaches over the street, ten times a second. */
window.measure = () => {
  const p = v();
  const m = new THREE.Matrix4();
  const houses = [];
  city.updateWorldMatrix(true, true);
  const out = { inside: 0, at: null, lowest: [] };
  for (let t = 0; t < SECONDS; t += 0.1) {
    place(t);
    scene.updateMatrixWorld(true);
    houses.length = 0;
    const blocks = city.children[0];
    const back = [];
    for (let i = 0; i < blocks.count; i++) {
      blocks.getMatrixAt(i, m);
      m.premultiply(city.matrix);
      p.setFromMatrixPosition(m);
      if (Math.hypot(p.x, p.z) < 2.5) back.push(m.clone().invert());
    }
    let low = 9;
    const into = world.matrixWorld.clone().invert();
    giant.all.traverseVisible((o) => {
      if (!o.isMesh || o.isInstancedMesh) return;
      const at = o.geometry.attributes.position;
      for (let i = 0; i < at.count; i += Math.ceil(at.count / 160)) {
        p.fromBufferAttribute(at, i).applyMatrix4(o.matrixWorld).applyMatrix4(into);
        low = Math.min(low, p.y);
        for (const b of back) {
          const q = p.clone().applyMatrix4(b);
          if (Math.abs(q.x) < 0.5 && Math.abs(q.z) < 0.5 && q.y < 1) {
            out.inside++;
            out.at ??= [t, ...p.toArray()];
          }
        }
      }
    });
    out.lowest.push(Number(low.toFixed(3)));
  }
  return { ...out, lowest: out.lowest.join(' ') };
};
/** From the giant's own measure into that of the stage. */
hold.localToWorldish = (p) => p.applyEuler(hold.rotation).add(hold.position);

show({ studio: s, SECONDS, lights, place, near: 0.02, far: 1e5, samples: 16 });
