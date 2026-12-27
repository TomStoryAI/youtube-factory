// Film 002: a hamster bites the onion, the onion becomes the honion, the honion bites a horse, the horse becomes the
// honse, the honse eats everything there is and turns back into the hamster.
import * as THREE from 'three';
import { beatOf, CUT, END, SECONDS, timeOf } from './beat002.js';
import { Dust, simulate, Tower } from './crash.js';
import { Eye, fruit, hamster, honion, honse, NECK } from './critters.js';
import { facts } from './facts.js';
import { fangs, slime, Worm } from './horrors.js';
import { labels } from './label.js';
import { flesh, load } from './sculpt.js';
import {
  block,
  City,
  clamp,
  Meadow,
  mix,
  Planet,
  rand,
  Swarm,
  skyDome,
  smooth,
  Throat,
  throatAt,
} from './sets.js';
import { studio, surroundings } from './studio.js';

await load(['hamster', 'honion', 'horse', 'apple', 'pear']);
export const seconds = SECONDS;
const { sin, cos, PI, exp, abs, floor, max, min, hypot } = Math;
const TAU = PI * 2;
/** Goes from 0 to 1 and swings over. */
const spring = (x, stiff = 1) => (x <= 0 ? 0 : 1 - exp(-x * 5 * stiff) * cos(x * 13 * stiff));
/** Hits at x = 0 and dies away. */
const hit = (x, fast = 5) => (x < 0 ? 0 : exp(-x * fast));
const bump = (a, b, x) => (x <= a || x >= b ? 0 : sin(((x - a) / (b - a)) * PI));
const mix3 = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
const pulse = (b) => exp(-(b - floor(b)) * 3.2);
const one = new THREE.Color();
const two = new THREE.Color();
const tone = (a, b, k) => `#${one.set(a).lerp(two.set(b), clamp(k)).getHexString()}`;
const shake = (t, size) =>
  [sin(t * 41) + sin(t * 67 + 1), sin(t * 53 + 2) + sin(t * 31), sin(t * 47 + 4)].map(
    (v) => v * size,
  );

const TEXTS = [
  [-9, 'HAMSTER|MEETS ONION', 0],
  [3.1, 'HE JUST WANTS|TO TALK', 0.1],
  [6, 'HE IS VERY|HUNGRY', 0.1],
  [8.4, '', 0],
  [11, 'CHOMP!', 0.5],
  [12.2, 'MMMMM', 0.3],
  [14, 'UH OH...', 0.3],
  [18, 'HONION!', 0.45],
  [20, 'A WILD HORSE|APPEARS', 0.15],
  [22.6, '', 0],
  [24, 'NOOOO', 0.6],
  [25.2, 'CHOMP!!!', 0.6],
  [27.4, 'IT IS|HAPPENING', 0.6],
  [32, 'HONSE!!!', 0.45],
  [34.4, '1/2 HORSE|1/4 HAMSTER|1/4 ONION', 0.25],
  [37, 'RUN FRUITS|RUN!!!', 0.4],
  [41, 'CRUNCH!', 0.45],
  [43, 'BYE PEAR', 0.45],
  [45, 'NOW THE|CITY', 0.45],
  [47, 'TASTY|BUILDING', 0.45],
  [52.6, 'YOU TOO', 0.45],
  [56.5, '', 0],
  [60, 'NOW THE|MOON', 0.45],
  [63.5, 'THE MOON IS|AN ONION?!', 0.45],
  [70.4, 'STILL|HUNGRY', 0.6],
  [72, '', 0],
  [73.5, 'BURP', 0.3],
  [75, '', 0],
  [76, 'HAMSTER|MEETS ONION', 0],
];

/** All of this is nonsense, and the source says so. */
const FACTS = [
  [1.2, 8.2, 'DID YOU KNOW?', 'HAMSTERS HUNT|WILD ONIONS', 'Source: a hamster'],
  [13.1, 17.9, 'SCIENCE FACT', 'A BITTEN ONION|BECOMES A HONION', 'Source: trust me bro'],
  [20.05, 22.58, 'DID YOU KNOW?', 'HONIONS EAT|9 HORSES A DAY', 'Source: the 10th horse'],
  [27.6, 31.9, 'FUN FACT', 'THIS IS HOW ALL|HORSES ARE BORN', 'Source: not a doctor'],
  [32.7, 36.95, 'DID YOU KNOW?', 'A HONSE HAS|ZERO THOUGHTS', 'Source: its empty head'],
  [45.3, 51.9, 'DIET TIP', 'ONE SKYSCRAPER HAS|ONLY 3 CALORIES', 'Source: the honse'],
  [56.2, 59.9, 'CONGRATULATIONS', 'YOU ARE NOW|A VITAMIN', 'Source: its stomach'],
  [63.9, 70.3, 'DID YOU KNOW?', 'THAT IS WHY WOLVES|CRY AT THE MOON', 'Source: a crying wolf'],
  [74.7, 77.6, 'WARNING', 'CHECK YOUR HAMSTER|RIGHT NOW', 'Source: your onion'],
];

function build({ scene, overCamera, renderer }) {
  scene.fog = new THREE.Fog('#ffe0b0', 14, 90);
  const sky = skyDome(scene);
  const meadow = new Meadow(scene);
  const city = new City(scene);
  const throat = new Throat(scene);
  const space = new THREE.Group();
  scene.add(space);
  const MOON = 2.7;
  const moon = new Planet(space, { radius: MOON, moon: true });
  const earth = new Planet(space, { radius: 9 });
  const ham = hamster(scene);
  const oni = honion(scene);
  const beast = honse(scene);
  const herd = ['apple', 'pear', 'apple', 'pear', 'apple', 'pear'].map((k) => fruit(scene, k));
  const cast = [ham, oni, beast, ...herd];
  const HEAD = [0, 1.42, 0.1];
  const FACE = [0, 0.93, 0.24];
  const needles = { ham: fangs(ham, HEAD), oni: fangs(oni, FACE), beast: fangs(beast.front, FACE) };
  const green = { iris: '#3f8a1c', lid: '#c8792c' };
  // What the hamster has between its teeth looks around.
  const snack = new Eye(ham, 'jaw', [0, 1.2, 0.76], 0.105, 1, green);
  const meat = () =>
    flesh({ points: false, color: '#c8324a', soft: '#ff5a4a', rough: 0.35, coat: 0.8, bump: 0.04 });
  const tongue = new Worm(scene, meat());
  const drool = [0, 1, 2, 3, 4, 5, 6].map(() => new Worm(scene, slime(), 20, 10));
  const text = labels(overCamera, TEXTS, {
    top: 0.41,
    size: 0.08,
    wide: 0.455,
    colours: ['#ffffff', '#ffe23a', '#7dff5a'],
  });

  const fact = facts(overCamera, FACTS);

  const shard = (color, soft, rough = 0.3) =>
    flesh({ points: false, color, soft, rough, coat: 0.8, bump: 0.05 });
  const curve = block(0.11, 0.012, 0.075, 0.9, 24);
  const c = curve.attributes.position;
  for (let i = 0; i < c.count; i++) c.setY(i, c.getY(i) - c.getX(i) ** 2 * 3 - c.getZ(i) ** 2 * 3);
  curve.computeVertexNormals();
  const pieces = new Swarm(
    scene,
    curve,
    shard('#ffffff', '#ffd060'),
    90,
    (i) => ['#f4f2cf', '#d9822b', '#e6e8b0', '#c86a20'][i % 4],
  );
  const juice = new Swarm(
    scene,
    block(0.035, 0.035, 0.035, 1, 16),
    new THREE.MeshPhysicalMaterial({
      color: '#ffffff',
      roughness: 0.05,
      clearcoat: 1,
      transparent: true,
      opacity: 0.75,
    }),
    220,
    (i) => ['#f6ffd8', '#e8ffb0'][i % 2],
  );
  const rubble = new Swarm(
    scene,
    block(0.06, 0.045, 0.055, 0.55, 14),
    new THREE.MeshStandardMaterial({ roughness: 0.9 }),
    260,
    (i) => ['#6a5a58', '#3c3a44', '#9a6a50', '#ffc060'][i % 4],
  );
  const pulp = new Swarm(
    scene,
    block(0.075, 0.05, 0.06, 0.75, 14),
    shard('#ffffff', '#ffe0a0', 0.25),
    60,
    (i) => ['#fff3c8', '#c4141c', '#f4e8b0', '#b4c030'][i % 4],
  );
  const steak = new Swarm(
    scene,
    block(0.12, 0.016, 0.09, 0.8, 18),
    shard('#ffffff', '#ff8080', 0.25),
    50,
    (i) => ['#d83a48', '#ffdcc8', '#e86a70'][i % 3],
  );
  const mane = new Swarm(
    scene,
    block(0.13, 0.007, 0.007, 0.9, 10),
    new THREE.MeshStandardMaterial({ roughness: 0.6 }),
    170,
    (i) => ['#2a130a', '#5a3018', '#8a4420'][i % 3],
  );
  const strands = Array.from(
    { length: 11 },
    () =>
      new Worm(
        scene,
        flesh({ points: false, color: '#3a1c0e', rough: 0.45, coat: 0.3, bump: 0.02 }),
        24,
        8,
      ),
  );
  const skins = new Swarm(
    scene,
    curve,
    shard('#ffffff', '#ff90d0'),
    70,
    (i) => ['#7a1a5a', '#f0dcec', '#a83a86', '#fff4fa'][i % 4],
  );
  const dust = new Dust(scene, 60);
  const rocks = new Swarm(
    space,
    block(0.16, 0.12, 0.14, 0.7, 14),
    new THREE.MeshStandardMaterial({
      roughness: 0.95,
      emissive: '#ff5a10',
      emissiveIntensity: 0.05,
    }),
    200,
    (i) => ['#8a857c', '#5a5148', '#a89c8a'][i % 3],
  );
  const fluff = new Swarm(
    scene,
    block(0.05, 0.012, 0.012, 0.9, 10),
    new THREE.MeshStandardMaterial({ roughness: 0.9 }),
    260,
    (i) => ['#e08a30', '#fff1dc', '#b8601c', '#dc8a34'][i % 4],
  );

  const env = {
    day: surroundings(renderer, {
      top: '#7fb0ea',
      mid: '#ffe6c0',
      low: '#6a7030',
      cards: [
        [[-7, 8, 6], [7, 9], '#fff2dc', 12],
        [[5, 4, -9], [5, 9], '#ffd9a0', 9],
      ],
    }),
    storm: surroundings(renderer, {
      top: '#3a0a50',
      mid: '#ff3a50',
      low: '#200818',
      cards: [
        [[-8, 4, 5], [4, 12], '#ff2090', 14],
        [[8, 4, 5], [4, 12], '#20c8ff', 14],
      ],
    }),
    night: surroundings(renderer, {
      top: '#100a30',
      mid: '#6a2a90',
      low: '#0a0a14',
      cards: [
        [[-8, 3, 3], [3, 14], '#ff2aa0', 16],
        [[8, 3, 3], [3, 14], '#20d8ff', 16],
        [[0, 8, -6], [12, 2], '#ffb040', 10],
      ],
    }),
    space: surroundings(renderer, {
      top: '#050512',
      mid: '#241046',
      low: '#02020a',
      cards: [
        [[-8, 5, 7], [5, 9], '#fff0dc', 16],
        [[9, 0, -3], [3, 12], '#5080ff', 12],
      ],
    }),
  };

  /** Breathing and small nods; at beat 0 and at the end everything stands the same way. */
  const idle = (f, b, much = 1) => {
    const s = sin(b * PI) * much;
    f.bone.body.scale.set(1 - 0.018 * s, 1 + 0.028 * s, 1 - 0.018 * s);
    f.bone.head.rotation.z = 0.035 * sin(b * PI * 0.5) * much;
    for (const [n, side] of [
      ['L', -1],
      ['R', 1],
    ])
      f.bone[`ear${n}`].rotation.z =
        side * 0.09 * sin(b * PI + 0.6) * much - side * 0.09 * sin(0.6) * much;
  };
  const place = (f, [x, y, z], turn, size = 1) => {
    f.group.visible = true;
    f.group.position.set(x, y, z);
    f.group.rotation.set(0, turn, 0);
    f.group.scale.setScalar(size);
  };
  const jaws = (f, k) => {
    f.bone.jaw.rotation.x = -0.07 + 0.98 * k;
    f.bone.nose.rotation.x = -0.45 * k;
    f.bone.nose.position.y += 0.05 * k;
    f.tongue.rotation.x = 0.12 * k;
  };
  const cheeks = (f, l, r = l) => {
    f.bone.cheekL.scale.multiplyScalar(l);
    f.bone.cheekR.scale.multiplyScalar(r);
  };
  const eyes = (f, o) => {
    for (const e of f.eyes) e.set(o);
  };
  /** Legs of the horse: p counts strides. */
  const gallop = (h, p, much) => {
    const legs = [
      ['foreL', 'shinL', 0],
      ['foreR', 'shinR', 0.16],
      ['hindL', 'hockL', 0.5],
      ['hindR', 'hockR', 0.64],
    ];
    for (const [leg, low, off] of legs) {
      const a = (p + off) * TAU;
      h.bone[leg].rotation.x = -0.75 * sin(a) * much;
      h.bone[low].rotation.x =
        (leg[0] === 'f' ? 1.35 : -1.0) * max(0, cos(a)) * much * (leg[0] === 'f' ? 1 : -1);
    }
    h.bone.root.position.y += 0.3 * max(0, sin(p * TAU + 0.8)) * much;
    h.bone.root.rotation.x += 0.13 * sin(p * TAU + 0.3) * much;
    h.bone.tail.rotation.x = 0.9 * much + 0.25 * sin(p * TAU) * much;
  };
  const rider = (h) => h.front;
  const mouthOf = (f) => {
    const v = new THREE.Vector3(0, -0.02, 0.42);
    f.bone.jaw.updateWorldMatrix(true, false);
    return f.bone.jaw.localToWorld(v);
  };
  const flap = (f, b, much, up = 0) => {
    for (const [n, s] of [
      ['L', -1],
      ['R', 1],
    ]) {
      f.bone[`arm${n}`].rotation.z = s * (up + much * sin(b * TAU));
      f.bone[`hand${n}`].rotation.z = s * much * 0.6 * sin(b * TAU - 0.8);
    }
  };
  const spotOn = (f, bone, v) => {
    f.bone[bone].updateWorldMatrix(true, false);
    return f.bone[bone].localToWorld(new THREE.Vector3(...v)).toArray();
  };
  /** Threads of slime between the two jaws; k from 0 to 1. */
  const dribble = (f, k, t, size = 1) => {
    for (const [i, d] of drool.entries()) {
      if (k < 0.02 || i > 4) {
        d.set(null);
        continue;
      }
      const x = (i - 2) * 0.062;
      const a = spotOn(f, 'nose', [x, -0.14, 0.13 - x * x * 5]);
      const b = spotOn(f, 'jaw', [x * 0.9, -0.03, 0.46 - x * x * 5]);
      d.set(
        (u) => [
          mix(a[0], b[0], u) + 0.015 * sin(t * 5 + i + u * 4) * sin(u * PI),
          mix(a[1], b[1], u) - 0.1 * sin(u * PI) * k,
          mix(a[2], b[2], u),
        ],
        (u) =>
          size *
          k *
          (0.005 +
            0.011 * (2 * u - 1) ** 4 +
            0.007 * exp(-(((u - 0.3 - 0.4 * ((t * 0.7 + i * 0.3) % 1)) * 14) ** 2))),
      );
    }
  };
  /** Tongue that whips out of the mouth. */
  const lick = (f, t, long, size) => {
    if (long < 0.05) return tongue.set(null);
    const a = spotOn(f, 'jaw', [0, -0.05, 0.12]);
    const z = spotOn(f, 'jaw', [0, -0.05, 1.12]);
    const d = z.map((v, i) => (v - a[i]) / size);
    tongue.set(
      (u) => {
        const w = u * long;
        const far = max(0, w - 0.35);
        return [
          a[0] + d[0] * w + 0.42 * far * sin(u * 5.5 - t * 12),
          a[1] + d[1] * w * 0.8 + 0.34 * far * cos(u * 4.5 - t * 9) - 0.05 * far * far,
          a[2] + d[2] * w,
        ];
      },
      (u) => 0.115 * size * (1 - 0.45 * u) * Math.sqrt(max(0.0004, 1 - u ** 14)),
    );
  };
  /** The middle between the teeth, in the world. */
  const biteAt = (f) => {
    const a = f.bone.head.userData.at;
    f.bone.head.updateWorldMatrix(true, false);
    return f.bone.head.localToWorld(new THREE.Vector3(-a[0], 0.62 - a[1], 0.74 - a[2])).toArray();
  };
  /** Brings the teeth exactly to a point: bends the neck for the height and moves the body for the rest. */
  const reach = (goal, k, float = false) => {
    const f = beast.front;
    const from = biteAt(f);
    const want = mix3(from, goal, k);
    if (!float && abs(k) > 1e-4) {
      const chest = beast.bone.chest;
      const start = chest.rotation.x;
      let [lo, hi] = [start - 0.5, start + 1.5];
      for (let i = 0; i < 16; i++) {
        const mid = (lo + hi) / 2;
        chest.rotation.x = mid;
        if (biteAt(f)[1] > want[1]) lo = mid;
        else hi = mid;
      }
    }
    const now = biteAt(f);
    const p = beast.group.position;
    p.x += want[0] - now[0];
    p.z += want[2] - now[2];
    if (float) p.y += want[1] - now[1];
  };
  /** One bite at beat x: draws back, strikes, holds on, tears away. Below 0 = drawn back, 1 = teeth in it. */
  const strike = (b, x, hold = 0.3) =>
    -0.16 * bump(x - 1.1, x - 0.28, b) +
    clamp((b - x + 0.34) / 0.34) ** 2.2 * (1 - smooth(x + hold, x + hold + 0.55, b));
  /** Mouth for the same bite: wide open, and shut within one picture or two. */
  const snap = (b, x) => smooth(x - 1, x - 0.3, b) * (b < x ? 1 : hit(b - x, 16));
  const twitch = (b, much) => (rand(floor(b * 8)) - 0.5) * much * exp(-((b * 8) % 1) * 2);

  // Light of the places.
  const DAY = {
    env: env.day,
    shine: 0.75,
    exposure: 1.2,
    glow: 0.1,
    key: { from: [-5.5, 6.5, 6.5], power: 4.3, color: '#ffe9cc', size: 0.8, wide: 5, deep: 9 },
    rim: { from: [4.5, 4.6, -8], power: 8, color: '#ffc78a', size: 0.7, wide: 5, deep: 9 },
    sky: { low: '#ffdcb0', top: '#8fbcff', power: 0.3, bounce: '#6a7a30' },
    area: [0, 1, 0, 6],
  };
  function daylight(k = 0) {
    const u = sky.u;
    u.top.value.set(tone('#1568e0', '#3a0a60', k));
    u.low.value.set(tone('#ffd49a', '#ff5a3a', k));
    u.sunColor.value.set(tone('#ffe9b0', '#ff5a80', k));
    u.cloudColor.value.set(tone('#fff4ea', '#d02a80', k));
    u.sun.value.set(0.42, 0.34, -1).normalize();
    u.clouds.value = 1;
    u.stars.value = u.nebula.value = 0;
    u.power.value = 1.15 - 0.2 * k;
    scene.fog.color.set(tone('#f0e6cc', '#8a1a3a', k));
    scene.fog.near = mix(15, 9, k);
    scene.fog.far = mix(75, 60, k);
    return {
      ...DAY,
      env: k > 0.5 ? env.storm : env.day,
      shine: mix(0.75, 0.6, k),
      key: { ...DAY.key, color: tone('#ffe9cc', '#ffb8c8', k), power: mix(4.3, 4.6, k) },
      rim: { ...DAY.rim, color: tone('#ffc78a', '#30b8ff', k), power: mix(8, 11, k) },
      sky: {
        low: tone('#ffdcb0', '#ff80a0', k),
        top: tone('#8fbcff', '#8060ff', k),
        power: mix(0.3, 0.2, k),
        bounce: tone('#6a7a30', '#401020', k),
      },
    };
  }

  // --- meadow: hamster and onion. b may be below 0: that is the end of the film.
  const HAM = [1.02, 0, 0.1];
  const ONI = [-1.02, 0, -0.05];
  const START = { from: [0, 1.85, 9.6], at: [0, 1.62, 0], lens: 38, focus: 9.3, blur: 0.055 };
  const FAR = [1.75, 0, -5.6];
  function meet(b, t) {
    const look = daylight(0);
    meadow.group.visible = true;
    meadow.set({ t: t * 0.9, gust: 0.3 });
    place(ham, FAR, -0.62);
    place(oni, ONI, 0.42);
    ham.rest();
    oni.rest();
    idle(ham, b);
    idle(oni, b);
    oni.become(0);
    oni.bitten(0);
    // It only moves while nobody looks.
    const step = (from, to) => smooth(from, to, b);
    const seen = step(3, 3.25) * (1 - step(4.1, 4.4)) + step(5.8, 6) * (1 - step(6.6, 6.9));
    const way = 0.4 * step(0.9, 2.95) + 0.34 * step(4.45, 5.75) + 0.26 * step(6.9, 8);
    const walks = min(1, 1.6 * (bump(0.9, 2.95, b) + bump(4.45, 5.75, b) + bump(6.9, 8, b)));
    const want = step(6.9, 8.4);
    const jump = smooth(10.5, 10.98, b);
    const spot = mix3(FAR, HAM, way);
    const waddle = b * PI * 2;
    const stretch = step(8.2, 10.2) * (1 - jump);
    const open = b < 11 ? 0.12 * walks + 1.42 * step(8.5, 10.6) : 1.42 * hit(b - 11, 7);
    const grip = b >= 11 ? 1 : 0;
    // It tears until the slime hangs in threads.
    const pull = step(11.45, 12.1);
    const tug = grip * sin((b - 11) * TAU * 1.5) * hit(b - 11, 0.6);
    ham.group.rotation.y = b < 10.5 ? -0.62 : -1.12;
    ham.group.rotation.z = 0.13 * sin(waddle) * walks;
    ham.group.position.set(
      mix(spot[0] + (b < 10.5 ? 0 : 0.35), 0.5, jump) + 0.05 * tug + 0.42 * pull,
      0.13 * abs(sin(waddle)) * walks + 0.2 * jump,
      mix(spot[2], 0.16, jump),
    );
    ham.group.scale.set(1 + 0.08 * want, 1 + 0.1 * want, 1 + 0.08 * want);
    for (const [n, s] of [
      ['L', 1],
      ['R', -1],
    ]) {
      ham.bone[`foot${n}`].position.y += 0.16 * max(0, s * sin(waddle)) * walks;
      ham.bone[`foot${n}`].position.z += 0.16 * s * cos(waddle) * walks;
      // Little hands that already grab.
      ham.bone[`arm${n}`].rotation.x =
        (b < 10.5 ? -0.3 : 0.35) * want + 0.12 * sin(b * TAU * 2 + s) * want;
      ham.bone[`arm${n}`].rotation.y = -s * 0.3 * want;
    }
    ham.bone.body.rotation.x = 0.1 * walks + 0.08 * stretch + 0.3 * jump - 0.42 * pull;
    // The neck gets longer, so that the jaw has room.
    ham.bone.head.position.y += 0.34 * stretch + 0.1 * jump;
    ham.bone.head.rotation.x = -0.12 * stretch + 0.2 * jump;
    ham.bone.head.rotation.y = 0.75 * seen * (1 - want);
    ham.bone.head.rotation.z += twitch(b, 0.3 * step(8, 9) * (1 - grip)) + 0.22 * tug;
    ham.bone.head.scale.setScalar(1 + 0.16 * want);
    jaws(ham, open);
    ham.bone.jaw.scale.set(1 + 0.12 * open, 1 + 0.22 * open, 1 + 0.16 * open);
    ham.tongue.scale.z = 0.24 + 0.22 * step(9, 10.4) * (1 - grip);
    needles.ham(step(8.6, 9.8));
    dribble(ham, step(8.8, 9.6) * (1 - step(11, 11.2)), t);
    // Caught: it looks at the clouds and whistles.
    const mad = step(8, 9.6);
    for (const [i, e] of ham.eyes.entries())
      e.set({
        open: mix(mix(1.16, 0.8, seen), 1.2, mad),
        look: [mix(-0.3, 0.9, seen) + mad * 0.35 * sin(t * 23 + i * 2), 0.8 * seen - 0.1 * way],
        pupil: mix(mix(0.24, 0.5, seen), 0.1, mad),
        angry: -0.25 * seen + 0.2 * mad,
        red: mad,
        size: 1 + 0.07 * mad,
      });
    // The onion hums a song and then understands.
    const sees = smooth(8.1, 9, b);
    const turnsRound = seen * 0.75;
    const ouch = b >= 11 ? 1 : 0;
    oni.bone.body.rotation.z =
      0.05 * sin(b * PI * 0.5) * (1 - sees) -
      0.17 * hit(b - 11, 1.6) -
      0.2 * tug +
      twitch(b, 0.12 * smooth(12, 15, b));
    oni.bone.body.rotation.y = turnsRound + 0.3 * sees * (1 - ouch);
    oni.bone.body.rotation.x = 0.05 * sin(t * 61) * sees * (1 - ouch);
    oni.bone.top.rotation.z = 0.08 * sin(b * PI * 0.5 + 0.7) - 0.08 * sin(0.7);
    oni.bone.jaw.rotation.x =
      -0.06 +
      0.12 * max(0, sin(b * PI)) * (1 - sees) +
      0.18 * sees +
      0.55 * ouch * hit(b - 11, 0.5);
    flap(oni, b * 2, 0.5 * ouch * hit(b - 11, 0.5), 0.2 * sees + 0.9 * ouch * hit(b - 11, 0.4));
    eyes(oni, {
      open: mix(0.8, 1.2, sees),
      look: [0.9 * seen + 0.75 * sees, 0.25 * sees],
      pupil: mix(0.45, 0.12, sees),
      angry: -0.35 * sees,
      red: ouch * 0.7,
    });
    oni.bitten(ouch);
    const quake = hit(b - 11, 2.4);
    // Slime and onion skin hang between the two.
    if (grip && b < 12.2) {
      const long = (b - 11) / 1.2;
      for (const [i, d] of drool.entries()) {
        const p = spotOn(ham, 'jaw', [(i - 3) * 0.045, 0.02, 0.5]);
        const a = i * 0.9;
        const q = spotOn(oni, 'body', [
          0.55 + 0.1 * cos(a),
          0.92 + 0.2 * sin(a),
          0.32 + 0.12 * cos(a * 2),
        ]);
        d.set(
          (u) => [
            mix(p[0], q[0], u),
            mix(p[1], q[1], u) - (0.12 + 0.35 * long) * sin(u * PI) * (0.6 + rand(i)),
            mix(p[2], q[2], u) + 0.1 * sin(u * PI),
          ],
          (u) => 0.05 * (1 - 0.7 * long) * (0.3 + 0.7 * (2 * u - 1) ** 2),
        );
      }
    }
    oni.group.position.x =
      ONI[0] - 0.25 * ouch * (1 - exp(-(b - 11) * 4)) + 0.03 * sin(t * 80) * quake;
    const bang = t - timeOf(11);
    juice.burst(bang, { from: [-0.35, 1.45, 0.35], speed: 3.4, up: 3, size: 1, life: 1.6 });
    if (grip) {
      ham.tongue.scale.z = 0.24;
    }
    pieces.burst(bang, {
      from: [-0.35, 1.4, 0.35],
      speed: 2.4,
      up: 3.4,
      size: 1,
      life: 1.8,
      seed: 3,
    });
    const s = shake(t, 0.035 * quake + 0.006 * mad);
    if (b >= 12.2) {
      // It chews, and something looks out of its mouth.
      place(ham, [HAM[0], 0, HAM[2]], 0.04 * sin(b * 3));
      ham.rest();
      idle(ham, b, 2);
      for (const d of drool) d.set(null);
      const chew = 0.5 + 0.5 * sin((b - 12.2) * TAU * 2.5 + 1.4);
      const q = (b - 12.2) / 0.8;
      jaws(ham, 0.2 + 0.42 * chew);
      ham.bone.jaw.position.x += 0.05 * sin((b - 12.2) * TAU * 1.25);
      ham.bone.head.rotation.z = 0.1 * sin((b - 12.2) * TAU * 1.25);
      ham.bone.head.scale.setScalar(1.14);
      cheeks(ham, 1.5 + 0.12 * chew, 1.34 - 0.12 * chew);
      dribble(ham, 0.8, t);
      snack.group.visible = true;
      snack.set({ open: 1.2, pupil: 0.14, red: 1, look: [sin(b * 17), cos(b * 13)] });
      for (const [i, e] of ham.eyes.entries())
        e.set({
          open: i ? 1.2 : 0.75,
          look: i ? [cos(b * 11), sin(b * 11)] : [0, 0],
          pupil: i ? 0.12 : 0.6,
          red: 1,
          size: 1.08,
        });
      return {
        ...look,
        from: [HAM[0] + 0.1, 1.35, mix(4.5, 3.7, q)],
        at: [HAM[0], 1.62, 0.2],
        lens: 38,
        focus: mix(3.6, 2.8, q),
        blur: 0.05,
        tilt: 0.09 * sin(b * 4),
      };
    }
    if (b >= 8.4 && b < 10.5) {
      // What the onion sees.
      const q = smooth(8.4, 10.5, b);
      return {
        ...look,
        from: add([mix(-1.05, -0.62, q), mix(1.35, 1.2, q), mix(3.05, 2.45, q)], s),
        at: add([HAM[0] - 0.05, mix(1.6, 1.62, q), HAM[2] + 0.3], s),
        lens: mix(40, 46, q),
        focus: mix(3.1, 2.3, q),
        blur: 0.04,
        tilt: -0.14 * q,
      };
    }
    if (b >= 10.5) {
      // Close, so that nothing is spared.
      const q = smooth(10.5, 12.2, b);
      return {
        ...look,
        from: add([mix(-0.7, -0.6, q), mix(1.3, 1.4, q), mix(7.0, 6.2, q)], s),
        at: add([-0.2, 1.62, 0.1], s),
        lens: 38,
        focus: mix(6.6, 5.8, q),
        blur: 0.05,
        tilt: -0.12 * q,
      };
    }
    // The onion in front, sharp; behind it something that comes closer.
    const close = smooth(4.4, 8, b);
    return {
      ...look,
      from: add(mix3(START.from, [0.1, 1.75, 8.6], close), s),
      at: add(START.at, s),
      lens: START.lens,
      focus: mix(START.focus, 8.2, close),
      blur: 0.03,
      tilt: 0,
    };
  }
  const add = (a, b) => a.map((v, i) => v + b[i]);

  // --- the onion turns
  function turn(b, t) {
    const bad = smooth(13, 17, b) * (1 - smooth(18, 19.5, b));
    const look = daylight(0.28 * bad);
    meadow.group.visible = true;
    meadow.set({ t: t * 0.9, gust: 0.3 + 0.7 * bad });
    place(oni, [0, 0, 0], 0.05);
    oni.rest();
    idle(oni, b, 1 + bad * 2);
    const k = smooth(14.2, 18, b);
    oni.become(k, (h) => 0.35 * sin(h * 30) * (1 - h));
    oni.bitten(1 - smooth(14.2, 15.6, b));
    const done = b >= 18;
    const squeeze = bad * (0.09 * sin(b * TAU * 2) + 0.05 * sin(t * 47));
    oni.bone.root.scale.set(
      1 - squeeze + 0.16 * hit(b - 18, 4),
      1 + squeeze - 0.14 * hit(b - 18, 4),
      1 - squeeze + 0.16 * hit(b - 18, 4),
    );
    oni.bone.body.rotation.z = twitch(b, 0.3 * bad);
    oni.bone.body.rotation.y = twitch(b + 40, 0.5 * bad);
    oni.bone.head.rotation.x = -0.28 * bad;
    oni.bone.top.rotation.z = 0.3 * sin(t * 23) * bad;
    jaws(oni, done ? 0.35 + 0.5 * hit(b - 18, 1.1) : 0.12 + 0.5 * bad * (0.6 + 0.4 * sin(b * TAU)));
    flap(oni, b * (done ? 1 : 3), done ? 0.35 : 0.55 * bad, done ? 1.15 : 0.5);
    if (done) oni.bone.root.position.y = 0.55 * abs(sin((b - 18) * PI));
    const roll = b * 5;
    eyes(
      oni,
      done
        ? { open: 1.2, pupil: 0.5, look: [0, 0], angry: 0.35, size: 1.05 }
        : {
            open: 1.15 - 0.5 * abs(sin(b * 7)) * bad,
            look: [sin(roll) * bad, cos(roll) * bad],
            pupil: 0.16 + 0.2 * abs(sin(t * 19)) * bad,
            red: 0.7,
            angry: -0.3,
          },
    );
    fluff.burst(t - timeOf(17.6), {
      from: [0, 1, 0.2],
      speed: 3.2,
      up: 2,
      size: 1.3,
      life: 1.6,
      fall: 3,
    });
    const s = shake(t, 0.018 * bad + 0.05 * hit(b - 18, 4));
    const near = smooth(13, 17.5, b) * (1 - smooth(17.7, 18.2, b));
    return {
      ...look,
      from: add([mix(2.1, -0.35, smooth(13, 17, b)), mix(1.35, 1.2, near), mix(6.6, 5.0, near)], s),
      at: add([0, mix(1.6, 1.4, near), 0], s),
      lens: 40,
      focus: mix(5.8, 4.3, near),
      blur: 0.045,
      tilt: 0.1 * sin(b * 1.3) * bad,
    };
  }

  // --- the last thing the horse sees
  function horsesView(b, t) {
    const look = daylight(0);
    meadow.group.visible = true;
    meadow.set({ t: t * 0.9, gust: 0.45 });
    const q = (b - 22.6) / 1.4;
    const open = 0.12 + 0.66 * smooth(22.8, 23.6, b);
    place(oni, [0.05, 0, mix(-0.5, 0, q)], 0.05 * sin(b * 9), 1);
    oni.rest();
    oni.become(1);
    oni.bitten(0);
    jaws(oni, open);
    oni.bone.jaw.scale.set(1 + 0.12 * open, 1 + 0.22 * open, 1 + 0.16 * open);
    oni.bone.head.rotation.x = -0.1 * open;
    oni.bone.head.rotation.z = twitch(b, 0.3 * q);
    oni.bone.body.scale.set(1 - 0.04 * q, 1 + 0.08 * q, 1 - 0.04 * q);
    oni.tongue.scale.z = 0.2;
    needles.oni(smooth(22.7, 23.3, b));
    dribble(oni, smooth(22.8, 23.3, b), t);
    flap(oni, b * 2, 0.35, 1.1 * q);
    for (const [i, x] of oni.eyes.entries())
      x.set({
        open: 1.2,
        pupil: mix(0.4, 0.1, q),
        red: q,
        angry: 0.3,
        look: [0.3 * q * sin(t * 25 + i * 2), 0.15],
        size: 1 + 0.08 * q,
      });
    const s = shake(t, 0.008 * q);
    return {
      ...look,
      from: add([mix(-0.25, 0.1, q), mix(1.15, 0.9, q), mix(3.4, 2.35, q)], s),
      at: add([0.03, mix(1.0, 0.92, q), 0.2], s),
      lens: mix(40, 48, q),
      focus: mix(3.0, 1.75, q),
      blur: 0.04,
      tilt: 0.15 * q,
    };
  }

  // --- the horse
  const NEAR_HORSE = [0.85, 0, -0.6];
  function meetHorse(b, t) {
    if (b >= 22.6 && b < 24) return horsesView(b, t);
    const close = b >= 24 && b < 27.4;
    const k = smooth(27.6, 31.6, b);
    const mad = smooth(25.2, 31, b);
    const look = daylight(mad);
    sky.u.swirl.value = mad * mad * 1.6;
    meadow.group.visible = true;
    meadow.set({ t: t * (0.9 + mad), gust: 0.45 + mad, dead: smooth(28, 32, b) * 0.7 });
    place(beast, close ? [-0.35, 0, -0.6] : NEAR_HORSE, close ? -0.42 : -0.72);
    beast.rest();
    rider(beast).rest();
    beast.become(k, (h) => 0.3 * sin(h * 26) * (1 - h));
    beast.bitten(b >= 25.2 ? 1 - smooth(28.6, 29.6, b) : 0, smooth(26.6, 28.4, b));
    const proud = 1 - smooth(22, 22.6, b);
    const scared = b >= 24 ? 1 - smooth(28.5, 30, b) : 0;
    // The neck is thrown away from the teeth, and pulled back by them.
    const held = b >= 25.2 ? 1 - smooth(25.75, 25.95, b) : 0;
    const tug = held * sin((b - 25.2) * TAU * 2);
    const hurt = smooth(25.2, 25.4, b) * (1 - smooth(28.4, 29.5, b));
    beast.bone.neck.rotation.y = 0.35 * sin((b - 20) * 0.9) * proud + 0.2 * scared * (1 - hurt);
    beast.bone.neck.rotation.z = 0.07 * hurt + 0.08 * tug;
    beast.bone.neck.rotation.x = -0.1 * proud - 0.12 * hurt;
    beast.bone.head.rotation.x = 0.12 * sin(b * PI) * proud - 0.22 * hurt;
    beast.bone.head.rotation.y = 0.35 * scared - 0.2 * hurt;
    beast.bone.head.rotation.z =
      0.12 * sin((b - 20) * 1.4) * proud + 0.16 * hurt + 0.06 * sin(t * 60) * hurt;
    beast.bone.tail.rotation.z = 0.35 * sin(b * PI);
    beast.bone.jaw.rotation.x = -0.02 + 0.3 * scared + 0.4 * hurt + 0.2 * mad * abs(sin(b * 9));
    beast.uniforms.wind.value.set(-0.35 + 0.25 * sin(t * 5), 0.25 + 0.15 * sin(t * 7), -0.35);
    eyes(beast, {
      open: mix(0.72, 1.2, min(1, scared + mad)),
      size: 1 + 0.14 * hurt,
      look: [0.75 * scared * (1 - hurt) + 0.4 * hurt * sin(t * 31), -0.35 * scared],
      pupil: mix(0.55, 0.14, scared),
      red: scared,
      angry: -0.4 * scared,
    });
    // It rears up when it is bitten.
    const rear = smooth(25.2, 26, b) * (1 - smooth(28, 29, b)) * (close ? 0.3 : 1);
    beast.bone.body.rotation.x = -0.42 * rear + twitch(b, 0.22 * mad);
    beast.bone.body.rotation.z = twitch(b + 70, 0.25 * mad);
    beast.bone.root.position.y = 0.12 * rear + 0.05 * abs(sin(b * TAU)) * mad;
    for (const [n, s] of [
      ['L', 0],
      ['R', 1.7],
    ]) {
      beast.bone[`fore${n}`].rotation.x =
        -0.9 * rear + 0.5 * rear * sin(b * TAU + s) + 0.12 * sin(b * TAU * 2 + s) * mad;
      beast.bone[`shin${n}`].rotation.x = 1.3 * rear;
      beast.bone[`hind${n}`].rotation.x = 0.42 * rear;
    }
    const swell = mad * (0.07 * sin(b * TAU * 2) + 0.04 * sin(t * 51));
    beast.bone.body.scale.set(1 + swell, 1 - swell * 0.6, 1 + swell);
    const f = rider(beast);
    jaws(f, 0.3 + 0.5 * abs(sin(b * 6)));
    eyes(f, { open: 1.2, look: [sin(b * 9), cos(b * 9)], pupil: 0.25, red: 1, angry: 0.3 });
    flap(f, b * 2, 0.5, 0.3);

    // Behind its back somebody hops closer.
    const wasBit = b >= 25.2;
    if (b >= 21 && b < 22.6) {
      const hop = (b - 21) / 1.6;
      place(
        oni,
        [mix(3.1, 1.85, hop), 0.5 * abs(sin(hop * PI * 2)), mix(0.1, 0.5, hop)],
        -0.75,
        0.92,
      );
      oni.rest();
      oni.become(1);
      oni.bitten(0);
      idle(oni, b);
      jaws(oni, 0.1 + 0.2 * hop);
      flap(oni, b, 0.3, 0.3);
      oni.bone.root.scale.set(1, 1 + 0.1 * sin(hop * TAU * 2), 1);
      eyes(oni, { open: 1.2, pupil: 0.24, angry: 0.65, red: 0.5 });
    } else if (b >= 24 && b < 29) {
      const hole = spotOn(
        beast,
        'neck',
        NECK.map((v, i) => v - beast.bone.neck.userData.at[i]),
      );
      const fly = clamp((b - 24) / 1.2);
      const pull = smooth(25.75, 26.25, b);
      const gone = smooth(27.5, 28.9, b);
      const chewing = b >= 26.3 && b < 27.4;
      const size = 0.92 * max(0.02, 1 - gone);
      place(oni, [0, 0, 0], close ? -0.98 + 0.45 * pull : -1.9, size);
      oni.rest();
      oni.become(1);
      oni.bitten(0);
      idle(oni, b);
      const open = !wasBit
        ? 0.35 + 0.5 * smooth(0, 0.55, fly)
        : held
          ? 0.12 + 0.5 * hit(b - 25.2, 12)
          : 0.14 + 0.14 * sin(b * TAU * 2);
      jaws(oni, open);
      oni.bone.jaw.scale.set(1 + 0.1 * open, 1 + 0.18 * open, 1 + 0.14 * open);
      needles.oni(1);
      flap(oni, b * 2, wasBit ? 0.2 : 0.5, wasBit ? 0.7 : 1.3);
      const flat = bump(24, 25.1, b);
      oni.bone.root.scale.set(1 - 0.08 * flat, 1 - 0.1 * flat, 1 + 0.22 * flat);
      oni.group.rotation.z = 0.35 * flat + 0.2 * tug;
      oni.group.rotation.x = -0.15 * pull;
      if (wasBit) cheeks(oni, 1.25 + 0.25 * pull, 1.2 + 0.2 * pull);
      eyes(oni, {
        open: held ? 0.75 : 1.2,
        pupil: 0.12,
        angry: 0.8,
        red: 1,
        look: [0, held ? 0.4 : 0],
        size: 1.06,
      });
      for (const n of ['L', 'R'])
        oni.bone[`foot${n}`].rotation.x = 0.2 + 0.25 * sin(b * TAU * 2 + (n === 'L' ? 0 : 2));
      // The teeth fly in a bow to the exact place where the hole will be.
      const from = [2.7, 1.0, 0.7];
      const e = fly ** 1.7;
      const target = mix3(from, add(hole, [0.05, 0, 0.03]), e);
      target[1] += 0.75 * sin(e * PI) * (1 - e * 0.5);
      if (wasBit) {
        const away = add(hole, [1.05, 0.12, 0.5]);
        for (let i = 0; i < 3; i++)
          target[i] = mix(target[i], away[i], pull) + (i ? 0 : 0.07 * tug);
      }
      if (!close)
        for (let i = 0; i < 3; i++) target[i] = mix(hole[i] + [0.25, 0.15, 0.2][i], hole[i], gone);
      const teeth = biteAt(oni);
      for (const [i, axis] of ['x', 'y', 'z'].entries())
        oni.group.position[axis] += target[i] - teeth[i];
      if (!wasBit) dribble(oni, 0.9, t);
      // Slime and mane between the teeth and the hole.
      if (wasBit && b < 26.3) {
        const long = (b - 25.2) / 1.1;
        for (const [i, d] of [...drool, ...strands].entries()) {
          const hair = i >= drool.length;
          const p = spotOn(oni, 'jaw', [((i % 7) - 3) * 0.045, 0.03, 0.44]);
          const a = i * 1.3;
          const q = add(hole, [0.02, 0.2 * sin(a), 0.2 * cos(a)]);
          d.set(
            (u) => [
              mix(p[0], q[0], u),
              mix(p[1], q[1], u) - (0.05 + 0.34 * long) * sin(u * PI) * (0.5 + rand(i)),
              mix(p[2], q[2], u) + 0.12 * sin(u * PI + i),
            ],
            (u) => (hair ? 0.012 : 0.05 * (1 - 0.65 * long) * (0.3 + 0.7 * (2 * u - 1) ** 2)),
          );
        }
      }
      if (chewing) {
        // It turns to us and chews, the mane hangs out of its mouth.
        const chew = 0.5 + 0.5 * sin((b - 26.3) * TAU * 2);
        place(oni, [0.72, 1.05, 1.15], -0.12 + 0.05 * sin(b * 5), 0.92);
        jaws(oni, 0.16 + 0.34 * chew);
        oni.bone.jaw.position.x += 0.05 * sin((b - 26.3) * TAU);
        oni.bone.head.rotation.z = 0.12 * sin((b - 26.3) * TAU);
        for (const d of drool) d.set(null);
        dribble(oni, 0.7, t);
        for (const [i, d] of strands.entries()) {
          const x = (i - (strands.length - 1) / 2) * 0.045;
          const p = spotOn(oni, 'jaw', [x, 0.02, 0.42 - x * x * 4]);
          const l = 0.3 + 0.3 * rand(i * 3);
          d.set(
            (u) => [
              p[0] + x * u * 1.4 + 0.1 * u * u * sin(t * 14 + i),
              p[1] + 0.06 * sin(u * 3) - l * u * u,
              p[2] + 0.2 * sin(u * 2.2),
            ],
            (u) => 0.016 * (1 - 0.8 * u),
          );
        }
      }
    }
    const bang = t - timeOf(25.2);
    if (b < 27.4) {
      const at25 = spotOn(
        beast,
        'neck',
        NECK.map((v, i) => v - beast.bone.neck.userData.at[i]),
      );
      steak.burst(bang, {
        from: at25,
        speed: 2.3,
        up: 2.6,
        size: 0.9,
        life: 1,
        seed: 9,
        way: [0.8, 0.3, 1.2],
      });
      mane.burst(bang, {
        from: at25,
        speed: 2.8,
        up: 3,
        size: 1.3,
        life: 1,
        seed: 3,
        fall: 5,
        way: [0.4, 0.3, 0.9],
      });
    }
    fluff.burst(t - timeOf(31.4), {
      from: [0, 2.2, 0.5],
      speed: 5,
      up: 3,
      size: 1.6,
      life: 1.5,
      fall: 5,
      seed: 2,
    });
    const s = shake(t, 0.075 * hit(b - 25.2, 2.5) + 0.04 * mad);
    // Portrait like an advertisement, then the whole disaster.
    if (b < 21) {
      const q = b - 20;
      return {
        ...look,
        from: [mix(-3.4, -2.2, q), mix(2.75, 3.0, q), 4.9],
        at: [mix(0.1, -0.05, q), 3.15, 0.35],
        lens: 36,
        focus: 4.5,
        blur: 0.04,
        area: [0, 1.6, 0, 6],
      };
    }
    if (close && b < 26.3) {
      const q = (b - 24) / 2.3;
      const punch = hit(b - 25.2, 3);
      return {
        ...look,
        from: add([mix(0.3, 0.75, q), mix(2.2, 2.35, q), mix(7.7, 7.2, q)], s),
        at: add([mix(-0.12, -0.2, q), 2.62, 0], s),
        lens: 42 - 4 * punch,
        focus: mix(7.3, 6.8, q),
        blur: 0.035,
        tilt: -0.1 * q + 0.04 * punch,
        area: [0, 2, 0, 5],
      };
    }
    if (close) {
      const q = (b - 26.3) / 1.1;
      return {
        ...look,
        from: add([0.35, 2.0, mix(5.6, 5.1, q)], s),
        at: add([0.3, 2.25, 0.4], s),
        lens: 42,
        focus: mix(3.7, 3.2, q),
        blur: 0.035,
        tilt: 0.08 * sin(b * 4),
        area: [0, 2, 0, 5],
      };
    }
    const near = smooth(27.4, 31.5, b);
    return {
      ...look,
      from: add(mix3([-1.2, 1.9, 10.4], [-1.5, 1.6, 9.6], near), s),
      at: add(mix3([0.0, 2.2, 0], [0.1, 2.75, 0.2], near), s),
      lens: 44,
      focus: mix(9.8, 8.4, near),
      blur: 0.05,
      tilt: 0.13 * sin(b * 1.1) * mad,
      area: [0, 1.6, 0, 6],
    };
  }

  /** Fire in the eyes, wind in the hair: the honse as it is from the drop on. */
  function raging(b, t, { open, stride = b * 0.75, much = 1, size = 1, spin = 0, look = [0, 0] }) {
    beast.rest();
    const f = rider(beast);
    f.rest();
    beast.become(1);
    gallop(beast, stride, much);
    const p = pulse(b);
    f.bone.body.scale.set(1 + 0.06 * p, 1 - 0.05 * p, 1 + 0.06 * p);
    f.bone.head.rotation.z = 0.12 * sin(b * PI);
    for (const [n, s] of [
      ['L', -1],
      ['R', 1],
    ])
      f.bone[`ear${n}`].rotation.z = s * 0.35 * p;
    beast.rider.rotation.y = spin;
    // The needles only come out for a bite.
    needles.beast(smooth(0.35, 0.8, open));
    jaws(f, open * 1.15);
    f.bone.jaw.scale.setScalar(1 + 0.3 * open);
    f.tongue.scale.z = 0.24 + 0.16 * open;
    f.tongue.rotation.y = 0.35 * sin(b * TAU) * open;
    cheeks(f, 1 + 0.14 * p);
    flap(f, b, 0.6 * much + 0.2, 0.6);
    eyes(f, {
      open: 1.2,
      pupil: 0.2 + 0.1 * p,
      red: 1,
      angry: 0.75,
      look,
      size: 1.04 + 0.05 * p,
    });
    f.uniforms.wind.value.set(0.25 * sin(t * 21), 0.35, -0.55);
    for (const [i, x] of f.shoots.entries()) x.rotation.x = -0.35 + 0.2 * sin(t * 17 + i);
    beast.uniforms.wind.value.set(0.3 * sin(t * 13), 0.6, -0.5);
    beast.group.scale.setScalar(size);
    return f;
  }
  /** Magenta from one side, blue from the other, breathing with the beat; never a flash. */
  const rave = (b, look, much = 1) => {
    const a = 0.5 + 0.5 * sin(b * PI * 0.5);
    look.key = {
      ...look.key,
      color: tone('#ffb0cc', '#ffe2b4', a),
      power: look.key.power * (1 + 0.18 * pulse(b) * much),
    };
    look.rim = { ...look.rim, color: tone('#20b8ff', '#8a40ff', a) };
    look.glow = 0.16;
    look.split = 0.012 + 0.012 * pulse(b);
    return look;
  };

  /** The lamps walk along with the honse. */
  const follow = (look, z) => {
    for (const lamp of ['key', 'rim']) {
      const { from } = look[lamp];
      look[lamp] = { ...look[lamp], from: [from[0], from[1], from[2] + z], at: [0, 2, z] };
    }
    return look;
  };

  // What gets eaten in the meadow and where the teeth meet it.
  const RUNNERS = [
    [-1.25, 3.2, 0.72],
    [1.3, 3.4, 0.7],
    [0.5, 5.0, 0.66],
    [-0.55, 5.4, 0.62],
    [1.15, 6.6, 0.6],
    [-0.15, 7.2, 0.58],
  ];
  const panic = (f, b, i) => {
    f.rest();
    f.run(b * TAU * 1.25 + i * 1.9, 1);
    f.bone.root.position.y = 0.16 * abs(sin(b * TAU * 1.25 + i * 1.9));
    f.bone.body.rotation.z = 0.12 * sin(b * TAU * 1.25 + i * 1.9);
    f.bone.body.rotation.x = 0.16;
    flap(f, b * 2 + i * 0.3, 0.5, 0.75);
    eyes(f, { open: 1.2, pupil: 0.2, look: [0.5 * sin(b * 3 + i), 0.3], angry: -0.4 });
    f.bitten(9);
  };
  function reveal(b, t) {
    const look = rave(b, daylight(1));
    sky.u.swirl.value = 1.6 + (b - 32) * 0.16;
    meadow.group.visible = true;
    meadow.set({ t: t * 2, gust: 1.5, dead: 0.5 });
    if (b < 37) {
      const roar = b < 32.6 ? smooth(32, 32.35, b) : 0.5 + 0.4 * abs(sin(b * PI));
      place(beast, [0, 0, 0], -0.5 + 0.2 * smooth(32, 37, b));
      // The head goes round once, like a screw.
      const f = raging(b, t, { open: roar, much: 0.2, spin: TAU * smooth(34.3, 35.2, b) });
      beast.bone.body.rotation.x = -0.1;
      lick(f, t, 1.7 * smooth(32.3, 32.9, b) * (1 - smooth(33.7, 34.1, b)), 1.42);
      const s = shake(t, 0.045 * hit(b - 32, 0.9) + 0.012);
      const near = smooth(32, 36.5, b);
      return {
        ...look,
        from: add([mix(-1.5, 0.9, near), mix(1.5, 1.9, near), mix(8.2, 10.4, near)], s),
        at: add([0, mix(2.7, 2.75, near), 0.4], s),
        lens: 48,
        focus: mix(6.4, 8.6, near),
        blur: 0.045,
        tilt: 0.07 * sin(b * PI * 0.5),
        area: [0, 1.8, 0, 6],
      };
    }
    if (b < 40) {
      // Everybody runs towards us, the honse behind them.
      const q = (b - 37) / 3;
      const z = mix(-10, -4.5, q);
      follow(look, z + 5);
      place(beast, [0, 0, z], 0.08 * sin(b * PI));
      const f = raging(b, t, { open: 0.5 + 0.4 * abs(sin(b * PI * 0.5)), look: [0, -0.5] });
      beast.bone.chest.rotation.x += 0.24;
      lick(f, t, 1.2, 1.42);
      for (const [i, v] of herd.entries()) {
        const [x, dz, size] = RUNNERS[i];
        place(v, [x + 0.12 * sin(b * 2 + i), 0, z + dz - 0.5 * q], 0.2 * sin(b * 2 + i), size);
        panic(v, b, i);
      }
      const step = (b * 0.75) % 1;
      rubble.burst(step * 0.42, {
        from: [0, 0.1, z - 0.3],
        speed: 2.4,
        up: 2.4,
        size: 0.7,
        seed: floor(b * 0.75),
        life: 0.45,
      });
      dust.puff([[step * 0.42, [0, 0, z], 1.6, 1.0, 0.5]], '#e07a9a');
      const s = shake(t, 0.035);
      return {
        ...look,
        from: add([mix(1.1, -0.7, q), 2.1, z + 12.6], s),
        at: add([0, mix(2.0, 2.1, q), z + 1.5], s),
        lens: 46,
        focus: mix(6.6, 6.2, q),
        blur: 0.03,
        tilt: 0.06 * sin(b * PI * 0.5),
        area: [0, 1.5, z + 3, 7],
      };
    }
    return snackTime(b, t, look);
  }

  /** Close: first the apple loses its upper half, then the pear goes down whole. */
  function snackTime(b, t, look) {
    const second = b >= 42.2;
    const x = second ? 43 : 41;
    const v = herd[second ? 1 : 0];
    const size = 1.25;
    const spot = [0.85, 0, 0.55];
    const line = second ? 1.12 : 0.86;
    const goal = [spot[0] - 0.12, line * size + 0.12, spot[2] - 0.08];
    const since = b - x;
    place(beast, [-1.45, 0, -1.3], 0.78);
    const swallow = second ? smooth(44.1, 44.6, b) : 0;
    const open = max(0.06, snap(b, x), second ? 0.75 * bump(43.7, 44.55, b) : 0);
    const f = raging(b, t, { open, much: 0.06, look: [0.1, since < 0.2 ? -0.7 : 0.1] });
    beast.bone.chest.rotation.x -= 0.1;
    // With the pear in its mouth it throws the head back.
    const up = second ? smooth(43.35, 44, b) : 0;
    reach(goal, strike(b, x, second ? 0.3 : 0.38));
    f.bone.head.rotation.x -= 0.35 * up * (1 - swallow);
    const chew =
      (second ? smooth(44.6, 44.8, b) : smooth(41.9, 42, b)) * (0.5 + 0.5 * sin(b * TAU * 2));
    f.bone.jaw.rotation.x += 0.2 * chew;
    if (since > 0) cheeks(f, 1 + 0.3 * smooth(0.1, 0.5, since), 1 + 0.25 * smooth(0.1, 0.5, since));
    // The fruit is pressed together before the skin gives way.
    place(v, spot, -0.42, size);
    v.rest();
    const squash =
      0.2 * hit(since, 5) * cos(since * 14) * (since > 0 ? 1 : 0) +
      0.1 * clamp((since + 0.12) / 0.12) * (since < 0 ? 1 : 0);
    v.bone.root.scale.set(1 + squash * 0.7, 1 - squash, 1 + squash * 0.7);
    if (since < 0) {
      flap(v, b * 2, 0.35, 0.95);
      v.bone.body.rotation.x = -0.2 * smooth(x - 1, x - 0.2, b);
      v.bone.body.rotation.z = 0.03 * sin(t * 70);
      eyes(v, { open: 1.2, pupil: 0.12, look: [-0.6, 0.9], angry: -0.5, red: 0.4 });
      v.bitten(9);
    } else {
      v.bitten(line);
      if (!second) {
        // Half an apple: the legs do not know it yet.
        const go = smooth(0.25, 1.2, since);
        v.group.position.x += 0.1 * go;
        v.group.position.z += 0.8 * go;
        v.group.rotation.y += 0.9 * go;
        v.run(b * TAU * 1.5, go);
        flap(v, b * 2, 0.4, 0.4);
        v.bone.body.rotation.z = 0.2 * sin(b * TAU * 1.5) * go;
      } else {
        const a = biteAt(f);
        const hang = smooth(43.15, 43.4, b);
        const home = [spot[0], 0, spot[2]];
        const at = [a[0], a[1] - line * size * (1 - swallow * 0.6) + 0.1, a[2]];
        v.group.position.set(...mix3(home, at, hang));
        v.group.rotation.z = 0.25 * sin(b * TAU) * hang * (1 - swallow);
        v.group.scale.setScalar(max(0.001, size * (1 - swallow)));
        v.group.visible = swallow < 0.97;
        v.run(b * TAU * 1.6, hang);
        flap(v, b * 2.5, 0.6, 0.5);
      }
    }
    const sec = t - timeOf(x);
    juice.spray(sec, {
      from: goal,
      dir: [0.5, 0.75, 0.65],
      speed: 7,
      wide: 0.9,
      size: 1.1,
      seed: x,
      life: 0.75,
    });
    pulp.burst(sec, {
      from: goal,
      speed: 2.6,
      up: 3,
      size: 1,
      seed: x,
      life: 1.1,
      way: [0.6, 0.5, 1.2],
    });
    const s = shake(t, 0.06 * hit(since, 3.5));
    const q = second ? (b - 42.2) / 2.8 : (b - 40) / 2.2;
    const punch = hit(since, 3);
    return {
      ...look,
      key: { ...look.key, from: [-3.5, 6, 8] },
      rim: { ...look.rim, color: '#5080ff' },
      from: add([mix(1.7, 1.1, q), second ? 0.75 : 1.15, mix(8.5, 8.0, q)], s),
      at: add([0.1, second ? mix(2.1, 2.4, smooth(43.2, 44, b)) : 2.1, 0], s),
      lens: 45 - 3.5 * punch,
      focus: 7.5,
      blur: 0.05,
      tilt: (second ? -0.07 : 0.07) + 0.03 * punch,
      area: [0, 1.4, 0, 4.5],
    };
  }

  // --- the city
  const NIGHT = {
    env: env.night,
    shine: 0.9,
    exposure: 1.05,
    key: { from: [-6, 7, 8], power: 5, color: '#ff4aa0', size: 0.8, wide: 11, deep: 14 },
    rim: { from: [6, 5, -7], power: 12, color: '#20c8ff', size: 0.8, wide: 11, deep: 14 },
    sky: { low: '#a040c0', top: '#3040a0', power: 0.2, bounce: '#30183a' },
  };
  function town(b, t) {
    const look = rave(b, { ...NIGHT });
    const u = sky.u;
    u.top.value.set('#140638');
    u.low.value.set('#ff4a60');
    u.cloudColor.value.set('#b02a90');
    u.sunColor.value.set('#ff50a0');
    u.swirl.value = 1 + (b - 40) * 0.08;
    u.clouds.value = 1;
    u.stars.value = 0.6;
    u.nebula.value = 0;
    u.power.value = 0.8;
    scene.fog.color.set('#4a1450');
    scene.fog.near = 9;
    scene.fog.far = 48;
    city.group.visible = true;

    if (b < 52) return demolish(b, t, look);
    const z = mix(-6, -0.8, smooth(52, 55, b));
    follow(look, z);
    place(beast, [0, 0, z], 0.05 * sin(b * PI));
    const f = raging(b, t, { open: 0.35 + 0.65 * smooth(53.4, 54.6, b), much: 0.75 });
    // It bends down and opens over us.
    beast.bone.chest.rotation.x = 0.34 * smooth(53, 55.4, b);
    const m = mouthOf(f);
    lick(f, t, 1.6 * smooth(52, 52.5, b) * (1 - smooth(53, 53.6, b)), 1.42);
    city.set({
      b,
      place: (h, o, i) => {
        // Houses next to it are ripped out of the ground and fly into the mouth.
        const speed = 1.73;
        const late = (z - h.z + 3.4 - rand(i * 3.3) * 2.2) / speed;
        if (abs(h.x) > 5 || h.z > z + 5) {
          o.scale.y *= 1 + 0.03 * pulse(b);
          return;
        }
        const k = clamp(late / 1.15);
        if (k <= 0) return;
        const e = k * k;
        const swing = sin(k * PI) * 1.2;
        o.position.set(mix(h.x, m.x, e), mix(0, m.y - 0.3, e) + swing, mix(h.z, m.z, e));
        o.rotation.set(k * 5 * (rand(i) - 0.3), k * 7, -Math.sign(h.x) * k * 2.5);
        o.scale.multiplyScalar(max(1e-4, k >= 1 ? 0 : 1 - 0.86 * e));
      },
      drive: (o, i) => {
        const side = i % 2 ? 0.62 : -0.62;
        const home = [side + (rand(i * 2.3) - 0.5) * 0.35, 0, -20 + ((i * 0.377) % 1) * 30];
        o.rotation.y = i % 2 ? PI : 0;
        const late = (z - home[2] + 5.4 - rand(i * 3.3) * 2) / 2.5;
        const k = clamp(late / 1.1);
        const e = k * k * k;
        const a = k * 9 + i;
        const r = sin(k * PI) * 1.1;
        o.position.set(
          mix(home[0], m.x, e) + cos(a) * r,
          mix(0, m.y, e) + max(0, sin(k * PI)) * 1.3 + sin(a) * r * 0.5,
          mix(home[2], m.z, e),
        );
        o.rotation.set(k * 9 * rand(i), o.rotation.y + k * 8, k * 7 * rand(i * 5));
        o.scale.multiplyScalar(max(1e-4, k >= 1 ? 0 : 1 - 0.5 * e));
      },
    });
    const s = shake(t, 0.035 + 0.05 * pulse(b));
    // Into the mouth.
    const into = smooth(54, 56, b);
    const goal = [m.x, m.y + 0.32, m.z + mix(1.9, 0.1, into)];
    return {
      ...look,
      from: add(
        mix3([0.3, 0.45, 7.2], goal, smooth(53, 55.7, b)),
        s.map((v) => v * (1 - into)),
      ),
      at: mix3([0, 2.8, z], [m.x, m.y + 0.25, m.z - 1], smooth(53, 55, b)),
      lens: mix(58, 78, into),
      focus: mix(5, 1.4, into),
      blur: 0.02,
      tilt: 0.25 * sin((b - 52) * 0.9),
      area: [0, 2, z + 1, 6],
      exposure: 1.05 * (1 - 0.6 * smooth(55.3, 55.95, b)),
    };
  }

  // A house in the way. What happens to it is worked out once, before the film starts.
  const TOWER = [1.5, 0, -1.3];
  const tower = new Tower(city.group, {
    wide: 1.6,
    high: 6.2,
    parts: [5, 19, 5],
    place: TOWER,
    beat: city.u.beat,
  });
  const BITES = [
    [47, [TOWER[0] - 0.62, 3.0, TOWER[2] + 0.25], 0.95],
    [49, [TOWER[0] - 0.45, 1.45, TOWER[2] + 0.35], 0.85],
    [51, [TOWER[0] - 0.2, 0.95, TOWER[2] + 0.6], 0.8],
  ];
  const HEAD_AT = [-0.95, 3.15, -1.15];
  const headAt = (b) => {
    let p = HEAD_AT;
    for (const [x, goal] of BITES)
      p = mix3(p, [goal[0] - 0.95, goal[1] + 0.25, goal[2] - 0.35], max(0, strike(b, x)));
    return p;
  };
  const crashAt = timeOf(47);
  const far = (a, c) => hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2]);
  const fall = simulate(
    tower.home.map((h, i) => {
      const half = tower.half[i];
      const [, goal, size] = BITES[0];
      const d = far(h, goal);
      if (d < size) return { p: [i % 30, -60 - floor(i / 30), 0], half, at: 99 };
      const above = h[1] > goal[1] - 0.1;
      if (above) {
        // The upper part tips over as one piece until it hits something.
        const y = h[1] - goal[1];
        return {
          p: h,
          half,
          at: 0.02 + 0.03 * rand(i),
          v: [-0.32 * y, 0, 0.42 * y],
          w: [0.42, 0, 0.32],
        };
      }
      const k = max(0, 1.75 - d);
      const out = h.map((v, c) => ((v - goal[c]) / d) * k * 3.4);
      return {
        p: h,
        half,
        at: k > 0.25 ? 0.01 : 99,
        v: [out[0], out[1] + 1.2 * k, out[2] + 1.4 * k],
        w: out,
      };
    }),
    {
      seconds: timeOf(52) - crashAt + 0.05,
      balls: (s) => {
        const p = headAt(beatOf(crashAt + s));
        return [
          [...p, 1.15],
          [p[0] - 0.9, p[1] - 1.1, p[2] - 0.5, 0.85],
        ];
      },
    },
  );
  // Which piece goes down with which bite.
  const probe = new THREE.Object3D();
  const eaten = tower.home.map((h, i) => {
    if (far(h, BITES[0][1]) < BITES[0][2]) return crashAt;
    for (const [x, goal, size] of BITES.slice(1)) {
      fall(i, timeOf(x) - crashAt, probe);
      if (far(probe.position.toArray(), goal) < size) return timeOf(x);
    }
    return 99;
  });
  function demolish(b, t, look) {
    const x = BITES.reduce((a, [n]) => (b >= n - 1.2 ? n : a), 47);
    const goal = BITES.find(([n]) => n === x)[1];
    const comes = 1 - smooth(44.3, 46.3, b);
    place(beast, [-1.55 - 4.4 * comes, 0, TOWER[2] - 1.0], 0.82);
    const open = max(0.06, 0.6 * comes, ...BITES.map(([n]) => snap(b, n)));
    const f = raging(b, t, {
      open,
      much: 0.05 + 0.95 * comes,
      look: [0, -0.35 * smooth(47.6, 48.4, b)],
    });
    beast.bone.chest.rotation.x -= 0.1;
    reach(goal, strike(b, x));
    const since = b - x;
    if (b > 47) cheeks(f, 1.32, 1.28);
    if (b > 47.5) f.bone.jaw.rotation.x += 0.17 * (1 - open) * abs(sin(b * TAU));
    // The house lands on its head.
    const bonk = hit(b - 48.4, 2.2);
    f.bone.body.scale.y *= 1 - 0.12 * bonk * abs(cos((b - 48.4) * 6));
    const now = t - crashAt;
    for (const [i, bone] of tower.bones.entries()) {
      if (now <= 0) {
        bone.position.set(...tower.home[i]);
        bone.quaternion.identity();
      } else fall(i, now, bone);
      bone.scale.setScalar(t >= eaten[i] ? 1e-4 : 1);
      if (now <= 0) bone.scale.setScalar(1);
    }
    tower.group.visible = true;
    city.set({
      b,
      place: (h, o, i) => {
        // Room for the giant and the camera.
        if ((h.z > -4.6 && abs(h.x) < 9) || (h.z > -7 && abs(h.x) < 2.2)) o.scale.setScalar(1e-4);
        o.position.y = 0.03 * pulse(b + rand(i));
      },
      drive: (o, i) => {
        const row = i % 2 ? 1 : -1;
        o.position.set(
          -9 + ((i * 0.618) % 1) * 18 + row * t * 0.6,
          0,
          -3.4 + row * 0.3 - (i > 40 ? 40 : 0),
        );
        o.rotation.y = (row * PI) / 2;
        if (abs(o.position.x) > 9) o.scale.setScalar(1e-4);
      },
    });
    const last = [...BITES].reverse().find(([n]) => b >= n);
    if (last) {
      rubble.burst(t - timeOf(last[0]), {
        from: last[1],
        speed: 3.2,
        up: 2.4,
        size: 0.8,
        life: 0.95,
        seed: last[0],
        way: [0.3, 0.4, 1.6],
      });
      dust.puff(
        [
          [t - timeOf(last[0]), [last[1][0] + 0.3, last[1][1] - 0.4, last[1][2]], 1.3, 0.9, 0.42],
          [t - timeOf(48.6), [TOWER[0], 0, TOWER[2] + 0.4], 2.4, 1.3, 0.42],
        ],
        '#b88aa0',
      );
    }
    const s = shake(t, 0.012 + 0.075 * hit(since, 3) + 0.05 * bonk);
    const q = (b - 45) / 7;
    return {
      ...look,
      from: add([mix(0.9, -0.3, q), mix(1.0, 1.35, q), mix(8.9, 8.1, q)], s),
      at: add([0.15, mix(2.75, 2.2, smooth(47.5, 50, b)), -1], s),
      lens: 54 - 3 * hit(since, 3),
      focus: 8.4,
      blur: 0.03,
      tilt: -0.05 + 0.08 * q,
      area: [0.3, 2, -1, 6],
    };
  }

  // --- down the throat, together with everything else
  function swallow(b, t) {
    const q = (b - 56) / 4;
    // Slow enough that the rings of teeth do not flicker: at most three may pass in a second.
    const z = mix(1.5, -4, q * q * 0.35 + q * 0.65);
    throat.group.visible = true;
    sky.mesh.visible = false;
    const [x, y] = throatAt(z);
    const [ax, ay] = throatAt(z - 4);
    scene.fog.color.set('#200008');
    scene.fog.near = 5;
    scene.fog.far = 26;
    const p = pulse(b);
    city.group.visible = true;
    city.walls.visible = false;
    city.group.children[0].visible = false;
    city.set({
      b,
      drive: (o, i) => {
        const w = z - 2.5 - ((i * 0.618) % 1) * 18;
        if (i > 46) return o.scale.setScalar(1e-4);
        const [cx, cy] = throatAt(w);
        const a = i * 2.4 + t * (1 + rand(i));
        const r = 0.35 + 0.55 * rand(i * 3.7);
        o.position.set(cx + cos(a) * r, cy + sin(a) * r, w);
        o.rotation.set(t * 3 * rand(i) + i, t * 2 + i, i);
        o.scale.setScalar(0.13 + 0.1 * rand(i * 9));
      },
    });
    // The fruit is here too.
    for (const [i, v] of herd.entries()) {
      const w = z - 3 - i * 1.5;
      const [cx, cy] = throatAt(w);
      const a = i * 2.2 + t * 1.6;
      place(v, [cx + 0.75 * cos(a), cy + 0.75 * sin(a) - 0.3, w], 0.4 * sin(t * 3 + i), 0.42);
      panic(v, b, i);
      v.group.rotation.z = t * (i % 2 ? 1.4 : -1.2) + i;
      if (i < 2) v.bitten(i ? 1.12 : 0.86);
    }
    const a = 0.5 + 0.5 * sin(b * PI * 0.5);
    return {
      env: env.storm,
      shine: 0.28,
      exposure: 1.15,
      glow: 0.16,
      split: 0.03,
      key: {
        from: [x + 0.3, y + 0.5, z + 1.4],
        at: [ax, ay, z - 5],
        power: 4,
        color: tone('#ffd0b0', '#ffa0c8', a),
        size: 0.15,
        wide: 4.5,
        deep: 20,
      },
      rim: {
        from: [...throatAt(z - 15), z - 15],
        at: [x, y, z - 3],
        power: 2.4,
        color: tone('#30a0ff', '#40ff90', a),
        size: 0.2,
        wide: 6,
        deep: 14,
      },
      sky: { low: '#ff3040', top: '#a02060', power: 0.35, bounce: '#701020' },
      area: [x, y, z - 5, 5],
      from: [x + 0.1 * sin(t * 9), y + 0.1 * cos(t * 11), z],
      at: [ax, ay, z - 4],
      lens: 88 + 4 * p,
      focus: 4,
      blur: 0.012,
      tilt: (b - 56) * 0.55,
    };
  }

  // --- space
  // Bites into the moon: beat, direction, size of the hole.
  const FEAST = [
    [61, [-1, 0.22, 0.35], 0.5],
    [62, [-0.8, -0.5, 0.6], 0.46],
    [63, [-0.8, 0.5, 0.6], 0.5],
    [65, [-0.45, 0.05, 1], 0.62],
    [66.5, [-0.2, -0.75, 0.6], 0.7],
    [68, [0.05, 0.4, 0.9], 0.78],
  ];
  const MOON_AT = [1.55, 0.35, -0.6];
  function dinner(b, t) {
    const u = sky.u;
    u.top.value.set('#010108');
    u.low.value.set('#010108');
    u.clouds.value = 0;
    u.stars.value = 1;
    u.nebula.value = 0.7;
    u.swirl.value = (b - 60) * 0.05;
    u.power.value = 1;
    u.sun.value.set(-0.6, 0.5, 0.8).normalize();
    scene.fog.near = 500;
    scene.fog.far = 900;
    space.visible = true;
    const dir = (d) => d.map((v) => v / hypot(...d));
    const onto = ([, d, size]) =>
      dir(d).map((v, c) => MOON_AT[c] + v * MOON * (1.02 - 0.12 * size));
    const next = FEAST.find(([x]) => b < x + 0.75) ?? FEAST.at(-1);
    const gulp = smooth(69.3, 70, b);
    let open = max(
      0.06,
      ...FEAST.map(([x]) => snap(b, x)),
      0.95 * smooth(68.7, 69.3, b) * (1 - smooth(69.95, 70.05, b)),
    );
    if (b > 70.4) open = 0.7 * smooth(70.6, 71, b) + 0.1 * sin(b * TAU);
    const eatenSoFar = FEAST.filter(([x]) => b >= x).length + (b >= 70 ? 2 : 0);
    const comes = 1 - smooth(60, 60.95, b);
    place(
      beast,
      [-1.7 - 3.2 * comes, -1.75 + 0.1 * sin(b * PI * 0.5) - 1.2 * comes, 0.5 + 1.2 * comes],
      0.95,
      0.8,
    );
    const f = raging(b, t, { open, much: 0.35 + 0.4 * comes, stride: b * 0.5, size: 0.8 });
    if (b >= 70.4) beast.group.rotation.y = mix(0.95, 0, smooth(70.2, 70.9, b));
    const fat = 1 + 0.035 * eatenSoFar;
    beast.bone.body.scale.set(fat, fat, 1 + (fat - 1) * 0.6);
    beast.bone.root.rotation.x -= 0.12;
    if (b < 69) reach(onto(next), strike(b, next[0], 0.22), true);
    f.bone.jaw.rotation.x += 0.13 * (1 - open) * abs(sin(b * TAU));
    if (b > 61) cheeks(f, 1.3, 1.26);
    const m = { toArray: () => biteAt(f) };
    lick(f, t, b > 70.7 ? 1.8 * smooth(70.7, 71.2, b) : 0, 1.14);
    moon.group.visible = b < 70;
    earth.group.visible = b < 70.4;
    earth.group.position.set(9, -13, -26);
    earth.set([], t);
    moon.set(
      FEAST.map(([x, d, size]) => [d, b >= x ? 1 : 0, size]),
      t,
    );
    // Every hit pushes the moon; the last rest is sucked in.
    const now = [...FEAST].reverse().find(([x]) => b >= x);
    const since = now ? b - now[0] : -1;
    const push = now ? 0.16 * hit(since, 2.5) * abs(cos(since * 5)) : 0;
    const away = now ? dir(now[1]).map((v) => -v * push) : [0, 0, 0];
    moon.group.position.set(...mix3(add(MOON_AT, away), m.toArray(), gulp));
    moon.group.scale.setScalar(max(0.001, 1 - 0.95 * gulp));
    moon.group.rotation.set(0, 0, 1.2 * gulp);
    if (now) {
      const from = onto(now);
      const [x, y, z] = dir(now[1]);
      const sec = t - timeOf(now[0]);
      rocks.burst(sec, {
        from,
        speed: 5.5,
        up: 0,
        size: 0.5,
        fall: 0,
        floor: -99,
        life: 0.8,
        seed: now[0],
        way: [x * 1.6, y * 2, z * 2.4],
      });
      skins.burst(sec, {
        from,
        speed: 4.5,
        up: 0,
        size: 1.6,
        fall: 0,
        floor: -99,
        life: 0.85,
        seed: now[0] + 4,
        way: [x * 2, y * 2, z * 2],
      });
      dust.puff([[sec, from, 1.5, 0.8, 0.3]], '#d8c8d8');
    }
    const s = shake(t, 0.012 + 0.075 * (now ? hit(since, 3.5) : 0));
    const a = 0.5 + 0.5 * sin(b * PI * 0.25);
    const look = {
      env: env.space,
      shine: 1,
      exposure: 1.05,
      glow: 0.2,
      split: 0.014 + 0.01 * pulse(b),
      key: { from: [-6, 6, 10], power: 5.6, color: '#fff0e0', size: 0.5, wide: 8, deep: 14 },
      rim: {
        from: [5, 4, -9],
        power: 11,
        color: tone('#4080ff', '#ff40c0', a),
        size: 0.6,
        wide: 8,
        deep: 14,
      },
      sky: { low: '#6a3aa0', top: '#4060c0', power: 0.13, bounce: '#401860' },
      area: [0.5, 0.5, 0, 7],
    };
    if (b >= 70.4) {
      // It looks at us.
      const q = smooth(70.4, 72, b);
      return {
        ...look,
        from: add([-1.5, mix(1.2, 1.1, q), mix(13.4, 11.2, q)], s),
        at: [-1.5, 1.95, 0],
        lens: 44,
        focus: mix(10.6, 8.6, q),
        blur: 0.014,
        tilt: 0.05 * sin(b * PI),
      };
    }
    const q = (b - 60) / 10.4;
    return {
      ...look,
      from: add([mix(-0.6, 1.0, q), mix(0.9, 1.5, q), mix(11.6, 10.2, q)], s),
      at: add([0.15, 0.95, 0], s),
      lens: 52 - 3 * (now ? hit(since, 3) : 0),
      focus: 9.6,
      blur: 0.012,
      tilt: 0.1 - 0.18 * q,
    };
  }

  // --- nothing is left; it burps and is a hamster again, and the world grows back
  function again(b, t) {
    const back = smooth(74.6, 77.2, b);
    const look = meet(b - END, t - SECONDS);
    const light = smooth(74.6, 77, b);
    meadow.set({ t: (t - SECONDS) * 0.9, gust: 0.3, grown: back });
    sky.u.power.value = 1.05 * light;
    sky.u.stars.value = 0;
    scene.fog.color.multiplyScalar(light);
    look.sky = { ...look.sky, power: 0.3 * mix(0.12, 1, light) };
    look.shine = 0.75 * mix(0.35, 1, light);
    look.rim = { ...look.rim, power: mix(9, 8, light), color: tone('#9ab8ff', '#ffc78a', light) };
    const pop = b - 74;
    if (pop < 0) {
      // A trembling ball on legs that gets smaller.
      ham.group.visible = false;
      const shrink = smooth(73.5, 74, b);
      place(
        beast,
        [FAR[0] * smooth(72.8, 74, b), 0, -2.4 + (FAR[2] + 2.4) * shrink],
        -0.3 * smooth(72.8, 74, b),
        0.44 * (1 - 0.6 * shrink),
      );
      const f = raging(0, t, { open: 0, much: 0 });
      const full = 1.3 + 0.06 * sin(t * 60) * smooth(72.6, 73.5, b) - 0.35 * bump(73.3, 73.9, b);
      beast.bone.body.scale.set(full, full * 0.92, full * 0.85);
      for (const n of ['foreL', 'foreR', 'hindL', 'hindR'])
        beast.bone[n].scale.set(1 / full, 1, 1 / full);
      jaws(f, 0.85 * bump(73.25, 74.1, b));
      cheeks(f, 1.45 - 0.4 * smooth(73.3, 73.6, b));
      beast.uniforms.wind.value.set(0, 0, 0);
      eyes(f, {
        open: mix(1.15, 0.6, smooth(73.2, 73.5, b)),
        pupil: 0.3,
        look: [0.5 * sin(b * 9) * (b < 73 ? 1 : 0), 0],
        red: 0.6,
        angry: -0.3,
      });
    } else {
      const grow = spring(pop * 0.95);
      const settle = smooth(77.6, 76, b);
      ham.group.scale.set(
        mix(1, 2 - max(0.2, grow), settle) * min(1, pop * 8 + 0.2),
        mix(1, max(0.2, grow), settle),
        mix(1, 2 - max(0.2, grow), settle) * min(1, pop * 8 + 0.2),
      );
      const dizzy = 1 - smooth(74.6, 76.4, b);
      ham.bone.head.rotation.z += 0.16 * sin(b * PI * 1.5) * dizzy;
      eyes(ham, {
        open: mix(1.16, 0.5 + 0.5 * abs(sin(b * 5)), dizzy),
        look: [mix(-0.3, 0.8 * sin(b * 9), dizzy), 0.6 * cos(b * 9) * dizzy],
        pupil: mix(0.24, 0.46, dizzy),
      });
      jaws(ham, 0.25 * dizzy * hit(pop, 1.5));
    }
    fluff.burst(t - timeOf(74), {
      from: [FAR[0], 1, FAR[2]],
      speed: 4.2,
      up: 2.5,
      size: 1.5,
      life: 1.3,
      fall: 6,
      seed: 5,
    });
    // The onion pops out of the ground.
    const rise = spring((b - 75.6) * 0.8);
    const still = smooth(77.7, 76.6, b);
    oni.group.visible = b > 75.6;
    oni.group.position.y = mix(0, (rise - 1) * 1.9, still);
    pieces.set(null);
    const near = 1 - smooth(73.6, 77.4, b);
    return {
      ...look,
      from: mix3(START.from, [0.5, 1.7, mix(8.2, 5.2, smooth(73.6, 74.2, b))], near),
      at: mix3(
        START.at,
        [mix(0.25, 0.95, smooth(73.6, 74.2, b)), 1.45 + 0.75 * (1 - smooth(73.7, 75, b)), -1],
        near,
      ),
      exposure: smooth(72, 72.35, b),
    };
  }

  const CUTS = [
    8.4,
    10.5,
    12.2,
    13,
    20,
    21,
    22.6,
    24,
    26.3,
    27.4,
    32,
    37,
    40,
    42.2,
    45,
    52,
    56,
    60,
    70.4,
    CUT,
  ].map(timeOf);
  return {
    /** t is the moment, first the start of its picture: motion blur must not reach over a cut. */
    pose(t, first = t) {
      for (const c of CUTS) if (first < c - 1e-6 && t >= c) t = c - 1e-5;
      const b = beatOf(t + 1e-7);
      for (const f of cast) {
        f.group.visible = false;
        f.uniforms.wind.value.set(0, 0, 0);
      }
      beast.front.uniforms.wind.value.set(0, 0, 0);
      for (const g of [meadow.group, city.group, throat.group, space]) g.visible = false;
      for (const s of [
        pieces,
        juice,
        steak,
        mane,
        ...strands,
        pulp,
        skins,
        rubble,
        rocks,
        fluff,
        tongue,
        ...drool,
      ])
        s.set(null);
      dust.set();
      tower.group.visible = false;
      snack.group.visible = false;
      for (const set of Object.values(needles)) set(0);
      for (const f of [ham, oni]) f.tongue.scale.z = 0.24;
      beast.bitten(0);
      beast.rider.rotation.y = 0;
      sky.mesh.visible = true;
      sky.u.swirl.value = 0;
      sky.u.time.value = 0;
      city.walls.visible = city.group.children[0].visible = true;
      const look =
        b < 13
          ? meet(b, t)
          : b < 20
            ? turn(b, t)
            : b < 32
              ? meetHorse(b, t)
              : b < 45
                ? reveal(b, t)
                : b < 56
                  ? town(b, t)
                  : b < 60
                    ? swallow(b, t)
                    : b < CUT
                      ? dinner(b, t)
                      : again(b, t);
      for (const f of cast) if (f.group.visible) f.ready();
      if (beast.group.visible) beast.front.ready();
      text(b);
      fact(b);
      return look;
    },
  };
}

export function film() {
  studio({ seconds, fps: 60, build });
  return () => {};
}
