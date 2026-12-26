// Film 001: a Tyrannosaurus chases seven runners. Top speed of the animal: 11 mph (about 5 m/s, Sellers et al. 2017).
import * as THREE from 'three';
import {
  bump,
  cheetah,
  chicken,
  clamp,
  keys,
  mesh,
  mix,
  person,
  rand,
  rex,
  smooth,
  sportsCar,
  TAU,
  whole,
} from './kit.js';
import { LOOP, radar, tag, world } from './world.js';

export const seconds = 22;
const CUT = { side: 8.6, wait: 13.9, rest: 16.4 };
const EAT = { grandma: 0.85, jogger: 3.1, chicken: 5.0 };
const BURP = 18.3;
const WAKE = 20.3;

/** What the radar shows. */
export const speed = (t) =>
  keys(
    [
      [0, 3],
      [0.7, 4],
      [2.4, 7],
      [3.0, 8],
      [4.6, 9.6],
      [6.4, 11],
      [12.6, 11],
      [14.6, 3],
      [15.4, 0],
      [20.6, 0],
      [21.5, 3],
      [22, 3],
    ],
    t,
  );

// The way travelled, scaled so that the road and the steps fit together where the film starts again.
const ground = (t) => (t < 15 ? 1 - smooth(13.4, 15.2, t) : smooth(20.8, 21.7, t));
const way = whole(seconds, (t) => (2.8 + speed(t) * 0.6) * ground(t), LOOP);
const runs = (t) => (t < 16 ? 1 : smooth(20.7, 21.3, t));
const steps = (rate) => whole(seconds, (t) => rate * runs(t), TAU);
const stepOf = {
  grandma: steps(15),
  jogger: steps(14),
  chicken: steps(24),
  you: steps(16),
  sprinter: steps(21),
  cheetah: steps(15),
};

export function film(scene, camera) {
  const land = world(scene);
  const sign = radar(scene);
  const beast = rex(scene);
  const cast = {
    grandma: person(scene, {
      skin: '#f2c3a2',
      top: '#b48be0',
      bottom: '#6e4aa0',
      hair: '#eceaf2',
      shoes: '#ff7fa8',
      style: 'bun',
      glasses: true,
      dress: true,
      walker: true,
      size: 0.92,
      belly: 0.12,
    }),
    jogger: person(scene, {
      skin: '#c98a5e',
      top: '#36b6e8',
      bottom: '#23303f',
      hair: '#3a2417',
      shoes: '#ffffff',
      band: '#ffffff',
      shorts: true,
      belly: 0.42,
      size: 1.02,
    }),
    chicken: chicken(scene),
    you: person(scene, {
      skin: '#f0b98d',
      top: '#ffd22e',
      bottom: '#2c4a7c',
      hair: '#5a3620',
      shoes: '#ff4f3a',
      style: 'short',
      size: 1.05,
    }),
    sprinter: person(scene, {
      skin: '#6f452c',
      top: '#1fae5a',
      stripe: '#ffe14a',
      bottom: '#14161f',
      hair: '#17110f',
      shoes: '#ffe14a',
      shorts: true,
      sleeves: false,
      size: 1.14,
    }),
    cheetah: cheetah(scene),
    car: sportsCar(scene),
  };
  const label = {
    grandma: ['3'],
    jogger: ['7'],
    chicken: ['9'],
    you: ['YOU ?', '#ffd22e'],
    sprinter: ['27'],
    cheetah: ['58'],
    car: ['200'],
  };
  const tags = Object.fromEntries(Object.keys(cast).map((k) => [k, tag(scene)]));

  // Feathers for the chicken, slime for the burp.
  const feathers = Array.from({ length: 26 }, () =>
    mesh(new THREE.SphereGeometry(1, 10, 8), '#fff7ea', scene, [0, -9, 0], [0.06, 0.02, 0.15]),
  );
  const slime = Array.from({ length: 22 }, () =>
    mesh(
      new THREE.SphereGeometry(1, 14, 10),
      new THREE.MeshStandardMaterial({ color: '#a8e05a', roughness: 0.12 }),
      scene,
      [0, -9, 0],
    ),
  );
  const stars = Array.from({ length: 5 }, () =>
    mesh(
      new THREE.OctahedronGeometry(0.13),
      new THREE.MeshStandardMaterial({
        color: '#ffe14a',
        emissive: '#ffc400',
        emissiveIntensity: 1,
      }),
      scene,
      [0, -9, 0],
    ),
  );

  // Moments when a foot of the animal comes down, for dust and shaking.
  const HOME = -8.2;
  const falls = [];
  let before = way(0) / beast.stride;
  for (let i = 1; i <= seconds * 240; i++) {
    const now = way(i / 240) / beast.stride;
    if (Math.floor(now * 2) !== Math.floor(before * 2))
      falls.push({ t: i / 240, s: Math.floor(now * 2) % 2 ? -1 : 1 });
    before = now;
  }
  const since = (t, at) => (((t - at) % seconds) + seconds) % seconds;

  // Places: [time, [x, z]]; the place at the end is the place at the start.
  const START = {
    grandma: [-0.05, -0.9],
    jogger: [-1.05, 0.5],
    chicken: [0.62, 1.2],
    you: [1.2, 0.1],
    sprinter: [-1.95, -1.8],
    cheetah: [2.35, -1.6],
    car: [-2.85, -4.5],
  };
  const path = {
    grandma: [
      [0, START.grandma],
      [0.8, [0, -1.9]],
    ],
    jogger: [
      [0, START.jogger],
      [1.2, [-0.95, -0.2]],
      [2.2, [-0.5, -1.4]],
      [3.05, [-0.1, -2.4]],
    ],
    chicken: [
      [0, START.chicken],
      [2.4, [0.5, 0.9]],
      [3.2, [-0.7, 0.3]],
      [4.0, [0.8, -1.0]],
      [4.9, [0.1, -2.4]],
    ],
    you: [
      [0, START.you],
      [2.8, [0.85, 0.6]],
      [5.3, [0.95, 0.7]],
      [7.2, [0, -0.7]],
      [8.6, [0, -1.0]],
      [9.5, [0.2, -1.1]],
      [10.6, [-0.2, -0.8]],
      [11.7, [0.1, -0.75]],
      [12.4, [0, -0.6]],
      [13.9, [0, 1.9]],
    ],
    sprinter: [
      [0, START.sprinter],
      [1.4, [-1.75, 1.6]],
      [2.6, [-2.0, 14]],
    ],
    cheetah: [
      [0, START.cheetah],
      [1.0, [2.0, 1.5]],
      [1.9, [2.0, 15]],
    ],
    car: [
      [0, START.car],
      [0.7, [-2.6, -2]],
      [1.55, [-2.1, 16]],
    ],
  };
  const WAIT = { sprinter: [-1.3, 7.8], cheetah: [1.45, 7.9], car: [0.35, 4.4] };
  const lunges = [9.35, 10.55, 11.75];

  const at = (name, t) => {
    if (t >= CUT.rest) {
      const s = START[name];
      if (name === 'car') return START.car;
      return s;
    }
    if (t >= CUT.wait && WAIT[name]) return WAIT[name];
    if (t >= CUT.wait && name === 'you')
      return keys(
        [
          [13.9, [-0.1, 0.5]],
          [15.6, [0.1, 8.7]],
          [16.4, [0.1, 8.7]],
        ],
        t,
      );
    return keys(path[name], t);
  };

  const v = new THREE.Vector3();
  const shots = {
    // One long take from second 0: low in front of the line, then down to YOU with the jaws above.
    front: (t) => ({
      pos: keys(
        [
          [0, [0.7, 2.0, 7.6]],
          [0.9, [0.55, 1.9, 7.4]],
          [2.4, [-1.3, 2.3, 8.4]],
          [3.3, [-0.9, 1.9, 7.4]],
          [4.4, [1.6, 1.7, 7.2]],
          [5.2, [1.3, 1.5, 6.4]],
          [6.6, [0.9, 1.0, 5.0]],
          [8.6, [0.5, 0.8, 4.1]],
        ],
        t,
      ),
      aim: keys(
        [
          [0, [0, 3.35, -3.2]],
          [0.9, [0, 3.2, -3.0]],
          [2.4, [-0.1, 3.7, -3.4]],
          [3.3, [0, 2.7, -3.2]],
          [4.4, [0, 3.1, -3.4]],
          [5.2, [0, 2.7, -3]],
          [6.6, [0, 3.0, -3.4]],
          [8.6, [0, 2.75, -3.2]],
        ],
        t,
      ),
      fov: keys(
        [
          [0, 52],
          [0.9, 48],
          [2.4, 52],
          [3.3, 48],
          [5.2, 50],
          [8.6, 58],
        ],
        t,
      ),
    }),
    // From the side: the gap between teeth and hood.
    side: (t) => ({
      pos: keys(
        [
          [8.6, [13.5, 2.0, 0.2]],
          [11.8, [10.5, 1.5, -0.2]],
          [13.9, [16, 3.0, 0.2]],
        ],
        t,
      ),
      aim: keys(
        [
          [8.6, [0, 3.3, -3.2]],
          [11.8, [0, 2.9, -2.5]],
          [13.9, [0, 3.6, -1.2]],
        ],
        t,
      ),
      fov: keys(
        [
          [8.6, 56],
          [11.8, 54],
          [13.9, 62],
        ],
        t,
      ),
    }),
    wait: (t) => ({
      pos: keys(
        [
          [13.9, [1.0, 1.9, 15.6]],
          [16.4, [0.5, 1.8, 14.8]],
        ],
        t,
      ),
      aim: keys(
        [
          [13.9, [0, 1.75, 6]],
          [16.4, [0, 1.7, 6]],
        ],
        t,
      ),
      fov: 46,
    }),
    rest: (t) => ({
      pos: keys(
        [
          [16.4, [0.5, 4.1, 3.4]],
          [18.0, [0.45, 3.5, 2.7]],
          [18.9, [0.3, 3.4, 6.8]],
          [20.2, [-0.2, 3.1, 4.6]],
          [21.5, [0.7, 2.0, 7.6]],
          [22, [0.7, 2.0, 7.6]],
        ],
        t,
      ),
      aim: keys(
        [
          [16.4, [0, 1.6, -4.5]],
          [18.0, [0, 1.5, -4]],
          [18.9, [0, 2.0, -2.6]],
          [20.2, [0, 1.6, -3]],
          [21.5, [0, 3.35, -3.2]],
          [22, [0, 3.35, -3.2]],
        ],
        t,
      ),
      fov: keys(
        [
          [16.4, 46],
          [18.9, 54],
          [20.2, 48],
          [21.5, 52],
        ],
        t,
      ),
    }),
  };

  return function pose(t) {
    const shot = t < CUT.side ? 'front' : t < CUT.wait ? 'side' : t < CUT.rest ? 'wait' : 'rest';
    const metres = way(t);
    land.scroll(metres);
    const ph = (metres / beast.stride) * TAU;

    // ------------------------------------------------ the animal
    const down = t < 18 ? smooth(15.2, 16.2, t) : 1 - smooth(WAKE, 21.1, t);
    const run = clamp(ground(t) * 1.15);
    let reach = 0;
    let open = 0.16 + 0.1 * Math.sin(ph * 2) * run;
    let target = [0, 1.7, 5.4];
    let gulp = -1;
    let tilt = 0;
    for (const [name, when] of Object.entries(EAT)) {
      const hit = bump(t, when, 0.34, 0.55);
      if (hit > reach) {
        reach = hit;
        const [x, z] = keys(path[name], when);
        target = [x, name === 'chicken' ? 1.05 : 1.35, z - HOME - 1.0];
      }
      open += 0.85 * bump(t, when - 0.07, 0.42, 0.12);
      tilt -= 0.75 * bump(t, when + 0.45, 0.25, 0.35);
      const g = (t - when - 0.4) / 0.85;
      if (g > 0 && g < 1) gulp = g;
    }
    // Second 0 starts in the middle of the first bite, so the end of the film leads into it.
    open += 0.55 * smooth(21.2, 22, t) * (1 - 0) * (t > 20 ? 1 : 0);
    if (t < 0.8) open = Math.max(open, 0.71 + 0.25 * smooth(0, 0.5, t));
    // Over YOU: the mouth opens slowly, then three bites that miss.
    const over = smooth(6.2, 8.2, t) * (1 - smooth(12.2, 13.2, t));
    if (over > 0 && t > 5.6) {
      const near = Math.max(...lunges.map((l) => bump(t, l, 0.3, 0.5)));
      reach = Math.max(reach, over * (0.5 + 0.45 * near));
      const [x] = at('you', t);
      // In front of the lens the jaws hang over YOU; from the side the teeth close just behind.
      target =
        shot === 'front'
          ? [x * 0.7, mix(2.7, 1.55, near), 5.0]
          : [x * 0.7, mix(2.6, 1.75, near), mix(3.4, 4.2, near)];
      open += over * 0.75 - lunges.reduce((s, l) => s + bump(t, l + 0.02, 0.09, 0.32), 0) * 0.95;
    }
    const tired =
      t > 11 && t < 21 ? smooth(12.6, 14.8, t) * (1 - smooth(WAKE - 0.1, WAKE + 0.25, t)) : 0;
    const pant = tired * (t < BURP - 0.7 || t > BURP + 0.5 ? 0.5 + 0.5 * Math.sin(t * 11) : 0);
    open += tired * 0.22 + pant * 0.12;
    const full =
      t < 18.5 ? smooth(1, 1.6, t) * 0.3 + smooth(3.4, 4, t) * 0.4 + smooth(5.4, 6, t) * 0.3 : 0;
    const burp = bump(t, BURP + 0.12, 0.2, 0.7);
    const hold = bump(t, BURP - 0.15, 0.7, 0.2);
    open = mix(open, 0.02, hold);
    open += burp * 0.95;
    const roar = bump(t, WAKE + 0.75, 0.4, 0.5);
    open += roar * 0.8;
    tilt -= roar * 0.35 + burp * 0.25;
    const knock = [19.35, 19.8].reduce((s, k) => s + bump(t, k, 0.04, 0.25), 0);
    beast.root.position.set(
      0,
      0,
      HOME +
        (t > 12.4 && t < CUT.wait ? -2.4 * smooth(12.4, 13.9, t) : 0) -
        (shot === 'wait' ? 5 : 0),
    );
    beast.pose(ph, run, {
      reach,
      target,
      open: clamp(open, 0, 1.25),
      down,
      gulp,
      tired,
      belly: full + hold * 0.8,
      tilt: tilt + knock * 0.1,
      roll: tired * 0.1 * Math.sin(t * 2),
      pant,
    });
    beast.root.scale.set(1, 1 - knock * 0.03, 1);
    beast.root.updateMatrixWorld(true);
    const mouth = beast.mouth();

    // ------------------------------------------------ the runners
    const place = {};
    for (const [name, one] of Object.entries(cast)) {
      let [x, z] = at(name, t);
      let y = 0;
      let size = 1;
      let turn = 0;
      let spin = 0;
      let shown = true;
      const active = t < CUT.wait ? 1 : t < CUT.rest ? 0 : smooth(20.75, 21.35, t);
      const eaten = EAT[name];
      if (eaten && t < BURP) {
        const k = smooth(eaten - 0.09, eaten + 0.05, t);
        x = mix(x, mouth.x, k);
        y = mix(0, mouth.y - 0.55, k);
        z = mix(z, mouth.z, k);
        size = 1 - 0.35 * k;
        spin = -k * 0.9;
        shown = t < eaten + 0.1;
      }
      if (eaten && t >= BURP) {
        const order = ['chicken', 'jogger', 'grandma'].indexOf(name);
        const from = BURP + 0.06 + order * 0.1;
        const k = clamp((t - from) / 0.75);
        shown = t >= from;
        const [sx, sz] = START[name];
        x = mix(mouth.x, sx, k);
        z = mix(mouth.z, sz, k);
        y = mix(mouth.y - 0.4, 0, k) + Math.sin(k * Math.PI) * 2.1;
        spin = (1 - k) * TAU * (order % 2 ? 1 : -1);
        size = 0.7 + 0.3 * smooth(0, 0.4, k);
      }
      // After the cut they stand around and watch him, then turn and run.
      if (t >= CUT.rest) turn = Math.PI * (1 - smooth(20.45, 20.95, t)) * (x > 0 ? 1 : -1);
      if (t >= CUT.wait && t < CUT.rest)
        turn =
          { sprinter: 0.35, cheetah: -0.35, car: -0.95, you: smooth(15.6, 16.1, t) * 2.8 }[name] ??
          0;
      if (t >= CUT.wait && t < CUT.rest && eaten) shown = false;
      if (['sprinter', 'cheetah', 'car'].includes(name) && t > 3 && t < CUT.wait) shown = false;
      if (shot === 'rest' && name === 'car') turn = 0;
      one.root.visible = shown;
      const base = {
        grandma: 0.92,
        jogger: 1.02,
        chicken: 1.45,
        you: 1.05,
        sprinter: 1.14,
        cheetah: 1.25,
        car: 1,
      }[name];
      one.root.scale.setScalar(base * size);
      one.root.position.set(x, y, z);
      one.root.rotation.set(spin, turn, 0);
      place[name] = { x, y, z, shown };
      const p = stepOf[name]?.(t) ?? 0;
      const idle = t * 3;
      const glance = (list) => list.reduce((s, g) => s + bump(t, g, 0.2, 0.35), 0);
      if (name === 'grandma') {
        const raise = [19.35, 19.8].reduce((s, k) => s + bump(t, k - 0.13, 0.22, 0.13), 0);
        one.pose(p, active, {
          fear: active * 0.9,
          bend: 0.3 * (1 - active * 0.5),
          stride: 0.55,
          raise,
        });
      } else if (name === 'jogger')
        one.pose(p, active, { fear: active, back: 2.2 * glance([1.7, 2.5]), stride: 0.85 });
      else if (name === 'chicken') one.pose(p, active, { fear: active, back: 0 });
      else if (name === 'you') {
        const go = t >= CUT.wait && t < 15.9 ? 1 - smooth(15.3, 15.8, t) : active;
        one.pose(p, go, {
          fear: t < 12.6 || t > 20 ? go : 0.25 * go,
          lean: 0.24,
          back: 2.4 * glance([5.9, 7.4, 10.0, 12.9]),
          bend: shot === 'wait' ? 0 : 0,
          tired: shot === 'wait' ? smooth(15.4, 16, t) * 0.5 : 0,
        });
      } else if (name === 'sprinter') {
        one.pose(active ? p : idle, active, {
          lean: 0.2,
          stride: 1.12,
          back: shot === 'wait' ? 0.5 * Math.sin(t * 1.5) : 0,
        });
        if (shot === 'wait') one.root.rotation.z = 0.03 * Math.sin(t * 4);
      } else if (name === 'cheetah')
        one.pose(active ? p : idle, active, {
          cool: t > 12 && t < 20.7 ? 1 : 0,
          back: shot === 'wait' ? 0.35 * Math.sin(t * 1.3) : 0,
        });
      else one.pose(t < 3 ? z * 1.6 : 0, t < 3 ? 1 : 0);
    }

    // ------------------------------------------------ small things
    feathers.forEach((f, i) => {
      const age = t - EAT.chicken;
      f.visible = age > 0 && age < 2.6;
      if (!f.visible) return;
      const a = rand(i) * TAU;
      const out = (0.5 + rand(i + 9) * 1.5) * (1 - Math.exp(-age * 3.5));
      f.position.set(
        Math.cos(a) * out + 0.25 * Math.sin(age * 5 + i),
        Math.max(0.03, 1.5 + rand(i + 4) * 1.6 * (1 - Math.exp(-age * 4)) - age * 0.75),
        -2.4 + Math.sin(a) * out - age * 0.8,
      );
      f.rotation.set(age * 3 + i, i, age * 2);
    });
    slime.forEach((d, i) => {
      const age = t - BURP - 0.05 - rand(i) * 0.12;
      d.visible = age > 0 && age < 1.1;
      if (!d.visible) return;
      const r = 0.05 + 0.09 * rand(i + 2);
      d.position.set(
        mouth.x + (rand(i + 5) - 0.5) * 5 * age,
        Math.max(0.02, mouth.y + (2 + 3 * rand(i + 7)) * age - 6 * age * age),
        mouth.z + (1.5 + 4.5 * rand(i + 3)) * age,
      );
      d.scale.setScalar(r * (1 - smooth(0.8, 1.1, age)));
    });
    stars.forEach((s, i) => {
      s.visible = t > 19.4 && t < WAKE;
      const a = (i / 5) * TAU + t * 4;
      s.position
        .copy(beast.head.getWorldPosition(v))
        .add(new THREE.Vector3(Math.cos(a) * 0.8, 1.15, 0.5 + Math.sin(a) * 0.5));
      s.rotation.y = t * 5;
    });

    // Dust under the feet; the ground takes it along.
    const puffs = [];
    falls.forEach(({ t: when, s }, i) => {
      const age = since(t, when);
      if (age < 0.95)
        puffs.push({
          x: s * 0.72,
          y: 0,
          z: beast.root.position.z + 1.4 - (metres >= way(when) ? metres - way(when) : 0),
          age: age / 0.95,
          size: 1.25,
          seed: i + 1,
          count: 12,
        });
    });
    const flop = t - 16.0;
    if (flop > 0 && flop < 1.6)
      puffs.push({ x: 0, y: 0, z: HOME + 1, age: flop / 1.6, size: 2.6, seed: 77, count: 40 });
    if (place.car.shown && t < 3)
      for (let i = 0; i < 9; i++)
        puffs.push({
          x: place.car.x + (i % 2 ? 0.7 : -0.7),
          y: 0,
          z: place.car.z - 2 - i * 0.7,
          age: (i + 1) / 10,
          size: 1.0,
          seed: 200 + i,
          count: 6,
        });
    land.dust(puffs);

    // ------------------------------------------------ camera, sign, name tags
    const c = shots[shot](t);
    let shake = 0;
    for (const { t: when } of falls) {
      const age = since(t, when);
      if (age < 0.4) shake += Math.exp(-age * 13) * Math.sin(age * 58);
    }
    for (const when of [...Object.values(EAT), 9.37, 10.57, 11.77, 16.0]) {
      const age = t - when;
      if (age > 0 && age < 0.5) shake += 1.6 * Math.exp(-age * 9) * Math.sin(age * 62);
    }
    camera.fov = c.fov;
    camera.position.set(...c.pos);
    camera.position.y += shake * 0.05;
    camera.lookAt(...c.aim);
    camera.rotateZ(shake * 0.006);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);

    const spot = {
      front: [0, 11.5, -13.5, 1.15],
      side: [-7, 9.6, -2.6, 1.0],
      wait: [0, 11.4, -14, 1.2],
      rest: [0, 11.5, -13.5, 1.15],
    }[shot];
    sign.root.position.set(spot[0], spot[1], spot[2]);
    if (shot === 'rest') {
      const k = smooth(18.9, 21.4, t);
      sign.root.position.set(0, mix(6.3, 11.5, k), mix(-12, -13.5, k));
    }
    sign.root.scale.setScalar(spot[3]);
    const stuck = t > 6.4 && t < 12.6 ? 1 : 0;
    sign.root.rotation.set(0, 0, 0);
    if (shot === 'side') sign.root.rotation.y = Math.PI / 2;
    sign.root.rotateZ(stuck * 0.03 * Math.sin(t * 34) * (t > 8 ? 1 : smooth(7, 8, t)));
    sign.show(speed(t), stuck);

    for (const [name, one] of Object.entries(tags)) {
      const p = place[name];
      const hot = name === 'you' && t > 12.9 && t < 20.6;
      one.set(hot ? 'YOU 15' : label[name][0], {
        fill: hot ? '#7dff8a' : (label[name][1] ?? '#ffffff'),
        small: name === 'you' && !hot ? '' : 'mph',
      });
      const high = {
        grandma: 2.0,
        jogger: 2.15,
        chicken: 1.65,
        you: 2.2,
        sprinter: 2.4,
        cheetah: 2.0,
        car: 1.75,
      }[name];
      one.sprite.visible =
        p.shown &&
        (!WAIT[name] || shot === 'wait') &&
        !(EAT[name] && t > EAT[name] - 0.12 && t < BURP + 1) &&
        !(shot === 'rest' && t < 21) &&
        !(shot === 'wait' && name === 'you' && t < 14.4);
      one.sprite.position.set(p.x, p.y + high, p.z);
      const far = camera.position.distanceTo(one.sprite.position);
      const grow =
        (name === 'you' ? 0.2 : 0.155) *
        far *
        Math.tan((camera.fov * Math.PI) / 360) *
        (hot ? 1 + 0.35 * bump(t, 13.05, 0.12, 0.3) : 1);
      one.sprite.scale.set(grow * 3.39, grow, 1);
      if (far < 3) one.sprite.visible = false;
    }
  };
}
