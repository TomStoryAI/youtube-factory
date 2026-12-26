// Film 003: one bridge, one more, and one more. It carries a car and a Tyrannosaurus. Then a butterfly comes.
import * as THREE from 'three';
import {
  bump,
  cheetah,
  chicken,
  clamp,
  keys,
  mat,
  mesh,
  mix,
  node,
  person,
  rand,
  rex,
  smooth,
  sportsCar,
  Tube,
} from './kit.js';
import { radar, tag, world } from './world.js';

export const seconds = 23;
/** When each one lands. The car is already there at second 0. */
export const LAND = {
  rex: 0.9,
  grandma: 3.6,
  cheetah: 5.8,
  lazy: 7.9,
  chicken: 10.0,
  butterfly: 16.9,
};
export const STRAND = 11.4;
export const SNAP = 17.9;
const BUILD = [19.5, 20.5];
const CAR = 21.1;
const END = 5.3; // half the length of the bridge
const WEIGHT = { car: 0.4, rex: 1.25, grandma: 0.1, cheetah: 0.12, lazy: 0.1, chicken: 0.12 };

/** How many are on the bridge. */
export const count = (t) =>
  t > SNAP + 0.25 ? (t >= CAR ? 1 : 0) : 1 + Object.values(LAND).filter((at) => t >= at).length;

const spring = (age, speed = 11, calm = 2.6) =>
  age <= 0 ? 0 : 1 - Math.exp(-calm * age) * Math.cos(speed * age);
/** How far the middle hangs down. */
export function sag(t) {
  if (t >= BUILD[0]) return 0.25 + WEIGHT.car * spring(t - CAR);
  let d = 0.25 + WEIGHT.car;
  for (const [name, at] of Object.entries(LAND)) d += (WEIGHT[name] ?? 0) * spring(t - at);
  return d + 0.22 * spring(t - STRAND, 9, 1.8) + 0.03 * Math.sin(t * 2.3);
}
const lean = (t) => (t < SNAP + 1.6 ? -0.1 * spring(t - STRAND, 7, 1.6) : 0);
/** 0: whole bridge, 1: both halves hang down the cliffs. */
const broken = (t) =>
  t < SNAP
    ? 0
    : t < BUILD[0]
      ? clamp(1.05 - Math.exp(-3.4 * (t - SNAP)) * Math.cos(5.5 * (t - SNAP)) * 1.05)
      : 1 - smooth(BUILD[0], BUILD[1], t);

export function film(scene, camera) {
  const land = world(scene, { road: false, floor: -13 });
  const sign = radar(scene, 'ON BRIDGE');
  const headline = tag(scene, 2100);
  headline.set('WILL IT HOLD ONE MORE?', { fill: '#ffffff' });

  // ---------------------------------------------------------------- canyon
  for (const s of [-1, 1]) {
    for (let k = 0; k < 7; k++) {
      const y = -1.05 - k * 2.2;
      const w = 15 + rand(k + s * 3 + 9) * 0.9;
      const block = mesh(
        new THREE.CylinderGeometry(w / 2, w / 2 + 0.25, 2.25, 11),
        mat(k % 2 ? '#a8455a' : '#c25c58', { flatShading: true }),
        scene,
        [s * (END + 0.35 + w / 2), y, -1.2],
        [1, 1, 0.75],
      );
      block.rotation.y = k * 0.9 + s;
    }
    mesh(
      new THREE.CylinderGeometry(7.7, 7.6, 0.2, 40),
      '#e08a52',
      scene,
      [s * (END + 8), 0, -1.2],
      [1, 1, 0.76],
    );
    for (let k = 0; k < 3; k++) {
      const c = node(scene, s * (8.2 + k * 2.2), 0.1, -3 + k * 1.4 - rand(k + s) * 2);
      c.scale.setScalar(1 + rand(k) * 0.5);
      const green = mat('#3f8f5c');
      mesh(new THREE.CapsuleGeometry(0.24, 1.7, 8, 16), green, c, [0, 1, 0]);
      mesh(new THREE.CapsuleGeometry(0.14, 0.5, 8, 14), green, c, [0.5, 1.3, 0]);
      mesh(new THREE.CapsuleGeometry(0.13, 0.3, 8, 14), green, c, [0.3, 1.05, 0]).rotation.z =
        Math.PI / 2;
    }
    for (const z of [-1.25, 1.25])
      mesh(new THREE.CylinderGeometry(0.13, 0.17, 2.0, 12), '#6b4030', scene, [
        s * (END + 0.1),
        0.8,
        z,
      ]);
  }

  // ---------------------------------------------------------------- bridge
  const planks = Array.from({ length: 27 }, (_, i) => {
    const m = mesh(new THREE.BoxGeometry(0.33, 0.09, 2.5), i % 3 ? '#b9793f' : '#a5662f', scene);
    return { m, u: ((i + 0.5) / 27) * 2 - 1, i };
  });
  const LOSE = { 8: 2.1, 19: 4.2, 5: 6.3, 21: 8.5, 10: 11.5, 17: 11.9 };
  const ropes = [-1, 1].flatMap((side) =>
    [-1.2, 1.2].flatMap((z) =>
      [0, 1].map((high) => ({
        side,
        z,
        high,
        tube: new Tube(scene, 26, (k) => (Math.floor(k * 40) % 2 ? '#e9c98f' : '#cfa565'), 8),
      })),
    ),
  );
  const hangers = [-0.8, -0.55, -0.3, 0.3, 0.55, 0.8].flatMap((u) =>
    [-1.2, 1.2].map((z) => ({
      u,
      z,
      m: mesh(new THREE.CylinderGeometry(0.02, 0.02, 1, 6), '#cfa565', scene),
    })),
  );
  /** A point of the bridge; u -1..1 along it, high above the deck. */
  const deck = (u, t, high = 0) => {
    const s = Math.sign(u) || 1;
    const hang = broken(t) * 1.38;
    const long = (1 - Math.abs(u)) * END;
    const whole = -sag(t) * (1 - Math.abs(u) ** 1.7) + Math.tan(lean(t)) * u * END * (1 - u * u);
    const drop = whole * (1 - broken(t));
    return new THREE.Vector3(
      s * (END - long * Math.cos(hang) - high * Math.sin(hang) * 0.25),
      drop - long * Math.sin(hang) + high * Math.cos(hang * 0.8),
      0,
    );
  };

  // ---------------------------------------------------------------- everybody
  const stack = node(scene);
  const car = sportsCar(stack);
  const beast = rex(stack);
  const old = person(stack, {
    skin: '#f2c3a2',
    top: '#b48be0',
    bottom: '#6e4aa0',
    hair: '#eceaf2',
    shoes: '#ff7fa8',
    style: 'bun',
    glasses: true,
    dress: true,
    belly: 0.12,
  });
  const cat = cheetah(stack);
  const lazy = person(stack, {
    skin: '#f0b98d',
    top: '#f285c1',
    bottom: '#b85a9c',
    hair: '#5a3620',
    shoes: '#fff1d6',
    belly: 0.3,
  });
  const board = node(lazy.root, 0, -0.16, 0);
  mesh(new THREE.BoxGeometry(0.42, 0.05, 1.25), '#25c9b0', board, [0, 0.16, 0.1]);
  for (const x of [-0.17, 0.17])
    for (const z of [-0.33, 0.53])
      mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.08, 18), '#fff1d6', board, [
        x,
        0.075,
        z,
      ]).rotation.z = Math.PI / 2;
  const hen = chicken(stack);

  const fly = node(scene);
  mesh(new THREE.CapsuleGeometry(0.035, 0.2, 6, 12), '#2a1a35', fly).rotation.x = Math.PI / 2;
  const wing = new THREE.Shape();
  wing.moveTo(0, 0);
  wing.bezierCurveTo(0.08, 0.38, 0.46, 0.42, 0.42, 0.12);
  wing.bezierCurveTo(0.4, 0.0, 0.2, 0.02, 0.1, 0);
  wing.bezierCurveTo(0.36, -0.06, 0.32, -0.34, 0.12, -0.26);
  wing.bezierCurveTo(0.04, -0.2, 0, -0.1, 0, 0);
  const wings = [-1, 1].map((s) => {
    const w = node(fly);
    const m = mesh(
      new THREE.ShapeGeometry(wing, 16),
      new THREE.MeshStandardMaterial({
        color: '#38c8ff',
        emissive: '#1688ff',
        emissiveIntensity: 0.35,
        side: THREE.DoubleSide,
      }),
      w,
    );
    m.rotation.x = -Math.PI / 2;
    m.scale.x = s;
    const spot = mesh(new THREE.CircleGeometry(0.06, 20), '#fff1d6', w, [s * 0.27, 0.006, -0.18]);
    spot.rotation.x = -Math.PI / 2;
    return { w, s };
  });

  const SIZE = { car: 1, rex: 0.8, grandma: 1.0, cheetah: 0.92, lazy: 0.95, chicken: 1.3 };
  const parts = { car, rex: beast, grandma: old, cheetah: cat, lazy, chicken: hen };
  // Resting places above the middle of the bridge.
  const ROOF = 1.1;
  const SEAT = {
    car: [0.15, 0.05, 0],
    rex: [-0.25, ROOF, 0],
    grandma: [-0.15, ROOF + 3.3, 0],
    cheetah: [2.2, ROOF + 4.62, 0],
    lazy: [-1.75, ROOF + 3.12, 0],
    chicken: [-0.15, ROOF + 3.3 + 1.97, 0],
  };
  const TURN = {
    car: Math.PI / 2,
    rex: Math.PI / 2,
    grandma: 0.15,
    cheetah: Math.PI / 2,
    lazy: -0.35,
    chicken: 0.1,
  };
  const FLIGHT = { car: 1.3, rex: 1.9, grandma: 0.75, cheetah: 0.75, lazy: 0.8, chicken: 0.9 };

  const LOST = 26;
  const chips = Array.from({ length: LOST }, (_, i) =>
    mesh(new THREE.BoxGeometry(0.1 + 0.2 * rand(i), 0.06, 0.12), '#c98a4a', scene),
  );

  return function pose(t) {
    const fell = t > SNAP && t < BUILD[0] + 0.4 ? t - SNAP : 0;
    const angle = lean(t);
    const middle = deck(0, Math.min(t, t >= BUILD[0] ? t : SNAP));
    stack.position.set(0, middle.y + 0.05, 0);
    stack.rotation.z = fell ? lean(SNAP) : angle;

    // ------------------------------------------------ who is where
    const seen = {};
    const landed = (name) => (name === 'car' ? CAR : LAND[name]);
    for (const [name, one] of Object.entries(parts)) {
      const [x, y, z] = SEAT[name];
      // The car lands near the end; it and the falling rex carry over into second 0.
      const now = name === 'rex' && t > 20 ? t - seconds : name === 'car' && t < SNAP + 2 ? 99 : t;
      const age = now - landed(name);
      const flight = FLIGHT[name];
      const above =
        age < 0 ? 8.5 * ((-age / flight) ** 2 * 0.45 + (-age / flight) * 0.55) * 1.6 : 0;
      const visible =
        age > -flight && !(fell > 1.55) && !(t >= BUILD[0] && t < 20 && name !== 'car');
      one.root.visible = visible && !(name !== 'car' && name !== 'rex' && t >= BUILD[0]);
      if (name === 'car' && t > SNAP + 1.55 && t < CAR - flight) one.root.visible = false;
      const squash = 1 - 0.22 * bump(age, 0.06, 0.06, 0.28);
      const out = { car: 0.2, rex: -0.3, grandma: -0.7, cheetah: 2.6, lazy: -3.2, chicken: 0.5 }[
        name
      ];
      const late = { car: 0, rex: 0.05, grandma: 0.12, cheetah: 0.12, lazy: 0.12, chicken: 0.3 }[
        name
      ];
      const f = Math.max(0, fell - late);
      one.root.position.set(x + out * f, y + above - 8.5 * f * f, z);
      one.root.scale.set(
        SIZE[name] * (2 - squash) ** 0.5,
        SIZE[name] * squash,
        SIZE[name] * (2 - squash) ** 0.5,
      );
      const spin = { car: 0.25, rex: -0.5, grandma: 1.6, cheetah: -1.4, lazy: 1.8, chicken: -2 }[
        name
      ];
      one.root.rotation.set(0, TURN[name], 0);
      one.root.rotateOnWorldAxis(new THREE.Vector3(0, 0, 1), spin * f);
      seen[name] = { age, falling: age < 0 || f > 0 };
    }
    // Later weight presses the roof and the back down a little.
    car.root.scale.y *= 1 - 0.1 * smooth(0, 0.08, t < 20 ? t - LAND.rex : -1);
    const waiting = smooth(12.8, 13.6, t) * (1 - smooth(SNAP - 0.05, SNAP + 0.1, t));
    const scared = Math.max(bump(t, STRAND + 0.25, 0.2, 1.6), fell ? 1 : 0);

    // ------------------------------------------------ poses
    car.pose(0, 0);
    const r = seen.rex;
    const paddle = r.falling ? 1 : 0;
    const looksUp = waiting * smooth(13.3, 14, t);
    beast.pose(paddle * t * 9, paddle * 0.55, {
      reach: Math.max(0.55 * bump(t, 2.0, 0.5, 1.0), looksUp * 0.35),
      target: looksUp > 0.2 ? [0, 5.2, 2.2] : [0.6, 3.4, 3.6],
      open: r.falling ? 0.95 : 0.12 + 0.75 * bump(t, 1.05, 0.1, 0.6) + 0.35 * scared,
      tilt: -0.25 * looksUp,
      tired: 0,
    });
    const wobble = (name, fast = 13) => {
      const { age } = seen[name];
      return age > 0 && age < 1.6 ? Math.exp(-2.4 * age) * Math.sin(age * fast) : 0;
    };
    const flail = (name) => (seen[name].falling ? 1 : 0);
    old.pose(t * 14, flail('grandma') * 0.8, {
      fear: Math.max(flail('grandma'), scared, 0.25),
      raise: Math.max(flail('grandma'), 0.9 * scared, 0.6 * Math.abs(wobble('grandma'))),
      bend: 0,
    });
    old.root.rotation.z += 0.22 * wobble('grandma') + 0.05 * Math.sin(t * 9) * scared;
    cat.pose(t * 13, flail('cheetah'), { cool: seen.cheetah.falling ? 0 : 1, back: 0.6 * waiting });
    lazy.pose(0, 0, { sit: 1, asleep: 1 });
    lazy.root.rotation.z += 0.12 * wobble('lazy');
    hen.pose(t * 26, Math.max(flail('chicken'), scared, 0.8 * Math.abs(wobble('chicken'))), {
      fear: Math.max(flail('chicken'), scared, waiting * 0.6),
      back: 0,
    });

    // ------------------------------------------------ butterfly
    stack.updateMatrixWorld(true);
    const perch = new THREE.Vector3(SEAT.chicken[0], SEAT.chicken[1] + 1.3, 0.05);
    stack.localToWorld(perch);
    const come = clamp((t - 13.0) / (LAND.butterfly - 13.0));
    const ease = smooth(0, 1, come);
    fly.visible = t > 13 && t < BUILD[1] + 0.6;
    const high = smooth(SNAP, SNAP + 0.5, t);
    const away = smooth(19.4, 21.0, t);
    const stay = t < SNAP ? perch : fly.userData.last;
    if (t <= SNAP) fly.userData.last = perch.clone();
    const base = stay ?? perch;
    fly.position.set(
      base.x + mix(3.2 * Math.cos(come * 9) * (1 - ease), 0, ease) + away * 5,
      base.y +
        (1 - ease) * 4.4 +
        0.12 * Math.sin(t * 7) * (1 - smooth(0.95, 1, come)) +
        high * 0.25 +
        away * 5,
      base.z + 0.9 * Math.sin(come * 9) * (1 - ease),
    );
    const flap =
      t > LAND.butterfly && t < SNAP ? 0.35 + 0.3 * Math.sin(t * 5) : 0.75 * Math.sin(t * 34);
    for (const { w, s } of wings) w.rotation.z = s * flap;
    fly.rotation.set(0.45, 0.4 * Math.sin(come * 9), 0);
    fly.scale.setScalar(1.5);

    // ------------------------------------------------ bridge
    for (const { m, u, i } of planks) {
      const p = deck(u, t);
      const q = deck(u + (u > 0 ? -0.02 : 0.02), t);
      const s = u > 0 ? -1 : 1;
      m.position.copy(p);
      m.rotation.set(0, 0, Math.atan2((q.y - p.y) * s, (q.x - p.x) * s));
      const lost = LOSE[i];
      const gone = lost !== undefined && t > lost && t < BUILD[0] + 0.5;
      m.visible = true;
      if (gone) {
        const age = t - lost;
        m.position.y -= 7 * age * age;
        m.rotation.z += age * 3.5 * s;
        m.rotation.x = age * 2;
        m.visible = age < 1.6;
      } else if (lost !== undefined && t >= BUILD[0] + 0.5)
        m.position.y -= 3 * (1 - smooth(BUILD[0] + 0.5, BUILD[1] + 0.1, t));
    }
    for (const { side, z, high: up, tube } of ropes) {
      const cut = up && z > 0 && side < 0 && t > STRAND && t < BUILD[0];
      const reach = cut ? mix(1, 0.45, smooth(STRAND, STRAND + 0.15, t)) : 1;
      const points = [0, 0.25, 0.5, 0.75, 1].map((k) => {
        const u = side * (1 - k * reach * 0.999);
        const p = deck(u, t, up ? 1.25 + 0.35 * Math.abs(u) ** 2 : -0.05);
        if (cut) p.y -= k * k * 1.7 * smooth(STRAND, STRAND + 0.3, t);
        p.z = z;
        return p;
      });
      tube.shape(points, [
        [0.045, 0.045],
        [0.045, 0.045],
      ]);
    }
    for (const { m, u, z } of hangers) {
      const a = deck(u, t, 0);
      const b = deck(u, t, 1.25 + 0.35 * u * u);
      m.visible = !(z > 0 && u < 0 && t > STRAND && t < BUILD[0]);
      m.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, z);
      m.scale.y = a.distanceTo(b);
      m.rotation.z = Math.atan2(a.x - b.x, b.y - a.y);
    }
    chips.forEach((c, i) => {
      const age = t - (i % 2 ? SNAP : i % 4 ? LAND.rex : STRAND);
      c.visible = age > 0 && age < 1.4;
      if (!c.visible) return;
      c.position.set(
        (rand(i + 2) - 0.5) * (5 + 7 * age),
        middle.y + (1 + 5 * rand(i + 6)) * age - 8 * age * age,
        1.3 + rand(i + 9) * 3 * age,
      );
      c.rotation.set(age * 8, i, age * 11);
    });

    land.dust(
      [LAND.rex, CAR].flatMap((when, i) => {
        const age = (t - when) / 0.8;
        return age > 0 && age < 1
          ? [-1.5, 1.5].map((x) => ({
              x,
              y: middle.y + 0.1,
              z: 0.9,
              age,
              size: 1.1 - i * 0.3,
              seed: 11 + i * 2 + x,
              count: 9,
            }))
          : [];
      }),
    );

    // ------------------------------------------------ camera and signs
    const pos = keys(
      [
        [0, [2.6, 5.6, 27]],
        [2.4, [2.4, 4.6, 24.5]],
        [3.4, [1.2, 5.0, 21]],
        [5.6, [2.6, 5.0, 20]],
        [7.8, [-0.6, 5.0, 20]],
        [10.2, [0.4, 5.2, 18]],
        [11.3, [1.6, 4.0, 23]],
        [13.0, [1.2, 5.2, 21]],
        [14.6, [0.6, 6.1, 12]],
        [16.9, [0.3, 5.6, 7.4]],
        [17.6, [0.2, 5.6, 6.8]],
        [18.0, [1.6, 3.6, 25]],
        [19.4, [1.8, 2.4, 26]],
        [21, [2.2, 4.6, 27]],
        [23, [2.6, 5.6, 27]],
      ],
      t,
    );
    const aim = keys(
      [
        [0, [0, 4.6, 0]],
        [2.4, [0, 3.7, 0]],
        [3.4, [0.1, 4.4, 0]],
        [10.2, [0, 4.3, 0]],
        [11.3, [0, 3.1, 0]],
        [13.0, [0, 4.4, 0]],
        [14.6, [0, 6.0, 0]],
        [16.9, [-0.05, 5.35, 0]],
        [17.6, [-0.05, 5.25, 0]],
        [18.0, [0, 2.6, 0]],
        [19.4, [0, 1.6, 0]],
        [21, [0, 3.8, 0]],
        [23, [0, 4.6, 0]],
      ],
      t,
    );
    let shake = 0;
    for (const [when, power] of [
      [LAND.rex, 3.4],
      [LAND.grandma, 0.8],
      [LAND.cheetah, 0.8],
      [LAND.lazy, 0.8],
      [LAND.chicken, 0.4],
      [STRAND, 1.6],
      [SNAP, 2.6],
      [CAR, 1.6],
    ]) {
      const age = t - when;
      if (age > 0 && age < 0.7) shake += power * Math.exp(-age * 7) * Math.sin(age * 55);
    }
    camera.fov = 40;
    camera.position.set(pos[0], pos[1] + shake * 0.07, pos[2]);
    camera.lookAt(aim[0], aim[1] + shake * 0.03, aim[2]);
    camera.rotateZ(shake * 0.004);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);

    const pin = (object, x, y, wide) => {
      // Held at a fixed place of the picture, whatever the camera does.
      const far = 40;
      const tall = 2 * far * Math.tan((camera.fov * Math.PI) / 360);
      object.position
        .set((x * tall * camera.aspect) / 2, (y * tall) / 2, -far)
        .applyMatrix4(camera.matrixWorld);
      return (wide * tall * camera.aspect) / 1;
    };
    const total = count(t);
    const jump = Object.values(LAND).reduce((s, at) => s + bump(t, at + 0.08, 0.08, 0.25), 0);
    const wide = pin(sign.root, 0, 0.5, 0.36);
    sign.root.scale.setScalar((wide / 5.5) * (1 + 0.12 * jump));
    sign.root.quaternion.copy(camera.quaternion);
    sign.show(total, smooth(4.5, 6, total));
    const across = pin(headline.sprite, 0, 0.76, 0.99);
    headline.sprite.scale.set(across, (across * 224) / 2100, 1);

    const solid = {};
    const spots = {
      car: [
        [-1.4, 0.55, 0, 0.5],
        [0, 0.55, 0, 0.5],
        [1.4, 0.5, 0, 0.45],
      ],
      grandma: [
        [0, 0.4, 0, 0.3],
        [0, 1.1, 0, 0.3],
        [0, 1.7, 0, 0.28],
      ],
      cheetah: [
        [-0.9, 0.8, 0, 0.2],
        [0, 0.75, 0, 0.2],
        [0.8, 1.0, 0, 0.22],
      ],
      lazy: [
        [0, 0.35, 0.3, 0.25],
        [0, 0.9, -0.2, 0.3],
      ],
      chicken: [[0, 0.5, 0, 0.3]],
    };
    for (const [name, balls] of Object.entries(spots)) {
      if (!parts[name].root.visible) continue;
      solid[name] = balls.map(([x, y, z, radius]) => {
        const p = stack.localToWorld(new THREE.Vector3(x, y, z).add(parts[name].root.position));
        return [p.x, p.y, p.z, radius];
      });
    }
    return solid;
  };
}
