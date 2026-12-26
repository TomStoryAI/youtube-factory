// Film 002: four mindsets, one giant spider, one cave. LAZY never runs: he ropes himself to whoever tries hardest.
import * as THREE from 'three';
import {
  bump,
  clamp,
  keys,
  mat,
  mesh,
  mix,
  node,
  person,
  rand,
  smooth,
  TAU,
  Tube,
  whole,
} from './kit.js';
import { cocoon, SNOUT, spider } from './spider.js';
import { LOOP, radar, tag, world } from './world.js';

export const seconds = 24;
export const CUT = { side: 8.7, close: 13.9, cave: 17.0, crash: 20.1, inside: 21, again: 22.9 };
export const CAUGHT = { motivation: 6.3, obsession: 21.75 };
export const DOOR = { lazy: 20.95, discipline: 21.3 };
export const CRASH = 20.65;
const STOP = 20.95;
const ROCKS = [9.7, 11.0, 12.3];
const HOPS = [9.45, 10.75, 12.05];
const HOME = -6.6;
export const LANE = { left: -1.25, middle: 0, right: 1.2 };

const moving = (t) => (t < 22 ? 1 - smooth(STOP - 0.25, STOP + 0.1, t) : t < CUT.again ? 0 : 1);
const way = whole(seconds, (t) => 9.6 * moving(t), LOOP);
/** Metres to the cave, 99 at the start. */
export const left = (t) =>
  t >= CUT.again ? 99 : Math.round(99 * clamp(1 - way(t) / way(STOP + 0.1)));
const steps = (rate) => whole(seconds, (t) => rate * (t < STOP || t > CUT.again ? 1 : 0.35), TAU);
const stepOf = {
  lazy: steps(10),
  motivation: steps(21),
  discipline: steps(15),
  obsession: steps(19),
};

// Everyone has a lane of their own, so nobody runs through anybody else.
const START = {
  lazy: [0.42, -1.75],
  motivation: [-0.42, -0.3],
  discipline: [LANE.right, 0.75],
  obsession: [LANE.left, 1.0],
};
const PATH = {
  lazy: [
    [0, START.lazy],
    [1.05, [0.42, -1.95]],
    [1.75, [0.4, 0.1]],
    [4.9, [0.4, 0.8]],
    [6.2, [0.4, 0.1]],
    [7.4, [0.1, -2.3]],
    [7.95, [0, -2.45]],
    [8.7, [LANE.middle, -1.2]],
    [13.9, [LANE.middle, -1.2]],
    [15, [LANE.middle, -0.4]],
    [17, [LANE.middle, -0.3]],
    [20.6, [LANE.middle, -0.6]],
  ],
  motivation: [
    [0, START.motivation],
    [0.9, [-0.42, 0.4]],
    [2.4, [-0.4, 2.9]],
    [4.7, [-0.4, 2.9]],
    [6.25, [-0.42, -2.0]],
  ],
  discipline: [
    [0, START.discipline],
    [3, [LANE.right, 0.5]],
    [8.7, [LANE.right, 0.3]],
    [13.9, [LANE.right, 0.9]],
    [17, [LANE.right, 1.0]],
    [20.6, [LANE.right, 0.9]],
  ],
  obsession: [
    [0, START.obsession],
    [3, [LANE.left, 0.7]],
    [8.7, [LANE.left, 1.9]],
    [13.9, [LANE.left, 1.2]],
    [15.6, [LANE.left, 1.45]],
    [17, [LANE.left, 1.5]],
    [20.6, [LANE.left, 1.75]],
  ],
};
// Snaps of the jaws: time, sideways, height of the body. How far they get is set by whoever runs last.
const SNAPS = [
  [1.32, 0.3, 2.0],
  [8.2, 0, 2.0],
  [10.2, 0, 2.15],
  [11.6, 0, 2.15],
  [13.0, 0, 2.1],
  [15.0, 0, 2.2],
  [16.4, 0, 2.1],
  [18.6, 0, 2.2],
  [19.8, 0, 2.2],
];
const GAP = 0.75; // between the fangs and the middle of the last runner
const LOOK = {
  lazy: ['LAZY', '#ffa3d4'],
  motivation: ['MOTIVATION', '#ffd22e'],
  discipline: ['DISCIPLINE', '#5cc8ff'],
  obsession: ['OBSESSION', '#ff6a5c'],
};

export function film(scene, camera) {
  const land = world(scene);
  const sign = radar(scene, 'TO CAVE');
  const beast = spider(scene);
  const wrapped = {
    motivation: cocoon(scene, '#ff4f3a'),
    obsession: cocoon(scene, '#141018'),
  };
  const thread = Object.fromEntries(
    Object.keys(wrapped).map((k) => [k, new Tube(scene, 16, () => '#ffffff', 8)]),
  );
  const cast = {
    lazy: person(scene, {
      skin: '#f0b98d',
      top: '#f285c1',
      bottom: '#b85a9c',
      hair: '#5a3620',
      shoes: '#fff1d6',
      belly: 0.3,
      size: 1.05,
    }),
    motivation: person(scene, {
      skin: '#c98a5e',
      top: '#ffc91f',
      bottom: '#23303f',
      hair: '#3a2417',
      shoes: '#ffffff',
      band: '#ff4f3a',
      shorts: true,
      size: 1.08,
    }),
    discipline: person(scene, {
      skin: '#6f452c',
      top: '#1f8fe0',
      stripe: '#ffffff',
      bottom: '#16243c',
      hair: '#17110f',
      shoes: '#ffffff',
      size: 1.1,
    }),
    obsession: person(scene, {
      skin: '#f2c3a2',
      top: '#d92f2f',
      bottom: '#2a1518',
      hair: '#1c1012',
      shoes: '#ffe14a',
      band: '#141018',
      shorts: true,
      sleeves: false,
      size: 1.1,
    }),
  };
  const size = { lazy: 1.05, motivation: 1.08, discipline: 1.1, obsession: 1.1 };
  const tags = Object.fromEntries(Object.keys(cast).map((k) => [k, tag(scene, 1240)]));
  const headline = tag(scene, 1700);
  headline.set('WHO ESCAPES FIRST?', { fill: '#ffffff' });

  // The skateboard and the rope of LAZY.
  const board = node(scene);
  mesh(new THREE.BoxGeometry(0.42, 0.05, 1.25), '#25c9b0', board, [0, 0.16, 0.1]);
  for (const x of [-0.17, 0.17])
    for (const z of [-0.33, 0.53])
      mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.08, 18), '#fff1d6', board, [
        x,
        0.075,
        z,
      ]).rotation.z = Math.PI / 2;
  const rope = new Tube(scene, 40, (k) => (Math.floor(k * 26) % 2 ? '#ffffff' : '#ff8a3c'), 10);

  // Rocks on the road; the ones in front of OBSESSION break.
  const stone = (x, s, color) =>
    mesh(
      new THREE.IcosahedronGeometry(s, 1),
      mat(color, { flatShading: true }),
      scene,
      [x, s * 0.55, 0],
      [1.15, 1, 0.8],
    );
  const breaking = ROCKS.map(() => stone(LANE.left, 0.6, '#c9654a'));
  const low = HOPS.map(() => stone(LANE.right, 0.42, '#b0533f'));
  const chips = ROCKS.map((_, r) =>
    Array.from({ length: 16 }, (_, i) =>
      mesh(
        new THREE.IcosahedronGeometry(0.09 + 0.13 * rand(i + r * 20), 0),
        mat('#d9785a', { flatShading: true }),
        scene,
      ),
    ),
  );

  // The cave, seen from inside, and the pillar that does not break.
  const cave = node(scene);
  const dark = new THREE.MeshBasicMaterial({
    color: '#0d0912',
    fog: false,
    side: THREE.DoubleSide,
  });
  const wall = new THREE.Shape();
  wall.moveTo(-40, -2).lineTo(40, -2).lineTo(40, 40).lineTo(-40, 40).closePath();
  const hole = new THREE.Path();
  const rim = [
    [-1.9, 0],
    [-2.0, 1.4],
    [-1.65, 2.7],
    [-0.8, 3.7],
    [0.2, 3.95],
    [1.15, 3.55],
    [1.8, 2.5],
    [2.0, 1.2],
    [1.9, 0],
  ];
  hole.setFromPoints(rim.map((p) => new THREE.Vector2(...p)));
  wall.holes.push(hole);
  const face = new THREE.Mesh(new THREE.ShapeGeometry(wall), dark);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 24),
    new THREE.MeshStandardMaterial({ color: '#2b2030', roughness: 0.95 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0.03, 12);
  floor.receiveShadow = true;
  cave.add(face, floor);
  const pillar = mesh(
    new THREE.CylinderGeometry(0.42, 0.62, 5, 9),
    mat('#5b4a66', { flatShading: true }),
    cave,
    [LANE.left, 2.4, -0.75],
  );
  pillar.rotation.y = 0.4;

  // The same rock from outside, for the crash seen from the side.
  const cliff = mesh(
    new THREE.BoxGeometry(32.6, 40, 14, 9, 14, 4),
    mat('#6a5568', { flatShading: true }),
    scene,
  );
  cliff.castShadow = false;
  const spots = cliff.geometry.attributes.position;
  for (let i = 0; i < spots.count; i++) {
    const n = Math.round(spots.getY(i) * 7 + spots.getZ(i) * 3);
    if (spots.getX(i) > 16) spots.setX(i, spots.getX(i) - rand(n) * 0.8);
  }
  cliff.geometry.computeVertexNormals();

  // Night in the throat: the film starts again behind it.
  const night = new THREE.Mesh(
    new THREE.PlaneGeometry(4, 4),
    new THREE.MeshBasicMaterial({
      color: '#000000',
      transparent: true,
      depthTest: false,
      fog: false,
    }),
  );
  night.renderOrder = 50;
  scene.add(camera);
  camera.add(night);
  night.position.z = -0.5;

  const falls = [];
  let before = 0;
  for (let i = 1; i <= seconds * 240; i++) {
    const now = way(i / 240) / beast.stride;
    if (Math.floor(now * 2) !== Math.floor(before * 2))
      falls.push({ t: i / 240, s: Math.floor(now * 2) % 2 });
    before = now;
  }
  const since = (t, at) => (((t - at) % seconds) + seconds) % seconds;
  const doorAt = (t) => 1.4 + way(STOP + 0.1) - way(Math.min(t, STOP + 0.1));

  const at = (name, t) => {
    if (t >= CUT.again) return START[name];
    const door = doorAt(t);
    if (name === 'lazy' && t > 20.6)
      return keys(
        [
          [20.6, [LANE.middle, -0.6]],
          [20.75, [0.05, 0.3]],
          [DOOR.lazy, [0.05, door]],
          [21.5, [0, 4.9]],
          [22.9, [0, 5.5]],
        ],
        t,
      );
    if (name === 'discipline' && t > 20.6)
      return keys(
        [
          [20.6, [LANE.right, 0.9]],
          [DOOR.discipline, [1.15, door]],
          [21.9, [1.2, 3.7]],
          [22.9, [1.2, 3.9]],
        ],
        t,
      );
    if (name === 'obsession' && t > CRASH) return [LANE.left, door - 1.74];
    return keys(PATH[name], t);
  };

  const shots = {
    front: (t) => ({
      pos: keys(
        [
          [0, [0.25, 1.9, 7.9]],
          [1.4, [0.35, 1.8, 7.2]],
          [2.7, [1.3, 2.0, 9.6]],
          [4.6, [1.1, 1.8, 9.2]],
          [6.3, [-0.9, 1.7, 7.4]],
          [7.6, [1.0, 1.5, 5.6]],
          [8.7, [0.8, 1.7, 7.4]],
        ],
        t,
      ),
      aim: keys(
        [
          [0, [0, 3.0, -3]],
          [1.4, [0, 2.7, -3]],
          [2.7, [0, 2.9, -3]],
          [4.6, [0, 2.7, -3]],
          [6.3, [0, 2.6, -3]],
          [7.6, [0, 2.1, -3]],
          [8.7, [0, 2.7, -3]],
        ],
        t,
      ),
      fov: 52,
    }),
    side: (t) => ({
      pos: keys(
        [
          [8.7, [13, 2.4, -1.4]],
          [11.3, [12, 1.9, -1.3]],
          [13.9, [11.8, 1.7, -1.2]],
        ],
        t,
      ),
      aim: [0, 2.9, -1.4],
      fov: 58,
    }),
    close: (t) => ({
      pos: keys(
        [
          [13.9, [0, 1.2, 6.8]],
          [17, [0, 1.0, 5.5]],
        ],
        t,
      ),
      aim: [0, 2.55, -3],
      fov: 58,
    }),
    crash: () => ({ pos: [9.6, 2.1, 1.5], aim: [0, 2.2, 1.2], fov: 54 }),
    cave: (t) => ({
      pos: [0.15, mix(1.7, 1.4, smooth(17, 21, t)), doorAt(t) + 7.6],
      aim: [0, 1.85, doorAt(t) - 2],
      fov: keys(
        [
          [17, 9],
          [18.6, 16],
          [20.1, 40],
          [21.4, 52],
        ],
        t,
      ),
    }),
  };

  return function pose(t) {
    const shot =
      t < CUT.side || t >= CUT.again
        ? 'front'
        : t < CUT.close
          ? 'side'
          : t < CUT.cave
            ? 'close'
            : t >= CUT.crash && t < CUT.inside
              ? 'crash'
              : 'cave';
    const metres = way(t);
    land.scroll(metres);
    const ph = (metres / beast.stride) * TAU;
    const door = doorAt(t);
    cave.visible = shot === 'cave' || shot === 'crash';
    face.visible = shot === 'cave';
    cliff.visible = shot === 'crash';
    cliff.position.set(-13.7, 19, door + 7.1);
    cave.position.z = door;

    // ------------------------------------------------ the animal
    const again = t >= CUT.again;
    const run = moving(t);
    // The fangs never get further than just behind the last free runner.
    const free = Object.keys(cast).filter((k) => again || t < (CAUGHT[k] ?? 99));
    const last = Math.min(...free.map((k) => at(k, t)[1]));
    let reach = 0;
    let side = 0;
    let height = 3.45;
    let open = 0.25 + 0.12 * Math.sin(ph * 2) * run;
    for (const [when, x, y] of SNAPS) {
      const hit = bump(t, when, 0.42, 0.5);
      if (hit > reach) {
        reach = hit;
        side = x * hit;
        height = mix(3.45, y, hit);
      }
      open += 0.95 * bump(t, when - 0.06, 0.45, 0.09);
    }
    // Second 0 starts with the front legs up and the mouth open behind LAZY.
    const first = again ? smooth(CUT.again, seconds, t) : 1 - smooth(0, 0.75, t);
    open += 0.7 * first * (t < 0.8 || again ? 1 : 0);
    const spit =
      bump(t, CAUGHT.motivation - 0.12, 0.3, 0.3) + bump(t, CAUGHT.obsession - 0.12, 0.3, 0.3);
    open += spit * 0.7;
    // At the cave the body is too big for the door; the face fills it.
    const plug = again ? 0 : smooth(STOP + 0.1, 22.3, t);
    open += plug * 0.6;
    const rest = shot === 'side' ? -3.4 : -4.7;
    const limit = shot === 'cave' && t > STOP ? door - 1.75 : last - GAP;
    const fangs = Math.min(limit, mix(mix(rest, last - GAP, reach), door - 1.75, plug));
    const middle = fangs - SNOUT - HOME;
    height = mix(height, 1.95, plug);
    beast.root.position.set(0, 0, HOME);
    beast.pose(ph, clamp(run * 1.15), {
      at: [side, height + first * 0.45, middle],
      open: clamp(open, 0, 1.3),
      feet: middle * 0.6,
      look: 0.5 * Math.sin(t * 1.7) * (1 - reach),
      rear: Math.max(first * 0.75, 0.35 * reach),
      wall: door - 0.35 - HOME,
    });
    beast.root.updateMatrixWorld(true);
    const mouth = beast.mouth();

    // ------------------------------------------------ the runners
    const place = {};
    const ends = {};
    const sit = again ? 0 : smooth(0.95, 1.25, t);
    const asleep =
      t >= CUT.again ? 0 : smooth(2.4, 3.0, t) * (1 - smooth(6.4, 6.6, t)) + smooth(9.2, 9.8, t);
    for (const [name, one] of Object.entries(cast)) {
      const [x, z] = at(name, t);
      let y = 0;
      let turn = 0;
      let flat = 0;
      if (name === 'discipline')
        y = HOPS.reduce((s, h) => s + 0.85 * bump(t, h + 0.25, 0.27, 0.27), 0);
      if (name === 'lazy') {
        y = 0.16 * sit;
        // Out of the sling, over the threshold.
        y += again ? 0 : 1.1 * bump(t, 20.95, 0.28, 0.42);
        turn = again ? 0 : 0.14 * Math.sin(t * 3.1) * sit;
      }
      const caught = again ? 99 : (CAUGHT[name] ?? 99);
      if (name === 'obsession' && !again) flat = smooth(CRASH, CRASH + 0.07, t);
      one.root.scale.set(size[name], size[name], size[name] * (1 - 0.6 * flat));
      one.root.position.set(x, y, z);
      one.root.rotation.set(0, turn, 0);
      one.root.visible = t < caught;
      place[name] = { x, y, z, shown: t < caught };
      const wrap = wrapped[name];
      if (wrap) {
        // A thread shoots out, wraps the runner and pulls the parcel up beside the head.
        const pull = smooth(caught + 0.1, caught + 0.75, t);
        const beside = name === 'motivation' ? -1.75 : 1.75;
        const swing = 0.12 * Math.sin(t * 5);
        const px = mix(x, beast.body.position.x + beside + swing, pull);
        const py = mix(y + 0.85, 2.0, pull) + 0.9 * bump(pull, 0.45, 0.45, 0.45);
        const pz =
          mix(z, HOME + middle + 0.75, pull) +
          (name === 'obsession' ? 1.1 : 0) * bump(pull, 0.5, 0.5, 0.45);
        wrap.root.visible = t >= caught;
        wrap.root.position.set(px, py, pz);
        wrap.root.scale.setScalar(1 + 0.35 * bump(t, caught + 0.05, 0.05, 0.2));
        wrap.root.rotation.set(0, 0, swing);
        wrap.look(t);
        const shoots = !again && t > caught - 0.22;
        thread[name].mesh.visible = shoots;
        if (shoots) {
          const tip = mouth
            .clone()
            .lerp(new THREE.Vector3(px, py + 0.7 * pull, pz), smooth(caught - 0.22, caught, t));
          const from = mouth
            .clone()
            .lerp(
              new THREE.Vector3(beast.body.position.x + beside * 0.9, 4.0, HOME + middle + 0.6),
              pull,
            );
          thread[name].shape(
            [from, from.clone().lerp(tip, 0.5), tip],
            [
              [0.03, 0.03],
              [0.03, 0.03],
            ],
          );
        }
        ends[name] = new THREE.Vector3(px, py, pz + 0.38);
      }
      const p = stepOf[name](t);
      if (name === 'lazy')
        one.pose(p, 1 - sit, {
          lean: 0.02,
          stride: 0.6,
          sit,
          asleep,
          fear: 0.9 * bump(t, 7.3, 0.7, 0.8),
        });
      else if (name === 'motivation') {
        const empty = again ? 0 : smooth(4.4, 5.2, t);
        one.pose(p, 1 - 0.45 * empty, {
          lean: mix(0.3, 0.1, empty),
          stride: mix(1.25, 0.7, empty),
          bend: empty * 0.55,
          tired: empty,
          fear: 0.35 + 0.65 * smooth(5.4, 6, t) * (again ? 0 : 1),
          raise: again ? 0 : 0.8 * bump(t, 2.6, 0.5, 0.9),
        });
      } else if (name === 'discipline')
        one.pose(p, t > 21.8 && !again ? 0 : 1, { lean: 0.1, stride: 0.95 });
      else
        one.pose(p, 1 - flat, {
          lean: 0.42,
          stride: 1.15,
          fear: 0.6,
          raise: flat * 0.9,
        });
    }
    const you = place.lazy;
    board.visible = sit > 0.3;
    board.position.set(you.x, you.y - 0.16 * sit, you.z);
    board.rotation.y = cast.lazy.root.rotation.y;

    // The rope: from the hands of LAZY to the back of whoever pulls him.
    const hand = new THREE.Vector3(you.x, you.y + mix(1.0, 0.72, sit), you.z + 0.5);
    const back = (name) =>
      new THREE.Vector3(place[name].x, place[name].y + 1.05, place[name].z - 0.2);
    let end;
    if (t >= 0.55 && t < 7.55)
      end = hand
        .clone()
        .lerp(t < CAUGHT.motivation ? back('motivation') : ends.motivation, smooth(0.55, 0.95, t));
    else if (t >= 7.7 && t < 20.85) end = hand.clone().lerp(back('obsession'), smooth(7.7, 8.1, t));
    rope.mesh.visible = Boolean(end);
    if (end) {
      const throwing = bump(t, 0.78, 0.2, 0.2) + bump(t, 7.92, 0.2, 0.2);
      const middle = hand.clone().lerp(end, 0.5);
      middle.y += throwing * 0.9 - 0.12;
      rope.shape(
        [hand, middle, end],
        [
          [0.035, 0.035],
          [0.035, 0.035],
        ],
      );
    }

    // ------------------------------------------------ rocks
    ROCKS.forEach((when, i) => {
      const rock = breaking[i];
      const z0 = keys(PATH.obsession, when)[1] + 0.45;
      rock.position.z = z0 + way(when) - metres;
      rock.visible = shot === 'side' && t < when;
      chips[i].forEach((c, n) => {
        const age = t - when;
        c.visible = shot === 'side' && age > 0 && age < 1.1;
        if (!c.visible) return;
        c.position.set(
          LANE.left - 0.1 - rand(n + 3) * 3.2 * age,
          Math.max(0.05, 0.5 + (1.5 + 4 * rand(n + 8)) * age - 6.5 * age * age),
          z0 + (rand(n + 5) * 7 - 5) * age,
        );
        c.rotation.set(age * 9 + n, n, age * 7);
      });
      const small = low[i];
      small.position.z = keys(PATH.discipline, HOPS[i])[1] + way(HOPS[i] + 0.25) - metres;
      small.visible = shot === 'side' && small.position.z > -15;
    });

    // ------------------------------------------------ dust
    const puffs = [];
    falls.forEach(({ t: when, s }, i) => {
      const age = since(t, when);
      if (age > 0.6 || (shot === 'cave' && t > STOP)) return;
      beast.legs.forEach((leg, n) => {
        if (leg.phase * 2 !== s) return;
        puffs.push({
          x: leg.s * leg.x,
          y: 0,
          z: HOME + leg.z + middle * 0.6 + 0.6 - (metres >= way(when) ? metres - way(when) : 0),
          age: age / 0.6,
          size: 0.6,
          seed: i * 8 + n + 1,
          count: 4,
        });
      });
    });
    if (t > CRASH && t < CRASH + 0.7)
      puffs.push({
        x: LANE.left,
        y: 1,
        z: door - 1.5,
        age: (t - CRASH) / 0.7,
        size: 0.8,
        seed: 77,
        count: 16,
      });
    if (t > 1 && t < 6)
      for (let i = 0; i < 4; i++)
        puffs.push({
          x: place.motivation.x,
          y: 0,
          z: place.motivation.z - 0.4 - i * 0.5,
          age: (i + 1) / 5,
          size: 0.45 * (1 - smooth(4.4, 5, t)),
          seed: 200 + i,
          count: 5,
        });
    land.dust(puffs);

    // ------------------------------------------------ camera, sign, name tags
    const c = shots[shot](t >= CUT.again ? 0 : t);
    let shake = 0;
    for (const { t: when } of falls) {
      const age = since(t, when);
      if (age < 0.4) shake += 0.3 * Math.exp(-age * 13) * Math.sin(age * 58);
    }
    for (const when of [...SNAPS.map((s) => s[0]), ...ROCKS, CRASH, CAUGHT.obsession]) {
      const age = t - when;
      if (age > 0 && age < 0.5) shake += 1.6 * Math.exp(-age * 9) * Math.sin(age * 62);
    }
    camera.fov = c.fov;
    camera.position.set(...c.pos);
    camera.position.y += shake * 0.045;
    camera.lookAt(...c.aim);
    camera.rotateZ(shake * 0.006);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
    night.material.opacity =
      t < CUT.again ? smooth(22.55, 22.85, t) : 1 - smooth(CUT.again, 23.5, t);
    night.visible = night.material.opacity > 0.001;

    const asking = t < 2.5 || t >= CUT.again;
    headline.sprite.visible = asking;
    headline.sprite.position.set(0, 7.3, -6);
    headline.sprite.scale.set(6.8, (6.8 * 224) / 1700, 1);
    sign.root.visible = !asking && shot !== 'cave' && shot !== 'crash';
    const spot = {
      front: [0, mix(17, 10.6, smooth(2.5, 2.9, t)), -13.5, 0.95],
      side: [-7, 9.4, -1.0, 1.0],
      close: [0, 11.6, -14, 1.0],
      cave: [0, 40, 0, 1],
      crash: [0, 40, 0, 1],
    }[shot];
    sign.root.position.set(spot[0], spot[1], spot[2]);
    sign.root.scale.setScalar(spot[3]);
    sign.root.rotation.set(0, shot === 'side' ? Math.PI / 2 : 0, 0);
    sign.show(left(t), smooth(35, 20, left(t)));

    // Nearest first; a tag further back moves up until it is free, and none leaves the picture.
    const taken = [];
    const nearest = Object.entries(tags).sort((a, b) => place[b[0]].z - place[a[0]].z);
    for (const [name, one] of shot === 'side' || shot === 'crash'
      ? Object.entries(tags)
      : nearest) {
      const p = place[name];
      const won = t < CUT.again && t > (DOOR[name] ?? 99);
      const text = won ? `${name === 'lazy' ? '1' : '2'}  ${LOOK[name][0]}` : LOOK[name][0];
      one.set(text, {
        fill: won ? (name === 'lazy' ? '#7dff8a' : '#e8e4f2') : LOOK[name][1],
        charge: name === 'motivation' && t < CUT.again ? 1 - smooth(2.0, 4.8, t) : 1,
      });
      const high = {
        lazy: mix(2.75, 1.75, sit),
        motivation: 2.35,
        discipline: 2.3,
        obsession: 2.3,
      }[name];
      one.sprite.visible = p.shown && !(name === 'obsession' && t > CRASH && t < CUT.again);
      one.sprite.position.set(p.x, p.y + high, p.z);
      const far = camera.position.distanceTo(one.sprite.position);
      const grow =
        (shot === 'cave' ? 0.105 : 0.115) *
        far *
        Math.tan((camera.fov * Math.PI) / 360) *
        (won ? 1.25 + 0.4 * bump(t, DOOR[name] + 0.15, 0.12, 0.3) : 1);
      one.sprite.scale.set((grow * 1240) / 224, grow, 1);
      if (far < 1.5) one.sprite.visible = false;
      if (!one.sprite.visible) continue;
      const spotOn = one.sprite.position.clone().project(camera);
      const tall = Math.tan((camera.fov * Math.PI) / 360) * far;
      const halfWide = (grow * one.share()) / tall / camera.aspect;
      const high2 = (grow * 0.84) / tall;
      const x = clamp(spotOn.x, halfWide - 0.97, 0.97 - halfWide);
      let y = spotOn.y;
      for (const other of taken) {
        const across = halfWide + other.halfWide - Math.abs(x - other.x);
        const lift = other.y + (high2 + other.high2) / 2 - y;
        if (lift > 0) y += lift * smooth(-0.04, 0.06, across);
      }
      taken.push({ x, y, halfWide, high2 });
      one.sprite.position.set(x, y, spotOn.z).unproject(camera);
    }

    // Bodies as balls [x, y, z, radius] for the collision test.
    const solid = {};
    for (const [name, p] of Object.entries(place)) {
      if (!p.shown) continue;
      const seated = name === 'lazy' && sit > 0.5;
      const balls = seated
        ? [
            [0, 0.3, 0, 0.26],
            [0, 0.75, -0.2, 0.28],
            [0, 1.25, -0.4, 0.3],
            [0, 0.25, 0.65, 0.22],
          ]
        : [
            [0, 0.3, 0, 0.24],
            [0, 0.8, 0, 0.27],
            [0, 1.25, 0.05, 0.29],
            [0, 1.75, 0.1, 0.31],
          ];
      solid[name] = balls.map(([x, y, z, r]) => [p.x + x, p.y + y, p.z + z, r]);
    }
    for (const [name, w] of Object.entries(wrapped))
      if (w.root.visible)
        solid[`parcel-${name}`] = [-0.4, 0, 0.4].map((y) => [
          w.root.position.x,
          w.root.position.y + y,
          w.root.position.z,
          0.38,
        ]);
    solid.spider = [
      [side, beast.body.position.y, HOME + middle, 1.05],
      [side, beast.body.position.y - 0.75, fangs - 0.3, 0.3],
      ...beast.legs.flatMap(({ foot, s: way1 }) => [
        [foot.x, foot.y, HOME + foot.z, 0.08],
        [foot.x + way1 * 0.1, foot.y + 1.2, HOME + foot.z, 0.14],
      ]),
    ];
    breaking.forEach((r, i) => {
      if (r.visible) solid[`rock-${i}`] = [[...r.position.toArray(), 0.5]];
    });
    low.forEach((r, i) => {
      if (r.visible) solid[`stone-${i}`] = [[...r.position.toArray(), 0.38]];
    });
    if (cave.visible)
      solid.pillar = [0.4, 1, 1.6, 2.2].map((y) => [LANE.left, y, door - 0.75, 0.55]);
    return solid;
  };
}
