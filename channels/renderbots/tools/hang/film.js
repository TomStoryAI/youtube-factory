/** Film 042: a giant cat hangs by the tail of a tiny kitten that sleeps on the moon. */
import * as THREE from 'three';
import { anyCat } from '/bed/cats.js';
import { ORANGE, STRIPE } from '/domino/cat.js';
import { makeCity } from '/domino/city.js';
import { makeGround } from '/domino/ground.js';
import { groom } from '/kit/groom.js';
import { clamp, hash, show, smooth, studio, v } from '/kit/studio.js';
import { COATS } from '/nap/cat.js';
import { hanger, tailOf } from './cat.js';
import { dust, liberty, pigeon } from './liberty.js';
import {
  BASE,
  DEEP,
  GRAND,
  inside,
  LOST,
  line,
  onMoon,
  SECONDS,
  STAND,
  state,
  T,
  TINY,
  thick,
  WOOL,
} from './model.mjs';
import { flutterer, heaven, moon, woolball } from './things.js';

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
// The kit's shadows begin a little way off; under a chin and a foot that shows as a bright line.
for (const light of [sun, dome]) {
  light.shadow.bias = -0.00004;
  light.shadow.normalBias = 0.005;
}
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
  // Room for the lady and for her fall, and a free view from the front.
  if (side > -45 - r && side < 145 + r && ahead > 8 - r && ahead < 95 + r) return false;
  return !(ahead > 0 && side > -50 - r - ahead * 0.35 && side < 135 + r + ahead * 0.35 && h > 9);
});
city.scale.setScalar(METRE);
city.position.x = -HOME * METRE;
world.add(city);
const stage = new THREE.Group();
stage.rotation.y = -Math.PI / 2;
world.add(stage);

// ---- The giant.
const giant = hanger(COATS[0], { fine: 1.6 });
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
{
  // The same clean lids and bright hair for the small one.
  const face = kitten.neck.children[0];
  const shells = face.children.filter(
    (o) => o.isGroup && o.children[1]?.geometry?.type === 'TorusGeometry',
  );
  groom(
    kitten.holder,
    face.children[0],
    shells.map((o) => o.position),
  );
}
const RUMP = [
  [0.26, 0.12, -0.3],
  [0.47, 0.09, -0.06],
  [0.5, 0.09, 0.28],
];
const rope = tailOf(
  Array.from({ length: 8 }, (_, i) => v(0, -i * TINY * 0.3, 0)),
  (u) => 0.056 * TINY * Math.sqrt(Math.min(1, (1.0001 - u) * 30)),
  (u) => ORANGE.clone().lerp(STRIPE, clamp((Math.sin(u * 52) - 0.1) / 0.6) * 0.8),
  { long: 150, around: 20, hair: 0.022 * TINY, dense: 210 / TINY, layers: 18, root: 0.7 },
);
stage.add(rope.skin);
const butterfly = flutterer();
butterfly.all.scale.setScalar(1.7 * TINY);
stage.add(butterfly.all);

// ---- The famous lady beside her, the dust of both landings, and who comes last.
const lady = liberty();
lady.all.position.set(BASE.x, 0, BASE.z);
lady.all.scale.setScalar(GRAND);
stage.add(lady.all);
const ball = woolball();
ball.scale.setScalar(WOOL * TINY);
stage.add(ball);
const clouds = dust([
  ...Array.from({ length: 18 }, (_, i) => {
    const a = (i / 18) * Math.PI * 2;
    return {
      at: LOST.at,
      from: LOST.lands,
      size: 0.17 + 0.09 * hash(i, 8),
      way: [0.3 * Math.cos(a), 0.05 + 0.08 * hash(i, 6), 0.3 * Math.sin(a)],
    };
  }),
  ...Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2;
    return {
      at: [0.115 * (i % 2 ? 1 : -1) + 0.07 * Math.cos(a), 0, 0.16 + 0.1 * Math.sin(a)],
      from: T.land + 0.02 * (i % 3),
      size: 0.13 + 0.07 * hash(i),
      way: [0.26 * Math.cos(a), 0.05, 0.2 * Math.sin(a)],
    };
  }),
  ...Array.from({ length: 34 }, (_, i) => {
    const side = i % 2 ? 1 : -1;
    return {
      at: [0.86 - 1.1 * hash(i, 7), 0, BASE.z + side * 0.07],
      from: T.thump - 0.03 + 0.05 * hash(i, 9),
      size: 0.17 + 0.13 * hash(i),
      // Gone when the pigeon comes.
      long: 1.05,
      way: [0.3 * (hash(i, 2) - 0.6), 0.07 + 0.12 * hash(i, 4), side * (0.1 + 0.24 * hash(i, 5))],
    };
  }),
  // The small one under the end of her base, when the pigeon sits down.
  ...Array.from({ length: 9 }, (_, i) => ({
    at: [0.93 + 0.03 * hash(i, 3), BASE.y, BASE.z + 0.17],
    from: T.bird + 0.01 * (i % 3),
    size: 0.11 + 0.06 * hash(i, 1),
    way: [0.2 * (i / 8 - 0.4), 0.03 + 0.06 * hash(i, 4), 0.07],
    long: 0.7,
  })),
]);
stage.add(clouds.all);
const bird = pigeon();
bird.all.scale.setScalar(0.17);
stage.add(bird.all);
/** Darker where a foot stands on the street. */
const contact = [-1, 1].map((k) => {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(32, 32, 6, 32, 32, 32);
  r.addColorStop(0, 'rgba(24,18,34,.85)');
  r.addColorStop(0.55, 'rgba(24,18,34,.5)');
  r.addColorStop(1, 'rgba(24,18,34,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  const o = new THREE.Mesh(
    new THREE.PlaneGeometry(0.16, 0.25).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(c),
      transparent: true,
      depthWrite: false,
    }),
  );
  o.position.set(k * 0.115, 0.0015, 0.16);
  stage.add(o);
  return o;
});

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
  kitten.holder.position.copy(k(0, 0.005, 0));
  kitten.holder.rotation.z = slope + m.tilt;
  kitten.pose(q.kitten);
  // Its tail: round its side, over the front edge of the moon, straight down into her paws.
  hold.position.set(q.grip[0], q.grip[1], q.grip[2]);
  hold.rotation.set(0, 0, q.swing);
  const u = q.over;
  const [lx, ly] = line(u);
  const r = thick(u);
  const edge = (up, out) => v(...onMoon(m, [lx, ly + up * r, DEEP * r * out + 0.07]));
  // Its length never changes: what slips out below comes up here.
  const down = (u) => v(...q.lip).lerp(hold.localToWorldish(v(0, q.end, 0)), u);
  rope.lay([
    ...RUMP.map((p) => k(...p)),
    edge(0.72, 0.74),
    edge(0.1, 1.02),
    v(...q.lip),
    down(0.5),
    down(1),
  ]);
  giant.pose(q.giant);
  ball.position.set(...q.wool.at);
  ball.rotation.set(q.wool.turn * 0.4, 0, q.wool.turn);
  lady.pose(q.lady);
  clouds.pose(t);
  for (const o of contact) o.material.opacity = clamp(1 - Math.max(0, q.grip[1] - STAND) / 0.12);
  contact[0].material.opacity *= 1 - 0.8 * (q.giant.stance.lift ?? 0);
  landing(t);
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
/**
 * The pigeon lives in the lady's crown. The giant's landing scares it away; when it comes back its crown lies on the street, so it
 * sits down on the end of the base, and that little weight is enough to put the lady on her feet.
 */
function landing(t) {
  const flees = clamp((t - T.land - 0.06) / 0.9);
  const comes = clamp((t - T.bird + 0.8) / 0.8);
  const leaps = clamp((t - T.over + 0.45) / (T.crown - T.over + 0.45));
  bird.all.visible = flees < 1 || comes > 0;
  if (!bird.all.visible) return;
  stage.updateMatrixWorld(true);
  const seat = (o) => stage.worldToLocal(o.getWorldPosition(v()));
  const at = bird.all.position;
  let turns = 1.2;
  if (flees < 1) at.copy(seat(lady.crown)).add(v(1.5 * flees ** 1.5, 0.9 * flees, 0.5 * flees));
  else if (leaps > 0) {
    at.copy(seat(lady.end)).lerp(seat(lady.crown), smooth(0, 1, leaps));
    // Up on her outer side, and down from above.
    at.y += 0.5 * Math.sin(Math.PI * leaps ** 0.8);
    at.x += 0.15 * Math.sin(Math.PI * leaps ** 0.9);
    // Past the tips of her crown.
    at.x += 0.09 * Math.sin(Math.PI * clamp((leaps - 0.2) / 0.36)) ** 2;
    turns = 3 - 1.8 * smooth(0.2, 1, leaps);
  } else {
    const far = (1 - comes) ** 1.3;
    at.copy(seat(lady.end)).add(v(0.5 * far, 1.0 * far, 0.35 * far));
    turns = 3;
  }
  bird.all.rotation.y = -turns;
  const sits = t - (leaps > 0 ? T.crown : T.bird);
  bird.pose({
    flies: (flees > 0 && flees < 1) || (flees === 1 && comes < 1) || (leaps > 0 && leaps < 1),
    flap: Math.sin(t * 34) * 0.9,
    look: leaps === 1 ? 0.6 * clamp((sits - 0.3) * 9) - 1.1 * clamp((sits - 0.9) * 9) : 0,
    nod: sits > 0 ? -0.3 * Math.exp(-sits * 6) : 0,
  });
}
/** How high the middle of the butterfly is over what it sits on. */
const SEAT = v(0, 0.13, 0.02);
/** How often the giant is inside a house, and how low she reaches over the street, ten times a second. */
window.measure = () => {
  const p = v();
  const m = new THREE.Matrix4();
  const houses = [];
  city.updateWorldMatrix(true, true);
  const out = { inside: 0, at: null, lowest: [], gaps: [] };
  /** Points on the skin of something, in the measure of the stage. */
  const points = (o, n) => {
    const list = [];
    const into = stage.matrixWorld.clone().invert();
    o.traverseVisible((m_) => {
      if (!m_.isMesh || m_.isInstancedMesh) return;
      const at = m_.geometry.attributes.position;
      for (let i = 0; i < at.count; i += Math.max(1, Math.floor(at.count / n)))
        list.push(v().fromBufferAttribute(at, i).applyMatrix4(m_.matrixWorld).applyMatrix4(into));
    });
    return list;
  };
  const least = (a, b) => Math.min(...a.map((p_) => Math.min(...b.map((q_) => p_.distanceTo(q_)))));
  for (let t = 0; t < LOST.lands; t += 0.04) {
    place(t);
    scene.updateMatrixWorld(true);
    const near = least(
      [ball.getWorldPosition(v())].map((p_) => stage.worldToLocal(p_)),
      points(giant.all, 500),
    );
    out.gaps.push(`${t.toFixed(2)} wool ${(near - WOOL * TINY).toFixed(3)}`);
  }
  for (let t = T.land; t < T.stands; t += 0.1) {
    place(t);
    scene.updateMatrixWorld(true);
    const she = points(lady.falls, 60);
    const stop = giant.arms[1].paw;
    const paw = points(stop, 90);
    stop.visible = giant.arms[1].skins[1].visible = false;
    const rest = points(giant.all, 90);
    stop.visible = giant.arms[1].skins[1].visible = true;
    const arm_ = points(giant.arms[1].skins[1], 600);
    out.gaps.push(
      `${t.toFixed(1)} body ${least(she, rest).toFixed(3)} arm ${least(she, arm_).toFixed(3)} paw ${least(she, paw).toFixed(3)} low ${Math.min(...she.map((p_) => p_.y)).toFixed(3)}`,
    );
  }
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
